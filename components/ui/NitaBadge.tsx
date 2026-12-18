import { BadgeCheckIcon } from "@/components/ui/icons";
import { nita } from "@/lib/data/site";
import { cn } from "@/lib/utils/cn";

const LABEL = `Accredited by the ${nita.fullName} (NITA) as a trade test centre, code ${nita.centreCode}`;

export function NitaBadge({
  className,
  showCode = false,
}: {
  className?: string;
  showCode?: boolean;
}) {
  return (
    <span
      title={LABEL}
      aria-label={LABEL}
      role="img"
      className={cn(
        "inline-flex w-fit items-center gap-1.5 rounded-pill border border-brand-orange/40 bg-roast/40 px-3 py-1 text-xs font-semibold text-brand-orange",
        className,
      )}
    >
      <BadgeCheckIcon className="shrink-0" />
      NITA Accredited
      {showCode && ` · Code ${nita.centreCode}`}
    </span>
  );
}
