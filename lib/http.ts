/**
 * An error whose message is safe to show to the person using the app.
 * API routes throw it and `errorResponse` turns it into a JSON response.
 */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly headers?: Record<string, string>;

  constructor(status: number, code: string, message: string, headers?: Record<string, string>) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.headers = headers;
  }
}

/** Builds the JSON error response for anything an API route throws. */
export function errorResponse(error: unknown, context: string): Response {
  if (error instanceof ApiError) {
    return Response.json(
      { error: error.message, code: error.code },
      { status: error.status, headers: error.headers }
    );
  }
  console.error(`${context}:`, error);
  return Response.json(
    { error: "Something went wrong. Please try again.", code: "internal_error" },
    { status: 500 }
  );
}

const MAX_BODY_CHARS = 64 * 1024;

/** Reads a request body that must be a JSON object of modest size. */
export async function readJsonObject(request: Request): Promise<Record<string, unknown>> {
  const declaredLength = Number(request.headers.get("content-length") ?? 0);
  if (declaredLength > MAX_BODY_CHARS) {
    throw new ApiError(413, "payload_too_large", "The request is too large.");
  }

  let text: string;
  try {
    text = await request.text();
  } catch {
    throw new ApiError(400, "invalid_request", "The request body could not be read.");
  }
  if (text.length > MAX_BODY_CHARS) {
    throw new ApiError(413, "payload_too_large", "The request is too large.");
  }

  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new ApiError(400, "invalid_json", "The request body must be valid JSON.");
  }
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new ApiError(400, "invalid_request", "The request body must be a JSON object.");
  }
  return value as Record<string, unknown>;
}

/** Reads an optional string field from user input; blank values count as missing. */
export function optionalString(fields: Record<string, unknown>, key: string, max: number): string | undefined {
  const raw = fields[key];
  if (raw === undefined || raw === null) return undefined;
  if (typeof raw !== "string") {
    throw new ApiError(400, "invalid_request", `"${key}" must be a string.`);
  }
  const value = raw.trim();
  if (!value) return undefined;
  if (value.length > max) {
    throw new ApiError(400, "invalid_request", `"${key}" must be ${max} characters or fewer.`);
  }
  return value;
}

/** Reads a required, non-blank string field from user input. */
export function requiredString(fields: Record<string, unknown>, key: string, max: number): string {
  const value = optionalString(fields, key, max);
  if (value === undefined) {
    throw new ApiError(400, "invalid_request", `"${key}" is required.`);
  }
  return value;
}

/** True when an error came from an aborted or timed-out fetch. */
export function isAbortError(error: unknown): boolean {
  const name = (error as { name?: unknown } | null)?.name;
  return name === "AbortError" || name === "TimeoutError";
}
