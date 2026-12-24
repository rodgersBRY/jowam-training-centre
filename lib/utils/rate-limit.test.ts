import { describe, expect, it } from "vitest";
import { createRateLimiter, getClientIp } from "./rate-limit";

const options = { limit: 2, windowMs: 1000 };

describe("createRateLimiter", () => {
  it("allows up to the limit, then blocks", () => {
    const limiter = createRateLimiter(options);
    expect(limiter.check("a", 0).allowed).toBe(true);
    expect(limiter.check("a", 0).allowed).toBe(true);
    expect(limiter.check("a", 0)).toEqual({ allowed: false, retryAfter: 1 });
  });

  it("resets after the window", () => {
    const limiter = createRateLimiter(options);
    for (let i = 0; i < 3; i++) limiter.check("a", 0);
    expect(limiter.check("a", 1000).allowed).toBe(true);
  });

  it("keeps IPs and instances separate", () => {
    const first = createRateLimiter(options);
    const second = createRateLimiter(options);
    for (let i = 0; i < 3; i++) first.check("a", 0);
    expect(first.check("b", 0).allowed).toBe(true);
    expect(second.check("a", 0).allowed).toBe(true);
  });

  it("caps the number of stored keys and drops expired ones", () => {
    const limiter = createRateLimiter({ ...options, maxKeys: 3 });
    for (let i = 0; i < 10; i++) limiter.check(`ip-${i}`, 0);
    expect(limiter.size()).toBe(3);
    limiter.check("later", 5000);
    expect(limiter.size()).toBe(1);
  });
});

describe("getClientIp", () => {
  const ip = (headers: Record<string, string>) =>
    getClientIp(new Request("http://test", { headers }));

  it("prefers x-real-ip, then x-forwarded-for", () => {
    expect(ip({ "x-real-ip": "1.1.1.1", "x-forwarded-for": "2.2.2.2" })).toBe("1.1.1.1");
    expect(ip({ "x-forwarded-for": "2.2.2.2, 3.3.3.3" })).toBe("2.2.2.2");
    expect(ip({})).toBe("unknown");
  });
});
