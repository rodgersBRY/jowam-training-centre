import { useId } from "react";
import { nita } from "@/lib/data/site";
import { cn } from "@/lib/utils/cn";

const LABEL = `Accredited by the ${nita.fullName} (NITA) as a trade test centre`;
const RING_TEXT = "NITA ACCREDITED · 1937 ·";

/** Small stamp for the navbar. Only the ring text rotates. */
export function NitaSealCompact({ className }: { className?: string }) {
  const ringId = `nita-seal-sm-${useId().replace(/:/g, "")}`;
  return (
    <svg
      viewBox="0 0 200 200"
      role="img"
      aria-label={LABEL}
      className={cn("size-10 shrink-0 md:size-12", className)}
    >
      <defs>
        <path
          id={ringId}
          d="M 100 100 m -74 0 a 74 74 0 1 1 148 0 a 74 74 0 1 1 -148 0"
        />
      </defs>
      <circle cx="100" cy="100" r="98" className="fill-brand-orange" />
      <g
        className="motion-safe:animate-nita-spin"
        style={{ transformOrigin: "100px 100px" }}
      >
        <text fontSize="24" fontWeight="800" className="fill-paper font-display">
          <textPath
            href={`#${ringId}`}
            textLength="460"
            lengthAdjust="spacing"
          >
            {RING_TEXT}
          </textPath>
        </text>
      </g>
      <circle cx="100" cy="100" r="62" className="fill-roast" />
      <text
        x="100"
        y="100"
        fontSize="34"
        fontWeight="800"
        textAnchor="middle"
        dominantBaseline="central"
        className="fill-paper font-display"
      >
        NITA
      </text>
    </svg>
  );
}
