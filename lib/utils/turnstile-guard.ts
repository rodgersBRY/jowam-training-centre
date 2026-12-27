// Server-only: the spam check shared by the form routes.
import { NextResponse } from "next/server";
import { getClientIp } from "@/lib/utils/rate-limit";
import { verifyTurnstile } from "@/lib/utils/turnstile";
import { TURNSTILE_FIELD } from "@/lib/validation/turnstile";

const fail = (status: number, message: string, code?: string) =>
  NextResponse.json({ ok: false, message, code }, { status });

/** Returns an error response, or null when the submission may go ahead. */
export async function checkTurnstile(req: Request, body: object) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  // Fails closed: nothing is sent without the secret.
  if (!secret) {
    console.error("Form submission refused: TURNSTILE_SECRET_KEY must be set");
    return fail(503, "This form is temporarily unavailable. Please reach us on WhatsApp.");
  }

  const token = (body as Record<string, unknown>)[TURNSTILE_FIELD];
  const ip = getClientIp(req);
  const verification = await verifyTurnstile(token, secret, ip === "unknown" ? undefined : ip);

  if (verification === "rejected") {
    return fail(
      403,
      "We couldn't confirm you're not a robot. Please complete the check and try again.",
      "verification_failed",
    );
  }
  if (verification === "unavailable") {
    return fail(
      503,
      "We couldn't run the spam check just now. Please try again, or reach us on WhatsApp.",
      "verification_unavailable",
    );
  }
  return null;
}
