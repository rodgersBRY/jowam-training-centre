import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  contactNotifyConfigured,
  sendContactNotification,
} from "@/lib/utils/email";
import { POST } from "./route";

vi.mock("@/lib/utils/email", () => ({
  contactNotifyConfigured: vi.fn(),
  sendContactNotification: vi.fn(),
}));

const valid = {
  name: "Jane",
  email: "jane@example.com",
  phone: "0712345678",
  subject: "Courses",
  message: "When is the next intake?",
};

let nextIp = 0;

function post(body: unknown, ip = `10.0.0.${++nextIp}`) {
  return POST(
    new Request("http://test/api/contact", {
      method: "POST",
      headers: { "x-real-ip": ip },
      body: JSON.stringify(body),
    }),
  );
}

beforeEach(() => {
  vi.mocked(contactNotifyConfigured).mockReturnValue(true);
});

afterEach(() => {
  vi.resetAllMocks();
  vi.restoreAllMocks();
});

describe("POST /api/contact", () => {
  it("sends a normal submission", async () => {
    const res = await post({ ...valid, referral_note: "" });
    expect(await res.json()).toEqual({ ok: true });
    expect(sendContactNotification).toHaveBeenCalledWith(valid);
  });

  it("accepts the submission and logs an error when unconfigured", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(contactNotifyConfigured).mockReturnValue(false);
    const res = await post(valid);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(sendContactNotification).not.toHaveBeenCalled();
    expect(console.error).toHaveBeenCalledExactlyOnceWith(
      "Email is not configured; contact message was not delivered",
    );
  });

  it("returns 502 when sending fails, logging only the error name", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const error = new Error("jane@example.com");
    error.name = "application_error";
    vi.mocked(sendContactNotification).mockRejectedValue(error);
    expect((await post(valid)).status).toBe(502);
    expect(console.error).toHaveBeenCalledWith("Contact email failed:", "application_error");
  });

  it("sends no email when the honeypot is filled", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const res = await post({ ...valid, referral_note: "spam" });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(sendContactNotification).not.toHaveBeenCalled();
  });

  it.each([null, [], "text"])("rejects a non-object body: %j", async (body) => {
    expect((await post(body)).status).toBe(400);
  });

  it("returns 429 after 5 requests from one IP", async () => {
    for (let i = 0; i < 5; i++) {
      expect((await post(valid, "192.0.2.1")).status).toBe(200);
    }
    const res = await post(valid, "192.0.2.1");
    expect(res.status).toBe(429);
    expect(res.headers.get("Retry-After")).toBeTruthy();
    expect(sendContactNotification).toHaveBeenCalledTimes(5);
  });
});
