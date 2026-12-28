import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { consumeAiRequest } from "@/lib/usageLimit";

const MINUTE = 60_000;
const START = Date.UTC(2026, 0, 1, 10, 0, 0);
let user = 0;
let userId = "";

beforeEach(() => {
  userId = `user_${user++}`;
  vi.stubEnv("AI_LIMIT_PER_MINUTE", "2");
  vi.stubEnv("AI_LIMIT_PER_DAY", "3");
  for (const name of [
    "UPSTASH_REDIS_REST_URL",
    "UPSTASH_REDIS_REST_TOKEN",
    "KV_REST_API_URL",
    "KV_REST_API_TOKEN",
  ]) {
    vi.stubEnv(name, "");
  }
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

async function run(times: number, now = START) {
  const allowed: boolean[] = [];
  for (let i = 0; i < times; i++) {
    allowed.push((await consumeAiRequest(userId, now)).allowed);
  }
  return allowed;
}

function useRedis(respond: (key: string) => Response | Promise<Response>) {
  vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://redis.example/");
  vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "token");
  const fetchMock = vi.fn(async (_url: string, init: RequestInit) =>
    respond(JSON.parse(String(init.body))[0][1])
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("without a shared store", () => {
  it("limits each minute, then resets", async () => {
    expect(await run(3)).toEqual([true, true, false]);
    expect(await run(1, START + MINUTE)).toEqual([true]);
  });

  it("does not charge refused requests to the daily allowance", async () => {
    expect(await run(10)).toEqual([true, true, ...Array(8).fill(false)]);
    expect(await run(2, START + MINUTE)).toEqual([true, false]);
  });

  it("limits each day and says when to return", async () => {
    await run(2);
    await run(1, START + MINUTE);
    expect(await consumeAiRequest(userId, START + 2 * MINUTE)).toEqual({
      allowed: false,
      error:
        "You have reached the limit of 3 AI analyses per day. Try again in 14 hours. Your case is saved.",
      retryAfterSeconds: 14 * 3600 - 120,
    });
  });

  it("counts users separately", async () => {
    await run(3);
    expect((await consumeAiRequest("someone-else", START)).allowed).toBe(true);
  });

  it("uses the defaults when a limit is not a number", async () => {
    vi.stubEnv("AI_LIMIT_PER_MINUTE", "lots");
    expect(await run(6)).toEqual([true, true, true, false, false, false]);
    vi.stubEnv("AI_LIMIT_PER_DAY", "");
    userId = "defaults";
    expect(await run(6)).toEqual([true, true, true, true, true, false]);
  });
});

describe("with a shared store", () => {
  it("honours requests counted by other server instances", async () => {
    const fetchMock = useRedis(() => Response.json([{ result: 3 }, { result: 1 }]));
    expect(await run(1)).toEqual([false]);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://redis.example/multi-exec");
    expect(init.headers).toEqual({ Authorization: "Bearer token" });
    expect(String(init.body)).not.toContain(userId);
  });

  it.each([
    ["is unreachable", () => Promise.reject(new Error("offline"))],
    ["rejects the token", () => new Response("{}", { status: 401 })],
    ["answers unexpectedly", () => Response.json({ error: "ERR" })],
  ])("still limits when the store %s", async (_name, respond) => {
    useRedis(respond);
    expect(await run(3)).toEqual([true, true, false]);
  });
});
