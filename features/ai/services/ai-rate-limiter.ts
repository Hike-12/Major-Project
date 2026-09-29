import { AI_CONFIG } from "../config/ai.config";

interface RateLimitBucket {
  count: number;
  resetAt: number;
}

const rateLimitStore = new Map<string, RateLimitBucket>();

/**
 * Clean expired entries periodically to prevent memory accumulation.
 */
function cleanupStore(): void {
  const now = Date.now();
  for (const [key, bucket] of rateLimitStore.entries()) {
    if (now > bucket.resetAt) {
      rateLimitStore.delete(key);
    }
  }
}

/**
 * Checks and records rate limiting for an identifier (userId or ngoId).
 * Returns { allowed: true } or { allowed: false, retryAfterSeconds }.
 */
export function checkAiRateLimit(identifier: string): {
  allowed: boolean;
  retryAfterSeconds?: number;
  currentCount: number;
} {
  const now = Date.now();
  cleanupStore();

  const bucket = rateLimitStore.get(identifier);

  if (!bucket || now > bucket.resetAt) {
    rateLimitStore.set(identifier, {
      count: 1,
      resetAt: now + AI_CONFIG.RATE_LIMIT.WINDOW_MS,
    });
    return { allowed: true, currentCount: 1 };
  }

  if (bucket.count >= AI_CONFIG.RATE_LIMIT.MAX_REQUESTS_PER_MINUTE) {
    const retryAfterSeconds = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
    return {
      allowed: false,
      retryAfterSeconds,
      currentCount: bucket.count,
    };
  }

  bucket.count += 1;
  return { allowed: true, currentCount: bucket.count };
}
