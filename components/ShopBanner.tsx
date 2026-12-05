"use client";

import { useEffect, useState } from "react";
import { shopStatus, HOURS_TEXT } from "../lib/hours";

export default function ShopBanner() {
  const [status, setStatus] = useState<ReturnType<typeof shopStatus> | null>(null);

  useEffect(() => {
    const update = () => setStatus(shopStatus());
    update();
    const timer = setInterval(update, 30000);
    return () => clearInterval(timer);
  }, []);

  if (!status) return null;

  return (
    <div className="relative mx-auto -mt-6 max-w-xl px-4">
      <div
        className={`rounded-2xl border bg-white px-5 py-3 text-center shadow-lg ${
          status.open ? "border-leaf/40" : "border-red-300"
        }`}
      >
        <p className={`font-semibold ${status.open ? "text-leaf" : "text-red-600"}`}>
          {status.open ? "🟢 Open now" : "🔴 Closed now"}{" "}
          <span className="font-normal text-ink/70">· {status.message}</span>
        </p>
        <p className="mt-0.5 text-xs text-ink/60">{HOURS_TEXT}</p>
      </div>
    </div>
  );
}