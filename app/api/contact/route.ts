import { NextResponse } from "next/server";
import { createRateLimiter, getClientIp } from "@/lib/utils/rate-limit";
import { isHoneypotFilled } from "@/lib/validation/honeypot";
import {
  contactNotifyConfigured,
  sendContactNotification,
} from "@/lib/utils/emailjs-server";
import { validateContactForm } from "@/lib/validation/contact";

const limiter = createRateLimiter({ limit: 5, windowMs: 10 * 60 * 1000 });

export async function POST(req: Request) {
  const { allowed, retryAfter } = limiter.check(getClientIp(req));
  if (!allowed) {
    return NextResponse.json(
      { ok: false, message: "Too many requests. Please try again later." },
      { status: 429, headers: { "Retry-After": String(retryAfter) } },
    );
  }

  let body: unknown;

  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, message: "Invalid JSON" },
      { status: 400 },
    );
  }

  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return NextResponse.json(
      { ok: false, message: "Invalid request body" },
      { status: 400 },
    );
  }

  // Answer as if it worked, so bots get no hint.
  if (isHoneypotFilled(body)) {
    console.warn("Honeypot filled; submission dropped");
    return NextResponse.json({ ok: true });
  }

  const result = validateContactForm(body);
  if (!result.success) {
    return NextResponse.json(
      { ok: false, errors: result.errors },
      { status: 400 },
    );
  }

  if (!contactNotifyConfigured) {
    return NextResponse.json(
      { ok: false, message: "Contact form is not configured" },
      { status: 500 },
    );
  }

  try {
    await sendContactNotification({
      to_email: process.env.ENROL_ADMIN_EMAIL ?? "",
      from_name: result.data.name,
      from_email: result.data.email,
      from_phone: result.data.phone,
      subject: result.data.subject,
      message: result.data.message,
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { ok: false, message: "Could not send the email" },
      { status: 502 },
    );
  }
}
