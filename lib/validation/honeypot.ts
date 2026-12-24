/** Hidden form field that people leave empty and bots tend to fill. */
export const HONEYPOT_FIELD = "referral_note";

export function isHoneypotFilled(body: object) {
  const value = (body as Record<string, unknown>)[HONEYPOT_FIELD];
  return value !== undefined && value !== null && value !== "";
}
