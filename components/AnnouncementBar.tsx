"use client";

import { useEffect, useState } from "react";
import { useFees } from "./useFees";

export default function AnnouncementBar() {
  const f = useFees();
  const messages = [
    `🚚 Free home delivery on orders of ₹${f.freeMin} or more`,
    ...(f.cod > 0 ? [`💳 Pay by UPI and avoid the ₹${f.cod} cash on delivery charge`] : []),
    ...(f.shopLat !== null ? [`📍 No distance charge within ${f.freeKm} km of the shop`] : []),
    "⭐ Serving you since 1999",
  ];
  const [i, setI] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setI((x) => x + 1), 4000);
    return () => clearInterval(t);
  }, []);

  const n = messages.length;
  const idx = ((i % n) + n) % n;
  const go = (d: number) => setI((x) => (((x + d) % n) + n) % n);

  return (
    <div className="bg-saffron text-ink">
      <div className="mx-auto flex max-w-6xl items-center justify-center gap-3 px-4 py-2 text-sm font-semibold">
        <button onClick={() => go(-1)} aria-label="Previous message" className="px-2 text-lg">
          ‹
        </button>
        <p key={idx} className="fade-up min-w-0 flex-1 text-center md:flex-none">
          {messages[idx]}
        </p>
        <button onClick={() => go(1)} aria-label="Next message" className="px-2 text-lg">
          ›
        </button>
      </div>
    </div>
  );
}