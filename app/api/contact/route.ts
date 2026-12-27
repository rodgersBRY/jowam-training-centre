import { NextResponse } from "next/server";
import { createRateLimiter, getClientIp } from "@/lib/utils/rate-limit";
import { isHoneypotFilled } from "@/lib/validation/honeypot";
import { checkTurnstile } from "@/lib/utils/turnstile-guard";
import {
  contactNotifyConfigured,
  sendContactNotification,
} from "@/lib/utils/email";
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

  const blocked = await checkTurnstile(req, body);
  if (blocked) return blocked;

  if (!contactNotifyConfigured()) {
    console.error("Email is not configured; contact message was not delivered");
    return NextResponse.json({ ok: true });
  }

  try {
    await sendContactNotification(result.data);

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Contact email failed:", (error as Error).name);
    return NextResponse.json(
      { ok: false, message: "Could not send the email" },
      { status: 502 },
    );
  }
}
