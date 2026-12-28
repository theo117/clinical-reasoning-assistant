import { describeError } from "@/lib/describeError";
import { hashIdentifier } from "@/lib/hashIdentifier";

type UsageWindow = {
  name: string;
  seconds: number;
  limitVariable: string;
  defaultLimit: number;
};

export type UsageDecision =
  | { allowed: true }
  | { allowed: false; error: string; retryAfterSeconds: number };

// Checked in order. A request refused by the first window does not use up the
// daily allowance.
const WINDOWS: UsageWindow[] = [
  {
    name: "minute",
    seconds: 60,
    limitVariable: "AI_LIMIT_PER_MINUTE",
    defaultLimit: 5,
  },
  {
    name: "day",
    seconds: 86_400,
    limitVariable: "AI_LIMIT_PER_DAY",
    defaultLimit: 50,
  },
];

const REDIS_TIMEOUT_MS = 2000;

function readLimit({ limitVariable, defaultLimit }: UsageWindow): number {
  const value = process.env[limitVariable]?.trim();
  return value && /^\d+$/.test(value) ? Number(value) : defaultLimit;
}

// The second pair is what Vercel's Redis integration provides.
function redisConfig(): { url: string; token: string } | null {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token =
    process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  return url && token ? { url: url.replace(/\/+$/, ""), token } : null;
}

async function incrementInRedis(
  config: { url: string; token: string },
  key: string,
  ttlSeconds: number
): Promise<number> {
  const response = await fetch(`${config.url}/multi-exec`, {
    method: "POST",
    headers: { Authorization: `Bearer ${config.token}` },
    body: JSON.stringify([
      ["INCR", key],
      ["EXPIRE", key, String(ttlSeconds)],
    ]),
    cache: "no-store",
    signal: AbortSignal.timeout(REDIS_TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`Usage store returned status ${response.status}.`);
  }

  const data = (await response.json()) as Array<{ result?: unknown }>;
  const count = Array.isArray(data) ? data[0]?.result : undefined;
  if (typeof count !== "number") {
    throw new Error("Usage store returned an unexpected response.");
  }
  return count;
}

const memoryCounters = new Map<string, { count: number; expiresAt: number }>();

function incrementInMemory(key: string, expiresAt: number, now: number): number {
  for (const [storedKey, counter] of memoryCounters) {
    if (counter.expiresAt <= now) memoryCounters.delete(storedKey);
  }
  const count = (memoryCounters.get(key)?.count ?? 0) + 1;
  memoryCounters.set(key, { count, expiresAt });
  return count;
}

function describeWait(seconds: number): string {
  if (seconds < 60) return `${seconds} second${seconds === 1 ? "" : "s"}`;
  const minutes = Math.ceil(seconds / 60);
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? "" : "s"}`;
  const hours = Math.ceil(minutes / 60);
  return `${hours} hour${hours === 1 ? "" : "s"}`;
}

/**
 * Counts one paid AI request against the user's allowance.
 *
 * If the shared store is missing or unreachable, counting continues in this
 * server instance's memory: clinicians are not locked out by a store outage,
 * and a single instance still cannot be used without limit.
 */
export async function consumeAiRequest(
  userId: string,
  now: number = Date.now()
): Promise<UsageDecision> {
  const user = hashIdentifier(userId);
  let config = redisConfig();

  for (const window of WINDOWS) {
    const limit = readLimit(window);
    const windowMs = window.seconds * 1000;
    const windowIndex = Math.floor(now / windowMs);
    const windowEnd = (windowIndex + 1) * windowMs;
    const key = `ai-usage:${window.name}:${windowIndex}:${user}`;

    // Counted in memory as well, so an outage part-way through a window does
    // not hand out a fresh allowance.
    let count = incrementInMemory(key, windowEnd, now);
    if (config) {
      try {
        count = Math.max(count, await incrementInRedis(config, key, window.seconds));
      } catch (error) {
        console.error("Usage store failed, counting in memory.", describeError(error));
        config = null;
      }
    }

    if (count > limit) {
      const retryAfterSeconds = Math.max(1, Math.ceil((windowEnd - now) / 1000));
      return {
        allowed: false,
        error: `You have reached the limit of ${limit} AI analyses per ${window.name}. Try again in ${describeWait(retryAfterSeconds)}. Your case is saved.`,
        retryAfterSeconds,
      };
    }
  }

  return { allowed: true };
}
