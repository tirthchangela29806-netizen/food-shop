"use client";

import { useFees } from "./useFees";

export default function Ticker({ names }: { names: string[] }) {
  const f = useFees();
  const parts = [
    ...names.slice(0, 10).map((n) => n.toUpperCase()),
    "SINCE 1999",
    `FREE DELIVERY ₹${f.freeMin}+`,
    "UPI & CASH ON DELIVERY",
  ];
  const half = (parts.join("  ✦  ") + "  ✦  ").repeat(3);

  return (
    <div className="overflow-hidden bg-ink py-2.5 text-xs font-bold tracking-[0.25em] text-turmeric">
      <div className="marquee">
        <span className="whitespace-pre pr-8">{half}</span>
        <span className="whitespace-pre pr-8" aria-hidden="true">
          {half}
        </span>
      </div>
    </div>
  );
}