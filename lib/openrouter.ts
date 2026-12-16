import { ApiError, isAbortError } from "@/lib/http";

const API_BASE = "https://openrouter.ai/api/v1";

export const DEFAULT_TEXT_MODEL = "deepseek/deepseek-v4-pro";
/** Any model listed at https://openrouter.ai/api/v1/images/models can be set via OPENROUTER_IMAGE_MODEL. */
export const DEFAULT_IMAGE_MODEL = "google/gemini-3.1-flash-image";

/**
 * Models that accept `reasoning: { effort: "none" }`. The default model reasons at high effort unless
 * told otherwise, which makes every request slower and costlier without improving creative writing.
 * Other models keep their own default, because models with mandatory reasoning reject "none".
 */
const REASONING_OFF_MODELS: ReadonlySet<string> = new Set([DEFAULT_TEXT_MODEL]);

const TEXT_TIMEOUT_MS = 150_000;
const IMAGE_TIMEOUT_MS = 150_000;

type Task = "text" | "image";

function requestHeaders(): Record<string, string> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    throw new ApiError(
      503,
      "not_configured",
      "AI generation isn't set up on this server yet (OPENROUTER_API_KEY is missing)."
    );
  }
  return {
    Authorization: `Bearer ${apiKey}`,
    "Content-Type": "application/json",
    // Optional OpenRouter app attribution headers.
    "HTTP-Referer": "https://ai-band-factory.vercel.app",
    "X-Title": "AI Band Factory",
  };
}

/** Maps an OpenRouter error response to a message the person using the app can act on. */
async function upstreamError(response: Response, task: Task): Promise<ApiError> {
  let detail = "";
  try {
    const body = (await response.json()) as { error?: { message?: unknown } } | null;
    if (typeof body?.error?.message === "string") detail = body.error.message;
  } catch {
    // The body was not JSON; the status code is enough.
  }
  console.error(`OpenRouter ${task} request failed with HTTP ${response.status}${detail ? `: ${detail}` : ""}`);

  switch (response.status) {
    case 401:
      return new ApiError(503, "upstream_auth", "The server's OpenRouter API key was rejected. Check OPENROUTER_API_KEY.");
    case 402:
      return new ApiError(
        402,
        "insufficient_credits",
        "The OpenRouter account is out of credits. Add credits at openrouter.ai/credits, then try again."
      );
    case 403:
      return new ApiError(422, "content_blocked", "The AI provider's safety filter blocked this request. Try different wording.");
    case 408:
    case 504:
      return new ApiError(504, "upstream_timeout", "The AI provider timed out. Please try again.");
    case 429:
      return new ApiError(429, "upstream_rate_limited", "The AI provider is busy right now. Wait a moment and try again.");
    case 400:
    case 404:
      return new ApiError(
        502,
        "upstream_rejected",
        `The AI provider rejected the ${task} request. Check that the configured ${task} model exists.`
      );
    default:
      return new ApiError(502, "upstream_error", `The AI provider couldn't complete the ${task} request. Please try again.`);
  }
}

async function postJson(path: string, body: unknown, timeoutMs: number, task: Task): Promise<unknown> {
  const headers = requestHeaders();
  try {
    const response = await fetch(`${API_BASE}${path}`, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!response.ok) throw await upstreamError(response, task);
    return await response.json();
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (isAbortError(error)) {
      throw new ApiError(504, "upstream_timeout", "The AI provider took too long to answer. Please try again.");
    }
    console.error(`OpenRouter ${task} request failed:`, error);
    throw new ApiError(502, "upstream_unreachable", "Couldn't reach the AI provider. Please try again.");
  }
}

interface ChatCompletion {
  error?: { message?: unknown };
  choices?: Array<{ finish_reason?: unknown; message?: { content?: unknown } }>;
}

export interface TextOptions {
  /** Output cap. On reasoning models it also covers the hidden reasoning, so keep it generous. */
  maxTokens: number;
  /** Ask for a JSON object (the prompt must mention JSON). */
  json?: boolean;
}

/** Runs a single-prompt chat completion and returns the reply text. */
export async function generateText(prompt: string, { maxTokens, json = false }: TextOptions): Promise<string> {
  const model = process.env.OPENROUTER_MODEL || DEFAULT_TEXT_MODEL;
  const data = (await postJson(
    "/chat/completions",
    {
      model,
      messages: [{ role: "user", content: prompt }],
      temperature: 0.9,
      max_tokens: maxTokens,
      ...(REASONING_OFF_MODELS.has(model) ? { reasoning: { effort: "none" } } : {}),
      ...(json ? { response_format: { type: "json_object" } } : {}),
    },
    TEXT_TIMEOUT_MS,
    "text"
  )) as ChatCompletion | null;

  if (data?.error) {
    console.error("OpenRouter text generation returned an error:", data.error.message);
    throw new ApiError(502, "upstream_error", "The AI provider couldn't complete the text request. Please try again.");
  }

  const choice = data?.choices?.[0];
  const content = typeof choice?.message?.content === "string" ? choice.message.content : "";
  if (choice?.finish_reason === "length") {
    throw new ApiError(502, "truncated", "The AI ran out of room before finishing. Please try again.");
  }
  if (!content.trim()) {
    throw new ApiError(502, "empty_response", "The AI returned an empty answer. Please try again.");
  }
  return content;
}

interface ImagesResponse {
  data?: Array<{ url?: unknown; b64_json?: unknown; media_type?: unknown }>;
}

/**
 * Generates one square image with the OpenRouter Images API.
 * Returns a signed https URL (valid for about 24 hours) or, when OpenRouter can't store the
 * image (e.g. zero-data-retention accounts), an inline data: URL.
 */
export async function generateImage(prompt: string): Promise<string> {
  const data = (await postJson(
    "/images",
    {
      model: process.env.OPENROUTER_IMAGE_MODEL || DEFAULT_IMAGE_MODEL,
      prompt,
      aspect_ratio: "1:1",
      response_format: "url",
    },
    IMAGE_TIMEOUT_MS,
    "image"
  )) as ImagesResponse | null;

  const image = Array.isArray(data?.data) ? data.data[0] : undefined;
  if (typeof image?.url === "string" && image.url.startsWith("https://")) {
    return image.url;
  }
  if (typeof image?.b64_json === "string" && image.b64_json.length > 0) {
    const mediaType =
      typeof image.media_type === "string" && /^image\/[\w.+-]+$/.test(image.media_type)
        ? image.media_type
        : "image/png";
    return `data:${mediaType};base64,${image.b64_json}`;
  }
  throw new ApiError(502, "no_image", "The image model didn't return an image. Please try again.");
}
