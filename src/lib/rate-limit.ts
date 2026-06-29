/**
 * A tiny in-memory fixed-window rate limiter.
 *
 * Keyed by an arbitrary string (e.g. `comment:<userId>` or `register:<ip>`).
 * State lives in a module-level Map, so it is per-process and resets on restart
 * — perfectly adequate for a single-instance app. For multi-instance / serverless
 * deployments, swap this out for a shared store (e.g. Upstash Redis) behind the
 * same `checkRateLimit` signature.
 */

interface WindowEntry {
  count: number;
  resetAt: number;
}

const store = new Map<string, WindowEntry>();

export interface RateLimitResult {
  /** Whether the request is allowed. */
  success: boolean;
  /** Requests remaining in the current window. */
  remaining: number;
  /** Milliseconds until the window resets (0 when allowed). */
  retryAfterMs: number;
}

export interface RateLimitOptions {
  /** Max requests permitted within the window. */
  limit: number;
  /** Window length in milliseconds. */
  windowMs: number;
}

/** Opportunistically drop expired entries so the Map can't grow unbounded. */
function sweep(now: number): void {
  if (Math.random() > 0.01) return; // ~1% of calls
  for (const [key, entry] of store) {
    if (entry.resetAt <= now) store.delete(key);
  }
}

export function checkRateLimit(
  key: string,
  { limit, windowMs }: RateLimitOptions,
): RateLimitResult {
  const now = Date.now();
  sweep(now);

  const entry = store.get(key);

  // No active window, or the previous one has expired → start fresh.
  if (!entry || entry.resetAt <= now) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return { success: true, remaining: limit - 1, retryAfterMs: 0 };
  }

  if (entry.count >= limit) {
    return { success: false, remaining: 0, retryAfterMs: entry.resetAt - now };
  }

  entry.count += 1;
  return { success: true, remaining: limit - entry.count, retryAfterMs: 0 };
}

/** Shared limit presets used across the app. */
export const RATE_LIMITS = {
  register: { limit: 5, windowMs: 10 * 60_000 }, // 5 per 10 min
  comment: { limit: 8, windowMs: 60_000 }, // 8 per min
  like: { limit: 30, windowMs: 60_000 }, // 30 per min
  ai: { limit: 15, windowMs: 60_000 }, // 15 AI generations per min (cost guard)
} as const;

/** Human-friendly "try again in N seconds/minutes" string. */
export function retryAfterText(retryAfterMs: number): string {
  const seconds = Math.ceil(retryAfterMs / 1000);
  if (seconds < 60) return `${seconds}s`;
  return `${Math.ceil(seconds / 60)} min`;
}
