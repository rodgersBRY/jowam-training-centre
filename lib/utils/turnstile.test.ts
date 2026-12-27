import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { verifyTurnstile } from "./turnstile";

const fetchMock = vi.fn();
const reply = (body: object, status = 200) => fetchMock.mockResolvedValue(Response.json(body, { status }));

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllGlobals();
});

describe("verifyTurnstile", () => {
  it("passes a good token, sending the secret and IP", async () => {
    reply({ success: true });
    expect(await verifyTurnstile("token", "secret", "192.0.2.1")).toBe("passed");
    const body = fetchMock.mock.calls[0][1].body as URLSearchParams;
    expect(Object.fromEntries(body)).toEqual({ secret: "secret", response: "token", remoteip: "192.0.2.1" });
  });

  it.each([undefined, "", 1, "x".repeat(2049)])("rejects without calling Cloudflare: %#", async (token) => {
    expect(await verifyTurnstile(token, "secret")).toBe("rejected");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each(["invalid-input-response", "timeout-or-duplicate"])("rejects on %s", async (code) => {
    reply({ success: false, "error-codes": [code] });
    expect(await verifyTurnstile("token", "secret")).toBe("rejected");
  });

  it("is unavailable on a bad secret or server error", async () => {
    reply({ success: false, "error-codes": ["invalid-input-secret"] });
    expect(await verifyTurnstile("token", "secret")).toBe("unavailable");
    reply({}, 500);
    expect(await verifyTurnstile("token", "secret")).toBe("unavailable");
  });

  it("is unavailable when Cloudflare is unreachable", async () => {
    fetchMock.mockRejectedValue(new TypeError("offline"));
    expect(await verifyTurnstile("token", "secret")).toBe("unavailable");
  });
});
