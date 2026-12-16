/** Browser-side helpers for calling this app's API routes. */

export class RequestError extends Error {
  readonly status: number;
  readonly code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = "RequestError";
    this.status = status;
    this.code = code;
  }
}

export function isAbort(error: unknown): boolean {
  return (error as { name?: unknown } | null)?.name === "AbortError";
}

export function errorMessage(error: unknown): string {
  return error instanceof Error && error.message ? error.message : "Something went wrong. Please try again.";
}

/** Sends a request (POST when a body is given) and returns the parsed JSON, or throws RequestError. */
export async function requestJson<T>(url: string, options: { body?: unknown; signal?: AbortSignal } = {}): Promise<T> {
  const { body, signal } = options;
  let response: Response;
  try {
    response = await fetch(url, {
      method: body === undefined ? "GET" : "POST",
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    });
  } catch (error) {
    if (isAbort(error)) throw error;
    throw new RequestError("Network error. Check your connection and try again.", 0, "network_error");
  }

  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const details = (data && typeof data === "object" ? data : {}) as { error?: unknown; code?: unknown };
    const message =
      typeof details.error === "string" && details.error
        ? details.error
        : response.status === 504
          ? "The server took too long to answer. Please try again."
          : `Request failed (HTTP ${response.status}). Please try again.`;
    throw new RequestError(message, response.status, typeof details.code === "string" ? details.code : undefined);
  }
  if (data === null) {
    throw new RequestError("The server sent an unreadable response. Please try again.", response.status);
  }
  return data as T;
}
