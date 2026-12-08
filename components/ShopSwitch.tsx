"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

export default function ShopSwitch() {
  const [closed, setClosed] = useState(false);
  const [ready, setReady] = useState(false);
  const [note, setNote] = useState("");
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    const { data } = await supabase
      .from("shop_settings")
      .select("closed, note")
      .eq("id", 1)
      .maybeSingle();
    setClosed(!!data?.closed);
    setNote(data?.note ?? "");
    setReady(true);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const toggle = async () => {
    setErr("");
    const next = !closed;
    const { error } = await supabase
      .from("shop_settings")
      .update({ closed: next, note: next ? note.trim() || null : null })
      .eq("id", 1);
    if (error) setErr(error.message);
    else {
      setClosed(next);
      if (!next) setNote("");
    }
  };

  if (!ready) return null;

  return (
    <div
      className={`mb-5 rounded-2xl border p-4 ${
        closed ? "border-red-300 bg-red-50" : "border-green-300 bg-green-50"
      }`}
    >
      <p className="font-semibold">
        {closed ? "🔴 Shop is CLOSED for orders" : "🟢 Shop is open (normal hours)"}
      </p>
      <p className="mt-0.5 text-xs text-ink/60">
        {closed
          ? "Customers cannot order until you reopen."
          : "Use this for a holiday or a day off."}
      </p>
      {!closed && (
        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Message for customers (optional), e.g. Closed for Diwali"
          className="mt-3 w-full rounded-xl border border-amber-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-saffron"
        />
      )}
      {err && <p className="mt-2 text-sm text-red-600">{err}</p>}
      <button
        onClick={toggle}
        className="mt-3 rounded-full bg-maroon px-5 py-2 text-sm font-medium text-white hover:bg-orange-700"
      >
        {closed ? "Reopen shop" : "Close shop now"}
      </button>
    </div>
  );
}