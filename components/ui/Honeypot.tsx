import { HONEYPOT_FIELD } from "@/lib/validation/honeypot";

export function Honeypot() {
  return (
    <div aria-hidden="true" className="absolute -left-2500 size-px overflow-hidden">
      <input type="text" name={HONEYPOT_FIELD} tabIndex={-1} autoComplete="off" />
    </div>
  );
}
