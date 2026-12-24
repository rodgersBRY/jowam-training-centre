// In memory, so limits apply per server instance: best effort only.
export function createRateLimiter({
  limit,
  windowMs,
  maxKeys = 10_000,
}: {
  limit: number;
  windowMs: number;
  maxKeys?: number;
}) {
  const buckets = new Map<string, { count: number; resetAt: number }>();

  return {
    check(key: string, now = Date.now()) {
      let bucket = buckets.get(key);

      if (!bucket || now >= bucket.resetAt) {
        buckets.delete(key);
        // Insertion order is expiry order, so the oldest entries come first.
        for (const [oldKey, old] of buckets) {
          if (now < old.resetAt && buckets.size < maxKeys) break;
          buckets.delete(oldKey);
        }
        bucket = { count: 0, resetAt: now + windowMs };
        buckets.set(key, bucket);
      }

      bucket.count += 1;
      return {
        allowed: bucket.count <= limit,
        retryAfter: Math.ceil((bucket.resetAt - now) / 1000),
      };
    },
    size: () => buckets.size,
  };
}

// Vercel overwrites these headers, so clients cannot spoof them.
export function getClientIp(req: Request) {
  return (
    req.headers.get("x-real-ip") ??
    req.headers.get("x-forwarded-for")?.split(",")[0].trim() ??
    "unknown"
  );
}
