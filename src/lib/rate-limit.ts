import { getStore } from "./store";

export class RateLimitError extends Error {
  constructor(message = "تعداد درخواست‌ها زیاد است. لطفاً کمی صبر کنید.") {
    super(message);
    this.name = "RateLimitError";
  }
}

/** Per-user AI endpoint rate limit (MVP: generous for local dev). */
export async function assertAiRateLimit(
  userId: string,
  action: string,
): Promise<void> {
  const max = Number(process.env.AI_RATE_LIMIT_MAX || 30);
  const windowMs = Number(process.env.AI_RATE_LIMIT_WINDOW_MS || 60_000);
  const bucketId = `ai:${userId}:${action}`;
  const allowed = await getStore().consumeRateLimit(bucketId, max, windowMs);
  if (!allowed) throw new RateLimitError();
}
