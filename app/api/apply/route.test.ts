import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { courses } from "@/lib/data/courses";
import {
  enrolNotifyConfigured,
  sendEnrolAdminNotification,
} from "@/lib/utils/email";
import { verifyTurnstile } from "@/lib/utils/turnstile";
import { POST } from "./route";

vi.mock("@/lib/utils/turnstile", () => ({ verifyTurnstile: vi.fn() }));

vi.mock("@/lib/utils/email", () => ({
  enrolNotifyConfigured: vi.fn(),
  sendEnrolAdminNotification: vi.fn(),
}));

const valid = {
  surname: "Wanjiku",
  otherNames: "Jane",
  gender: "Female",
  dateOfBirth: "2000-01-01",
  nationality: "Kenyan",
  phone: "0712345678",
  email: "jane@example.com",
  idNumber: "12345678",
  educationLevel: "KCSE",
  courseSlug: courses[0].slug,
  format: "in-person",
  emergencyContactNames: "John Doe",
  emergencyRelationship: "Parent",
  emergencyPhone: "0712345679",
  consent: true,
  marketingConsent: true,
};

const fetchMock = vi.fn();
let nextIp = 0;

function post(body: unknown, ip = `10.0.0.${++nextIp}`) {
  return POST(
    new Request("http://test/api/apply", {
      method: "POST",
      headers: { "x-real-ip": ip },
      body: JSON.stringify(body),
    }),
  );
}

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock.mockResolvedValue(new Response("ok")));
  vi.stubEnv("N8N_REGISTRATION_WEBHOOK_URL", "https://n8n.invalid/webhook");
  vi.stubEnv("N8N_WEBHOOK_SECRET", "test-secret");
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.mocked(enrolNotifyConfigured).mockReturnValue(true);
  vi.stubEnv("TURNSTILE_SECRET_KEY", "test-secret");
  vi.mocked(verifyTurnstile).mockResolvedValue("passed");
});

afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("POST /api/apply", () => {
  it("forwards a normal submission with the secret header", async () => {
    const res = await post({ ...valid, referral_note: "", turnstileToken: "token" });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    const init = fetchMock.mock.calls[0][1];
    expect(init.headers["X-Webhook-Secret"]).toBe("test-secret");
    expect(JSON.parse(init.body)).not.toHaveProperty("referral_note");
    expect(JSON.parse(init.body)).not.toHaveProperty("turnstileToken");
    expect(sendEnrolAdminNotification).toHaveBeenCalledOnce();
  });

  it("still sends without the header when the secret is unset", async () => {
    vi.stubEnv("N8N_WEBHOOK_SECRET", "");
    const res = await post(valid);
    expect(res.status).toBe(200);
    expect(fetchMock.mock.calls[0][1].headers).not.toHaveProperty("X-Webhook-Secret");
    expect(console.warn).toHaveBeenCalledOnce();
  });

  it("makes no outbound call when the honeypot is filled", async () => {
    const res = await post({ ...valid, referral_note: "spam" });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(sendEnrolAdminNotification).not.toHaveBeenCalled();
  });

  it("still succeeds when the email fails, logging only the error name", async () => {
    const error = new Error("jane@example.com");
    error.name = "rate_limit_exceeded";
    vi.mocked(sendEnrolAdminNotification).mockRejectedValue(error);
    expect((await post(valid)).status).toBe(200);
    expect(console.error).toHaveBeenCalledWith("Enrolment email failed:", "rate_limit_exceeded");
  });

  it("skips the email when unconfigured", async () => {
    vi.mocked(enrolNotifyConfigured).mockReturnValue(false);
    expect((await post(valid)).status).toBe(200);
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(sendEnrolAdminNotification).not.toHaveBeenCalled();
    expect(console.warn).toHaveBeenCalledExactlyOnceWith(
      "Email is not configured; enrolment email skipped",
    );
  });

  it("logs only the status when the webhook rejects", async () => {
    fetchMock.mockResolvedValue(new Response("no", { status: 403 }));
    expect((await post(valid)).status).toBe(502);
    expect(console.error).toHaveBeenCalledWith("Registration webhook returned status", 403);
    expect(sendEnrolAdminNotification).not.toHaveBeenCalled();
  });

  it("logs only the name and cause code when the webhook is unreachable", async () => {
    fetchMock.mockRejectedValue(
      new TypeError("fetch https://n8n.invalid/webhook failed", {
        cause: { code: "ENOTFOUND" },
      }),
    );
    expect((await post(valid)).status).toBe(502);
    expect(console.error).toHaveBeenCalledWith(
      "Registration webhook failed:",
      "TypeError",
      "ENOTFOUND",
    );
  });

  it.each([null, [], "text", 1])("rejects a non-object body: %j", async (body) => {
    const res = await post(body);
    expect(res.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    ["rejected", 403],
    ["unavailable", 503],
  ] as const)("makes no outbound call when the spam check is %s", async (result, status) => {
    vi.mocked(verifyTurnstile).mockResolvedValue(result);
    expect((await post(valid)).status).toBe(status);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(sendEnrolAdminNotification).not.toHaveBeenCalled();
  });

  it("refuses submissions when the Turnstile secret is unset", async () => {
    vi.stubEnv("TURNSTILE_SECRET_KEY", "");
    expect((await post(valid)).status).toBe(503);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(sendEnrolAdminNotification).not.toHaveBeenCalled();
  });

  it("returns 429 after 10 requests from one IP", async () => {
    for (let i = 0; i < 10; i++) {
      expect((await post(valid, "192.0.2.1")).status).toBe(200);
    }
    const res = await post(valid, "192.0.2.1");
    expect(res.status).toBe(429);
    expect(Number(res.headers.get("Retry-After"))).toBeGreaterThan(0);
    expect((await res.json()).ok).toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(10);
  });
});
