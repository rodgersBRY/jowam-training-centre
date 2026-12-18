import { nita } from "@/lib/data/site";
import { cn } from "@/lib/utils/cn";

const HEIGHTS = ["h-6", "h-9", "h-12"];
const HEIGHTS_LG = ["h-6 md:h-10", "h-10 md:h-16", "h-14 md:h-24"];

/** Ascending 3-step ladder, one bar per NITA grade (III up to I). */
export function GradeLadder({
  size = "sm",
  className,
}: {
  size?: "sm" | "lg";
  className?: string;
}) {
  const heights = size === "lg" ? HEIGHTS_LG : HEIGHTS;
  return (
    <ol
      aria-label={`Grades ${nita.grades.join(", ")}`}
      className={cn("flex items-end gap-1.5", className)}
    >
      {nita.grades.map((g, i) => (
        <li
          key={g}
          className={cn(
            "flex flex-col items-center justify-end rounded-t-md pb-1 font-display font-extrabold leading-none",
            size === "lg" ? "w-14 text-body md:w-20 md:text-h3" : "w-9 text-small",
            heights[i],
            i === nita.grades.length - 1
              ? "bg-brand-orange text-paper"
              : "bg-brand-orange/25 text-roast-text",
          )}
        >
          {g}
        </li>
      ))}
    </ol>
  );
}
