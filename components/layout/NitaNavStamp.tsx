"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NitaSealCompact } from "@/components/ui/NitaSealCompact";
import { cn } from "@/lib/utils/cn";

/** Navbar stamp: always visible, except on the homepage until the hero scrolls out. */
export function NitaNavStamp() {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const [heroGone, setHeroGone] = useState(false);
  const show = !isHome || heroGone;

  useEffect(() => {
    if (!isHome) return;
    const hero = document.getElementById("home-hero");
    if (!hero) return;
    // Offset by the sticky header height so "out of view" means under the bar.
    const io = new IntersectionObserver(
      ([entry]) => setHeroGone(!entry.isIntersecting),
      { rootMargin: "-64px 0px 0px 0px" },
    );
    io.observe(hero);
    return () => io.disconnect();
  }, [isHome]);

  // Space is always reserved so nav items never jump when it appears.
  return (
    <Link
      href="/courses/professional-barista-course#nita-trade-test"
      aria-label="NITA accredited trade test centre. See the trade test details"
      title="NITA accredited trade test centre"
      aria-hidden={!show}
      tabIndex={show ? 0 : -1}
      className={cn(
        "-mr-2 shrink-0 transition-[opacity,scale] duration-300 ease-out md:-ml-1 md:-mr-4",
        show
          ? "scale-100 opacity-100"
          : "pointer-events-none scale-50 opacity-0",
      )}
    >
      <NitaSealCompact />
    </Link>
  );
}
