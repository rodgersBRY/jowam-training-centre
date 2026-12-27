"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { courses, getCourseBySlug } from "@/lib/data/courses";
import { formatLabels, type ClassFormat } from "@/lib/data/formats";
import { track, AnalyticsEvent } from "@/lib/utils/analytics";
import { cn } from "@/lib/utils/cn";
import {
  registrationSchema,
  type RegistrationPayload,
} from "@/lib/validation/registration";
import { Button } from "@/components/ui/Button";
import { Honeypot } from "@/components/ui/Honeypot";
import { HONEYPOT_FIELD } from "@/lib/validation/honeypot";
import { TURNSTILE_FIELD } from "@/lib/validation/turnstile";
import { TurnstileWidget } from "@/components/ui/TurnstileWidget";
import { Field } from "../ui/InputField";

type Errors = Partial<Record<string, string>>;
type Status = "idle" | "submitting" | "success" | "error" | "limited" | "unverified";

const inputCls =
  "w-full min-h-[48px] rounded-card border border-line bg-white px-3.5 text-[16px] text-roast focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-orange";

const fieldset = "space-y-5 rounded-card border border-line p-5 md:p-6";
const legend = "px-2 font-display text-[1.05rem] font-semibold text-roast";

export function RegistrationForm({
  defaultCourse,
  defaultFormat = "in-person",
}: {
  defaultCourse?: string;
  defaultFormat?: ClassFormat;
}) {
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<Status>("idle");
  const [courseSlug, setCourseSlug] = useState(defaultCourse ?? "");
  const [format, setFormat] = useState<ClassFormat>(defaultFormat);
  const formRef = useRef<HTMLFormElement>(null);
  const [turnstileToken, setTurnstileToken] = useState("");
  // Tokens work once, so the widget is remounted after each attempt.
  const [attempt, setAttempt] = useState(0);
  // Set when the server says why the spam check failed.
  const [serverMessage, setServerMessage] = useState("");

  const onlineAvailable = Boolean(getCourseBySlug(courseSlug)?.online);
  // Force in-person when the chosen course has no online option.
  const effectiveFormat: ClassFormat = onlineAvailable ? format : "in-person";

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const form = e.currentTarget;
    const fd = new FormData(form);
    const payload = {
      surname: fd.get("surname"),
      otherNames: fd.get("otherNames"),
      gender: fd.get("gender"),
      dateOfBirth: fd.get("dateOfBirth"),
      nationality: fd.get("nationality"),
      phone: fd.get("phone"),
      email: fd.get("email"),
      idNumber: fd.get("idNumber"),
      educationLevel: fd.get("educationLevel"),
      courseSlug: fd.get("courseSlug"),
      format: effectiveFormat,
      emergencyContactNames: fd.get("emergencyContactNames"),
      emergencyRelationship: fd.get("emergencyRelationship"),
      emergencyPhone: fd.get("emergencyPhone"),
      consent: fd.get("consent") === "on",
      marketingConsent: fd.get("marketingConsent") === "on",
      clientTimestamp: new Date().toISOString(),
    };

    const parsed = registrationSchema.safeParse(payload);
    if (!parsed.success) {
      const errs: Errors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path.join(".");
        if (key && !errs[key]) errs[key] = issue.message;
      }

      setErrors(errs);
      const first = Object.keys(errs)[0];
      if (first) form.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();

      return;
    }

    setErrors({});
    if (!turnstileToken) {
      setStatus("unverified");
      return;
    }

    setServerMessage("");
    setStatus("submitting");

    try {
      const res = await fetch("/api/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(parsed.data satisfies RegistrationPayload),
          [HONEYPOT_FIELD]: fd.get(HONEYPOT_FIELD),
          [TURNSTILE_FIELD]: turnstileToken,
        }),
      });

      if (res.status === 429) {
        setStatus("limited");
        return;
      }
      if (!res.ok) {
        const result = await res.json().catch(() => null);
        if (result?.code?.startsWith("verification_")) {
          setServerMessage(result.message);
        }
        throw new Error("Request failed");
      }

      track(AnalyticsEvent.registrationSubmit, {
        course: parsed.data.courseSlug,
        format: parsed.data.format,
      });

      setStatus("success");
      form.reset();
    } catch {
      setStatus("error");
    } finally {
      setAttempt((count) => count + 1);
    }
  }

  if (status === "success") {
    return (
      <div className="rounded-card border border-line bg-paper p-8 text-center">
        <h2 className="text-(length:--text-h3) font-semibold text-roast">
          Registration received
        </h2>
        <p className="measure mx-auto mt-3 text-brand-brown">
          Thank you. Our admissions team will confirm your place and assign your
          registration number shortly. Please bring your ID or passport on your
          first day.
        </p>
      </div>
    );
  }

  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate className="space-y-6">
      <Honeypot />
      <fieldset className={fieldset}>
        <legend className={legend}>1. Personal details</legend>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="surname" label="Surname" error={errors.surname}>
            <input
              id="surname"
              name="surname"
              className={inputCls}
              autoComplete="family-name"
              aria-describedby={errors.surname ? "surname-error" : undefined}
            />
          </Field>
          <Field id="otherNames" label="Other names" error={errors.otherNames}>
            <input
              id="otherNames"
              name="otherNames"
              className={inputCls}
              autoComplete="given-name"
            />
          </Field>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field
            id="dateOfBirth"
            label="Date of birth"
            error={errors.dateOfBirth}
          >
            <input
              id="dateOfBirth"
              name="dateOfBirth"
              type="date"
              className={inputCls}
            />
          </Field>
          <Field
            id="nationality"
            label="Nationality"
            error={errors.nationality}
          >
            <input
              id="nationality"
              name="nationality"
              defaultValue="Kenyan"
              className={inputCls}
            />
          </Field>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="phone" label="Phone number" error={errors.phone}>
            <input
              id="phone"
              name="phone"
              type="tel"
              inputMode="tel"
              placeholder="07XX XXX XXX"
              className={inputCls}
              autoComplete="tel"
            />
          </Field>
          <Field id="email" label="Email address" error={errors.email}>
            <input
              id="email"
              name="email"
              type="email"
              inputMode="email"
              className={inputCls}
              autoComplete="email"
            />
          </Field>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field
            id="idNumber"
            label="ID / Passport number"
            error={errors.idNumber}
          >
            <input id="idNumber" name="idNumber" className={inputCls} />
          </Field>
          <Field id="gender" label="Gender" error={errors.gender}>
            <select
              id="gender"
              name="gender"
              className={inputCls}
              defaultValue=""
            >
              <option value="" disabled>
                Select…
              </option>
              <option>Male</option>
              <option>Female</option>
            </select>
          </Field>
        </div>
      </fieldset>

      <fieldset className={fieldset}>
        <legend className={legend}>2. Education &amp; course</legend>
        <Field
          id="educationLevel"
          label="Highest education level"
          error={errors.educationLevel}
        >
          <select
            id="educationLevel"
            name="educationLevel"
            className={inputCls}
            defaultValue=""
          >
            <option value="" disabled>
              Select…
            </option>
            <option>KCPE</option>
            <option>KCSE</option>
            <option>Diploma</option>
            <option>Degree</option>
          </select>
        </Field>
        <Field id="courseSlug" label="Course" error={errors.courseSlug}>
          <select
            id="courseSlug"
            name="courseSlug"
            className={inputCls}
            value={courseSlug}
            onChange={(e) => setCourseSlug(e.target.value)}
          >
            <option value="" disabled>
              Select a course…
            </option>
            {courses.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.title}
              </option>
            ))}
          </select>
        </Field>
        <Field id="format" label="Preferred class format" error={errors.format}>
          <div
            role="radiogroup"
            aria-label="Preferred class format"
            className="flex flex-col gap-2 sm:flex-row sm:gap-3"
          >
            {(["in-person", "online"] as ClassFormat[]).map((f) => {
              const disabled = f === "online" && !onlineAvailable;
              const checked = effectiveFormat === f;
              return (
                <label
                  key={f}
                  className={cn(
                    "flex flex-1 items-center gap-2 rounded-card border px-4 py-3",
                    checked ? "border-brand-orange" : "border-line",
                    disabled
                      ? "cursor-not-allowed opacity-50"
                      : "cursor-pointer",
                  )}
                >
                  <input
                    type="radio"
                    name="format"
                    value={f}
                    checked={checked}
                    disabled={disabled}
                    onChange={() => setFormat(f)}
                    className="h-4 w-4 accent-brand-orange"
                  />
                  <span className="font-medium text-brand-brown">
                    {formatLabels[f]}
                  </span>
                </label>
              );
            })}
          </div>
          {!onlineAvailable && (
            <p className="mt-1.5 text-small text-brand-brown/70">
              This course is available in person only.
            </p>
          )}
          {onlineAvailable && effectiveFormat === "online" && (
            <p className="mt-1.5 text-small text-brand-brown/70">
              Online includes the weekly in-person Saturday practicals.
            </p>
          )}
        </Field>
      </fieldset>

      <fieldset className={fieldset}>
        <legend className={legend}>3. Emergency contact Information</legend>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field
            id="emergencyContactNames"
            label="Emergency contact names"
            error={errors.emergencyContactNames}
          >
            <input
              id="emergencyContactNames"
              name="emergencyContactNames"
              className={inputCls}
            />
          </Field>
          <Field
            id="emergencyRelationship"
            label="Relationship"
            error={errors.emergencyRelationship}
          >
            <input
              id="emergencyRelationship"
              name="emergencyRelationship"
              className={inputCls}
            />
          </Field>
        </div>
        <Field
          id="emergencyPhone"
          label="Emergency contact phone"
          error={errors.emergencyPhone}
        >
          <input
            id="emergencyPhone"
            name="emergencyPhone"
            type="tel"
            inputMode="tel"
            placeholder="07XX XXX XXX"
            className={inputCls}
          />
        </Field>
      </fieldset>

      <div className="flex items-start gap-3">
        <input
          id="consent"
          name="consent"
          type="checkbox"
          className="mt-1 h-5 w-5 shrink-0 accent-brand-orange"
        />
        <label htmlFor="consent" className="text-[0.9rem] text-brand-brown">
          I agree to Jowam Coffee Training Centre collecting and processing my
          personal data as described in the{" "}
          <Link
            href="/privacy-policy"
            className="font-semibold text-brand-orange underline"
          >
            Privacy Policy
          </Link>
          , in line with Kenya&rsquo;s Data Protection Act, 2019.
        </label>
      </div>
      {errors.consent && (
        <p
          role="alert"
          className="text-[0.85rem] font-medium text-brand-orange"
        >
          {errors.consent}
        </p>
      )}

      <div className="flex items-start gap-3">
        <input
          id="marketingConsent"
          name="marketingConsent"
          type="checkbox"
          className="mt-1 h-5 w-5 shrink-0 accent-brand-orange"
        />
        <label
          htmlFor="marketingConsent"
          className="text-[0.9rem] text-brand-brown"
        >
          I consent to Jowam using my photo and/or testimonial for marketing
          purposes.
        </label>
      </div>
      {errors.marketingConsent && (
        <p
          role="alert"
          className="text-[0.85rem] font-medium text-brand-orange"
        >
          {errors.marketingConsent}
        </p>
      )}

      {status === "error" && (
        <p
          role="alert"
          className="rounded-card bg-brand-orange/10 p-3 text-[0.9rem] font-medium text-brand-orange"
        >
          {serverMessage ||
            "Something went wrong submitting your registration. Please try again, or reach us on WhatsApp."}
        </p>
      )}

      {status === "limited" && (
        <p
          role="alert"
          className="rounded-card bg-brand-orange/10 p-3 text-[0.9rem] font-medium text-brand-orange"
        >
          Too many attempts from your network. Your details are still here.
          Please wait 10 minutes and try again, or reach us on WhatsApp.
        </p>
      )}

      <TurnstileWidget key={attempt} onToken={setTurnstileToken} />

      {status === "unverified" && !turnstileToken && (
        <p role="alert" className="text-[0.85rem] font-medium text-brand-orange">
          Please wait for the spam check above to finish, then submit again.
        </p>
      )}

      <Button
        type="submit"
        variant="primary"
        disabled={status === "submitting"}
        className="w-full"
      >
        {status === "submitting" ? "Submitting…" : "Submit registration"}
      </Button>
      <p className="text-center text-[0.8rem] text-brand-brown/70">
        Your registration number is assigned by our admissions team after
        submission. You&rsquo;ll sign in person on your first day.
      </p>
    </form>
  );
}
