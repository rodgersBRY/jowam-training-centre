import { BadgeCheckIcon, ArrowIcon } from "@/components/ui/icons";
import { GradeLadder } from "@/components/ui/GradeLadder";
import { formatPrice } from "@/lib/data/courses";
import { nita } from "@/lib/data/site";
import { cn } from "@/lib/utils/cn";

/** Compact dark seal card for the course sidebar and mobile top. */
export function NitaCard({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "rounded-card border border-brand-orange/60 bg-roast p-5 text-roast-text shadow-card",
        className,
      )}
    >
      <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-brand-orange">
        <BadgeCheckIcon size={18} className="shrink-0" />
        NITA Accredited Trade Test Centre
      </p>

      <div className="mt-3 flex items-end justify-between gap-4">
        <p className="font-display text-h3 font-extrabold leading-none text-paper">
          Grades {nita.grades.join(" · ")}
        </p>
        <GradeLadder />
      </div>

      <dl className="mt-3 space-y-1 text-small">
        <div className="flex justify-between gap-3">
          <dt className="text-roast-text/70">Sittings</dt>
          <dd>{nita.testMonths.join(" · ")}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-roast-text/70">Registration</dt>
          <dd>{formatPrice(nita.registrationFee)}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-roast-text/70">Centre code</dt>
          <dd>{nita.centreCode}</dd>
        </div>
      </dl>

      <a
        href="#nita-trade-test"
        className="mt-3 inline-flex items-center gap-1.5 text-small font-semibold text-brand-orange hover:underline"
      >
        How it works <ArrowIcon size={14} />
      </a>
    </div>
  );
}
