// Server-only: checks a Turnstile token with Cloudflare.
const SITEVERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const TIMEOUT_MS = 8000;
const MAX_TOKEN_LENGTH = 2048;

// These mean we or Cloudflare are at fault, not the visitor.
const SERVICE_ERRORS = ["missing-input-secret", "invalid-input-secret", "bad-request", "internal-error"];

export type Verification = "passed" | "rejected" | "unavailable";

export async function verifyTurnstile(token: unknown, secret: string, ip?: string): Promise<Verification> {
  if (typeof token !== "string" || !token || token.length > MAX_TOKEN_LENGTH) return "rejected";

  try {
    const response = await fetch(SITEVERIFY_URL, {
      method: "POST",
      body: new URLSearchParams({ secret, response: token, ...(ip && { remoteip: ip }) }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const result = (await response.json()) as { success?: boolean; "error-codes"?: string[] };

    if (response.ok && result.success === true) return "passed";

    const codes = result["error-codes"] ?? [];
    if (!response.ok || codes.some((code) => SERVICE_ERRORS.includes(code))) {
      console.error("turnstile: siteverify error", { status: response.status, codes });
      return "unavailable";
    }
    return "rejected";
  } catch (error) {
    // Name only, so the token and secret can never reach the logs.
    console.error("turnstile: siteverify unreachable", { name: (error as Error)?.name });
    return "unavailable";
  }
}
