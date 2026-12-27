import { NextResponse } from "next/server";
import { createRateLimiter, getClientIp } from "@/lib/utils/rate-limit";
import { isHoneypotFilled } from "@/lib/validation/honeypot";
import { checkTurnstile } from "@/lib/utils/turnstile-guard";
import { validateRegistration } from "@/lib/validation/registration";
import { courses } from "@/lib/data/courses";
import {
  enrolNotifyConfigured,
  sendEnrolAdminNotification,
} from "@/lib/utils/email";

const limiter = createRateLimiter({ limit: 10, windowMs: 10 * 60 * 1000 });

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

  const result = validateRegistration(body);
  if (!result.success) {
    return NextResponse.json(
      { ok: false, errors: result.errors },
      { status: 400 },
    );
  }

  const blocked = await checkTurnstile(req, body);
  if (blocked) return blocked;

  const webhook = process.env.N8N_REGISTRATION_WEBHOOK_URL;
  if (!webhook) {
    return NextResponse.json(
      { ok: false, message: "Registration is not configured" },
      { status: 500 },
    );
  }

  const payload = {
    ...result.data,
    submittedAt: new Date().toISOString(),
    consentRecorded: true,
  };

  // Still send without it, so a missing secret never drops a registration.
  const secret = process.env.N8N_WEBHOOK_SECRET;
  if (!secret) {
    console.warn("N8N_WEBHOOK_SECRET is not set; sending without it");
  }

  try {
    const upstream = await fetch(webhook, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(secret && { "X-Webhook-Secret": secret }),
      },
      body: JSON.stringify(payload),
    });
    if (!upstream.ok) {
      console.error("Registration webhook returned status", upstream.status);
      return NextResponse.json(
        { ok: false, message: "Could not record registration" },
        { status: 502 },
      );
    }
  } catch (error) {
    // Names and codes only; the message can contain the webhook URL.
    const { name, cause } = error as Error & { cause?: { code?: string } };
    console.error("Registration webhook failed:", name, cause?.code ?? "");
    return NextResponse.json(
      { ok: false, message: "Could not reach the registration service" },
      { status: 502 },
    );
  }

  if (enrolNotifyConfigured()) {
    const course = courses.find((c) => c.slug === result.data.courseSlug);
    try {
      await sendEnrolAdminNotification({
        name: `${result.data.surname} ${result.data.otherNames}`,
        phone: result.data.phone,
        email: result.data.email,
        course: course?.title ?? result.data.courseSlug,
        format: result.data.format,
        submittedAt: payload.submittedAt,
        sheetUrl: process.env.REGISTRATION_SHEET_URL,
      });
    } catch (error) {
      // Registration already recorded via webhook; email is best-effort only.
      console.error("Enrolment email failed:", (error as Error).name);
    }
  } else {
    console.warn("Email is not configured; enrolment email skipped");
  }

  return NextResponse.json({ ok: true });
}
