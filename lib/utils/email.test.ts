import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  contactNotifyConfigured,
  enrolNotifyConfigured,
  sendContactNotification,
  sendEnrolAdminNotification,
} from "./email";

const sendMock = vi.hoisted(() => vi.fn());

vi.mock("resend", () => ({
  Resend: class {
    emails = { send: sendMock };
  },
}));

const contact = {
  name: "Jane <b>",
  email: "jane@example.com",
  phone: "0712345678",
  subject: "Courses\r\nBcc: x@example.com",
  message: "Line one & \"two\"\nLine <script>",
};

const enrol = {
  name: "Wanjiku\nJane",
  email: "jane@example.com",
  phone: "0712345678",
  course: "Barista <Pro>",
  format: "online",
  submittedAt: "2026-12-24T09:30:00.000Z",
  sheetUrl: "https://sheet.invalid/d?a=1&b=2",
};

beforeEach(() => {
  vi.stubEnv("RESEND_API_KEY", "re_test");
  vi.stubEnv("EMAIL_FROM", "Jowam <noreply@example.com>");
  vi.stubEnv("ENROL_ADMIN_EMAIL", "admin@example.com");
  sendMock.mockResolvedValue({ data: { id: "1" }, error: null });
});

afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllEnvs();
});

describe("contact notification", () => {
  it("sends to the admin with the sender as replyTo", async () => {
    await sendContactNotification(contact);
    expect(sendMock).toHaveBeenCalledWith(
      expect.objectContaining({
        from: "Jowam <noreply@example.com>",
        to: "admin@example.com",
        replyTo: "jane@example.com",
      }),
    );
  });

  it("escapes HTML, keeps line breaks and strips subject newlines", async () => {
    await sendContactNotification(contact);
    const { subject, html, text } = sendMock.mock.calls[0][0];
    expect(subject).toBe("Contact form: Courses Bcc: x@example.com");
    expect(html).toContain("Jane &lt;b&gt;");
    expect(html).toContain("Line one &amp; &quot;two&quot;<br>Line &lt;script&gt;");
    expect(html).not.toContain("<script>");
    expect(text).toContain(contact.message);
  });
});

describe("enrol notification", () => {
  it("includes every field, with Nairobi time and the sheet link", async () => {
    await sendEnrolAdminNotification(enrol);
    const { replyTo, subject, html, text } = sendMock.mock.calls[0][0];
    expect(replyTo).toBe(enrol.email);
    expect(subject).toBe("New enrolment: Wanjiku Jane - Barista <Pro>");
    expect(html).toContain("Barista &lt;Pro&gt;");
    expect(html).toContain('href="https://sheet.invalid/d?a=1&amp;b=2"');
    for (const value of [enrol.phone, enrol.email, enrol.format, "12:30", enrol.sheetUrl]) {
      expect(text).toContain(value);
    }
  });
});

describe("failures", () => {
  it("throws with the Resend error name when the SDK returns an error", async () => {
    sendMock.mockResolvedValue({
      data: null,
      error: { name: "validation_error", message: "jane@example.com is invalid" },
    });
    await expect(sendContactNotification(contact)).rejects.toMatchObject({
      name: "validation_error",
      message: "Resend send failed",
    });
  });

  it.each(["RESEND_API_KEY", "EMAIL_FROM", "ENROL_ADMIN_EMAIL"])(
    "is unconfigured without %s",
    async (key) => {
      vi.stubEnv(key, "");
      expect(contactNotifyConfigured()).toBe(false);
      expect(enrolNotifyConfigured()).toBe(false);
      await expect(sendEnrolAdminNotification(enrol)).rejects.toThrow("not configured");
      expect(sendMock).not.toHaveBeenCalled();
    },
  );
});
