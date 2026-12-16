import { ApiError, isAbortError } from "@/lib/http";

const API_BASE = "https://api.sunoapi.org";
const TIMEOUT_MS = 30_000;

/** sunoapi.org has discontinued V4/V4_5/V5; V6, V6_MINI and V6_WILD are the current models. */
export const DEFAULT_SUNO_MODEL = "V6";

export function sunoModel(): string {
  return process.env.SUNO_MODEL || DEFAULT_SUNO_MODEL;
}

/** Character limits for custom-mode generation (lyrics go in `prompt`). */
export function sunoLimits(model: string): { lyrics: number; style: number; title: number } {
  return model === "V4" ? { lyrics: 3000, style: 200, title: 80 } : { lyrics: 5000, style: 1000, title: 80 };
}

function apiKey(): string {
  const key = process.env.SUNO_API_KEY;
  if (!key) {
    throw new ApiError(
      503,
      "not_configured",
      "Music generation isn't set up on this server yet (SUNO_API_KEY is missing)."
    );
  }
  return key;
}

/** Maps sunoapi.org status codes (sent in the JSON body, sometimes as the HTTP status) to messages. */
function sunoError(code: number, message: unknown): ApiError {
  const detail = typeof message === "string" ? message.trim().slice(0, 200) : "";
  console.error(`Suno API error ${code}${detail ? `: ${detail}` : ""}`);

  switch (code) {
    case 401:
      return new ApiError(503, "upstream_auth", "The server's Suno API key was rejected. Check SUNO_API_KEY.");
    case 429:
      return new ApiError(402, "insufficient_credits", "The Suno account is out of credits. Top up at sunoapi.org, then try again.");
    case 405:
    case 430:
      return new ApiError(429, "upstream_rate_limited", "The music service is busy. Wait a moment and try again.");
    case 413:
      return new ApiError(400, "too_long", "The lyrics or style are too long for the music service.");
    case 455:
      return new ApiError(503, "upstream_maintenance", "The music service is down for maintenance. Try again later.");
    case 400:
      return new ApiError(
        400,
        "upstream_rejected",
        detail ? `The music service rejected the request: ${detail}` : "The music service rejected the request."
      );
    default:
      return new ApiError(502, "upstream_error", "The music service couldn't complete the request. Please try again.");
  }
}

/** Calls the sunoapi.org API and returns the `data` field of a successful response. */
export async function callSuno(path: string, body?: unknown): Promise<unknown> {
  const key = apiKey();
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method: body === undefined ? "GET" : "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    if (isAbortError(error)) {
      throw new ApiError(504, "upstream_timeout", "The music service took too long to answer. Please try again.");
    }
    console.error("Suno request failed:", error);
    throw new ApiError(502, "upstream_unreachable", "Couldn't reach the music service. Please try again.");
  }

  let payload: { code?: unknown; msg?: unknown; data?: unknown } | null = null;
  try {
    payload = await response.json();
  } catch {
    // handled below
  }

  const code = typeof payload?.code === "number" ? payload.code : response.ok ? 500 : response.status;
  if (!response.ok || code !== 200) throw sunoError(code, payload?.msg);
  return payload?.data;
}
