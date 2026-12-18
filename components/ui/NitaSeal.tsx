import { useId } from "react";
import { BadgeCheckIcon } from "@/components/ui/icons";
import { nita } from "@/lib/data/site";
import { cn } from "@/lib/utils/cn";

const LABEL = `Accredited by the ${nita.fullName} (NITA) as a trade test centre, code ${nita.centreCode}`;
const RING_TEXT = "NITA ACCREDITED · TRADE TEST CENTRE ·";

/** Circular accreditation stamp. */
export function NitaSeal({ className }: { className?: string }) {
  const ringId = `nita-seal-${useId().replace(/:/g, "")}`;
  return (
    <div
      role="img"
      aria-label={LABEL}
      className={cn(
        "relative size-28 shrink-0 -rotate-6 drop-shadow-xl md:size-32 2xl:size-40",
        className,
      )}
    >
      <svg viewBox="0 0 200 200" aria-hidden="true" className="size-full">
        <defs>
          <path
            id={ringId}
            d="M 100 100 m -76 0 a 76 76 0 1 1 152 0 a 76 76 0 1 1 -152 0"
          />
        </defs>
        <circle cx="100" cy="100" r="98" className="fill-brand-orange" />
        <circle
          cx="100"
          cy="100"
          r="92"
          fill="none"
          strokeWidth="1.5"
          className="stroke-paper/70"
        />
        <circle cx="100" cy="100" r="64" className="fill-roast" />
        <circle
          cx="100"
          cy="100"
          r="60"
          fill="none"
          strokeWidth="1"
          className="stroke-brand-orange"
        />
        <text
          fontSize="17"
          fontWeight="800"
          className="fill-paper font-display"
        >
          <textPath
            href={`#${ringId}`}
            textLength="472"
            lengthAdjust="spacing"
          >
            {RING_TEXT}
          </textPath>
        </text>
      </svg>

      <div
        aria-hidden="true"
        className="absolute inset-0 flex flex-col items-center justify-center text-paper"
      >
        <BadgeCheckIcon size={20} className="text-brand-orange" />
        <span className="font-display text-xl font-extrabold leading-none md:text-2xl 2xl:text-3xl">
          {nita.centreCode}
        </span>
        <span className="mt-0.5 hidden text-[8px] font-semibold uppercase tracking-widest text-roast-text md:block">
          Centre code
        </span>
      </div>
    </div>
  );
}
