interface Bucket {
  timestamps: number[];
}

const buckets = new Map<string, Bucket>();

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export function checkRateLimit(params: {
  key: string;
  maxRequests: number;
  windowMs: number;
  nowMs?: number;
}): RateLimitResult {
  const nowMs = params.nowMs ?? Date.now();
  const windowStart = nowMs - params.windowMs;
  const existing = buckets.get(params.key) ?? { timestamps: [] };

  const active = existing.timestamps.filter((ts) => ts > windowStart);
  if (active.length >= params.maxRequests) {
    const oldest = active[0] ?? nowMs;
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + params.windowMs - nowMs) / 1000));
    buckets.set(params.key, { timestamps: active });
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds,
    };
  }

  active.push(nowMs);
  buckets.set(params.key, { timestamps: active });
  return {
    allowed: true,
    remaining: Math.max(0, params.maxRequests - active.length),
    retryAfterSeconds: 0,
  };
}
