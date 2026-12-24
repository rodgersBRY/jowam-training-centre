import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { courses } from "@/lib/data/courses";
import { sendEnrolAdminNotification } from "@/lib/utils/emailjs-server";
import { POST } from "./route";

vi.mock("@/lib/utils/emailjs-server", () => ({
  enrolNotifyConfigured: true,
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
});

afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("POST /api/apply", () => {
  it("forwards a normal submission with the secret header", async () => {
    const res = await post({ ...valid, referral_note: "" });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    const init = fetchMock.mock.calls[0][1];
    expect(init.headers["X-Webhook-Secret"]).toBe("test-secret");
    expect(JSON.parse(init.body)).not.toHaveProperty("referral_note");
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

  it.each([null, [], "text", 1])("rejects a non-object body: %j", async (body) => {
    const res = await post(body);
    expect(res.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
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
