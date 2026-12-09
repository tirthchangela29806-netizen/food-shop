"use client";

import { useState } from "react";
import { supabase } from "../lib/supabase";

export type AppliedCoupon = { code: string; pct: number; min: number };

export default function CouponBox({
  applied,
  onApply,
  subtotal,
}: {
  applied: AppliedCoupon | null;
  onApply: (c: AppliedCoupon | null) => void;
  subtotal: number;
}) {
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const apply = async () => {
    const c = code.trim().toUpperCase();
    if (!c) {
      setMsg("Please type a coupon code.");
      return;
    }
    setBusy(true);
    setMsg("");
    const { data, error } = await supabase.rpc("check_coupon", { coupon: c, cart: subtotal });
    setBusy(false);
    const row = Array.isArray(data) ? data[0] : null;
    if (error || !row) {
      setMsg("Could not check the coupon. Please try again.");
      return;
    }
    if (!row.ok) {
      setMsg(row.msg);
      return;
    }
    onApply({ code: c, pct: Number(row.pct), min: Number(row.min_amount ?? 0) });
    setCode("");
  };

  if (applied) {
    const short = subtotal < applied.min;
    return (
      <div>
        <div
          className={`flex items-center justify-between rounded-xl border px-3 py-2 text-sm ${
            short ? "border-amber-300 bg-amber-50" : "border-leaf/40 bg-green-50"
          }`}
        >
          <span>
            🎟️ <b>{applied.code}</b> {short ? "added" : `applied (${applied.pct}% off)`}
          </span>
          <button onClick={() => onApply(null)} className="text-red-600">
            Remove
          </button>
        </div>
        {short && (
          <p className="mt-1 text-xs text-amber-800">
            Add ₹{applied.min - subtotal} more to use this coupon (minimum cart ₹{applied.min}).
          </p>
        )}
      </div>
    );
  }

  return (
    <div>
      <div className="flex gap-2">
        <input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Coupon code"
          className="w-full min-w-0 flex-1 rounded-xl border border-amber-200 bg-white px-3 py-2 text-sm uppercase text-ink outline-none placeholder:normal-case placeholder:text-ink/40 focus:ring-2 focus:ring-saffron"
        />
        <button
          onClick={apply}
          disabled={busy}
          className="rounded-full bg-saffron px-4 py-2 text-sm font-semibold text-ink disabled:opacity-50"
        >
          {busy ? "..." : "Apply"}
        </button>
      </div>
      {msg && <p className="mt-1 text-xs text-red-600">{msg}</p>}
    </div>
  );
}