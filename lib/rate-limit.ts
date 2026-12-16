import { ApiError } from "@/lib/http";

/**
 * Per-client request limits for the routes that spend API credits.
 *
 * The counters live in this server instance's memory, so they are a speed bump rather than a
 * guarantee: on Vercel each function instance keeps its own counts and a cold start resets them.
 * For hard limits, also set a credit limit on the OpenRouter key and a rate-limit rule in the
 * Vercel Firewall (see README).
 */
const RULES = {
  band: { limit: 10, windowMs: 10 * 60_000 },
  regenerate: { limit: 40, windowMs: 10 * 60_000 },
  image: { limit: 30, windowMs: 10 * 60_000 },
  music: { limit: 6, windowMs: 10 * 60_000 },
  // A song polls every 5 s, so six songs in progress use about 720 checks per 10 minutes.
  musicStatus: { limit: 900, windowMs: 10 * 60_000 },
} as const;

export type RateLimitScope = keyof typeof RULES;

const MAX_TRACKED_CLIENTS = 10_000;
const buckets = new Map<string, { count: number; resetAt: number }>();

function clientAddress(request: Request): string {
  // Vercel sets both headers from the real client address; anything else is a best effort.
  const address =
    request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0];
  return address?.trim() || "unknown";
}

/** Throws a 429 ApiError when this client has used up its allowance for the scope. */
export function enforceRateLimit(request: Request, scope: RateLimitScope): void {
  const { limit, windowMs } = RULES[scope];
  const now = Date.now();

  if (buckets.size >= MAX_TRACKED_CLIENTS) {
    for (const [key, bucket] of buckets) {
      if (bucket.resetAt <= now) buckets.delete(key);
    }
    // Still full: forget everyone rather than grow without bound.
    if (buckets.size >= MAX_TRACKED_CLIENTS) buckets.clear();
  }

  const key = `${scope}:${clientAddress(request)}`;
  let bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    bucket = { count: 0, resetAt: now + windowMs };
    buckets.set(key, bucket);
  }

  bucket.count += 1;
  if (bucket.count > limit) {
    const retryAfterSeconds = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
    const wait =
      retryAfterSeconds >= 60 ? `${Math.ceil(retryAfterSeconds / 60)} min` : `${retryAfterSeconds} s`;
    throw new ApiError(
      429,
      "rate_limited",
      `You're going a bit fast. Please wait ${wait} and try again.`,
      { "Retry-After": String(retryAfterSeconds) }
    );
  }
}
