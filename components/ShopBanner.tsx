"use client";

import { HOURS_TEXT } from "../lib/hours";
import { useShopStatus } from "./useShopStatus";

export default function ShopBanner() {
  const status = useShopStatus();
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