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
    <div
      className={`mb-6 rounded border p-3 text-sm ${
        status.open ? "border-green-600 text-green-400" : "border-red-500 text-red-400"
      }`}
    >
      <p className="font-bold">{status.open ? "🟢 Open now" : "🔴 Closed now"}</p>
      <p className="text-gray-300">{status.message}</p>
      <p className="text-gray-400">{HOURS_TEXT}</p>
    </div>
  );
}