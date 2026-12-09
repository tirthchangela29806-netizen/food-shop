"use client";

import { useState } from "react";
import { supabase } from "../lib/supabase";

export type AppliedCoupon = { code: string; pct: number };

export default function CouponBox({
  applied,
  onApply,
}: {
  applied: AppliedCoupon | null;
  onApply: (c: AppliedCoupon | null) => void;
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
    const { data, error } = await supabase.rpc("check_coupon", { coupon: c });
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
    onApply({ code: c, pct: Number(row.pct) });
    setCode("");
  };

  if (applied) {
    return (
      <div className="flex items-center justify-between rounded-xl border border-leaf/40 bg-green-50 px-3 py-2 text-sm">
        <span>
          🎟️ <b>{applied.code}</b> applied ({applied.pct}% off)
        </span>
        <button onClick={() => onApply(null)} className="text-red-600">
          Remove
        </button>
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
          className="min-w-0 flex-1 rounded-xl border border-amber-200 bg-white px-3 py-2 text-sm uppercase text-ink outline-none placeholder:normal-case placeholder:text-ink/40 focus:ring-2 focus:ring-saffron"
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