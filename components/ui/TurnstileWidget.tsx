"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { RetryIcon, WarningIcon } from "@/components/ui/icons";
import { site } from "@/lib/data/site";

type TurnstileApi = {
  render: (container: HTMLElement, options: Record<string, unknown>) => string;
  reset: (widgetId: string) => void;
  remove: (widgetId: string) => void;
};

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
const SCRIPT_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
const SCRIPT_TIMEOUT_MS = 15000;
const phone = site.contact.phones[0];

let scriptPromise: Promise<TurnstileApi> | null = null;

// Loads Cloudflare's script once. A failed load can be retried by the next mount.
const loadTurnstile = () => {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  scriptPromise ??= new Promise<TurnstileApi>((resolve, reject) => {
    const script = document.createElement("script");
    const fail = () => {
      scriptPromise = null;
      script.remove();
      reject(new Error("Turnstile failed to load"));
    };
    const timer = window.setTimeout(fail, SCRIPT_TIMEOUT_MS);
    script.src = SCRIPT_SRC;
    script.async = true;
    script.onload = () => {
      window.clearTimeout(timer);
      if (window.turnstile) resolve(window.turnstile);
      else fail();
    };
    script.onerror = () => {
      window.clearTimeout(timer);
      fail();
    };
    document.head.appendChild(script);
  });
  return scriptPromise;
};

const problems = {
  expired: "The spam check expired. Please complete it again.",
  loadFailed: "The spam check didn't load. Please try again, or contact us on",
  challengeFailed:
    "The spam check failed. Turn off your ad blocker or browser shields for this site, then try again. You can also contact us on",
  unsupported:
    "This browser isn't supported by the spam check. Please use a different browser, or contact us on",
};

type Problem = { reason: keyof typeof problems; code?: string };

// Remount (change the key) to get a fresh token.
export function TurnstileWidget({ onToken }: { onToken: (token: string) => void }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | undefined>(undefined);
  const loggedCodes = useRef(new Set<string>());
  const [problem, setProblem] = useState<Problem | null>(siteKey ? null : { reason: "loadFailed" });
  // Bumped to load the script again after a failed load.
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [compact, setCompact] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!siteKey || !container) return;

    let cancelled = false;
    const logged = loggedCodes.current;
    const drop = (reason: Problem["reason"], code?: string) => {
      onToken("");
      setProblem({ reason, code });
    };

    loadTurnstile()
      .then((turnstile) => {
        if (cancelled) return;
        // The flexible widget needs 300px, so narrow spaces get the compact one.
        const narrow = container.clientWidth < 300;
        setCompact(narrow);
        widgetIdRef.current = turnstile.render(container, {
          sitekey: siteKey,
          theme: "light",
          size: narrow ? "compact" : "flexible",
          "response-field": false,
          callback: (token: string) => {
            setProblem(null);
            onToken(token);
          },
          "expired-callback": () => drop("expired"),
          "timeout-callback": () => drop("expired"),
          "unsupported-callback": () => drop("unsupported"),
          "error-callback": (code: string) => {
            // Turnstile retries by itself, so the same code can arrive many times.
            if (!logged.has(code)) {
              logged.add(code);
              console.error("[Turnstile] challenge failed", code);
            }
            drop("challengeFailed", code);
            return true;
          },
        });
      })
      .catch(() => {
        if (!cancelled) drop("loadFailed");
      });

    return () => {
      cancelled = true;
      if (widgetIdRef.current) window.turnstile?.remove(widgetIdRef.current);
      widgetIdRef.current = undefined;
      logged.clear();
      onToken("");
    };
  }, [onToken, loadAttempt]);

  const retry = () => {
    onToken("");
    setProblem(null);
    loggedCodes.current.clear();
    // The button disappears, so keep keyboard focus on the widget.
    containerRef.current?.focus();
    if (widgetIdRef.current) window.turnstile?.reset(widgetIdRef.current);
    else setLoadAttempt((count) => count + 1);
  };

  const canRetry = siteKey && (problem?.reason === "loadFailed" || problem?.reason === "challengeFailed");

  return (
    <div role="group" aria-label="Spam check" className="w-full">
      {/* Height is reserved so the form doesn't jump when the widget arrives. */}
      <div ref={containerRef} tabIndex={-1} className={`w-full ${compact ? "min-h-36.5" : "min-h-17.75"}`} />
      <div role="status">
        {problem && (
          <div className="mt-2">
            <p className="flex items-start gap-2 text-sm font-medium text-brand-orange">
              <WarningIcon className="mt-0.5 shrink-0" />
              <span>
                {problems[problem.reason]}
                {problem.reason !== "expired" && (
                  <>
                    {" "}
                    <a href={`tel:+${phone.raw}`} className="underline">
                      {phone.display}
                    </a>{" "}
                    or{" "}
                    <a href={`mailto:${site.contact.email}`} className="break-all underline">
                      {site.contact.email}
                    </a>
                    .
                  </>
                )}
                {problem.code && (
                  <span className="mt-1 block text-xs text-brand-brown/70">Error code: {problem.code}</span>
                )}
              </span>
            </p>
            {canRetry && (
              <Button type="button" variant="secondary" className="mt-2 text-sm" onClick={retry}>
                <RetryIcon />
                Try again
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
