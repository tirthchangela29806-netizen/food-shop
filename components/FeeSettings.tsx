"use client";

import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

const box =
  "mt-1 w-full rounded-xl border border-amber-200 bg-white px-3 py-2 text-sm text-ink outline-none focus:ring-2 focus:ring-saffron";

export default function FeeSettings() {
  const [freeMin, setFreeMin] = useState("");
  const [delivery, setDelivery] = useState("");
  const [cod, setCod] = useState("");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    supabase
      .from("shop_settings")
      .select("free_delivery_min, delivery_fee, cod_fee")
      .eq("id", 1)
      .maybeSingle()
      .then(({ data }) => {
        setFreeMin(String(data?.free_delivery_min ?? 449));
        setDelivery(String(data?.delivery_fee ?? 29));
        setCod(String(data?.cod_fee ?? 19));
      });
  }, []);

  const save = async () => {
    setMsg("");
    const values = [freeMin, delivery, cod];
    if (values.some((v) => v.trim() === "" || Number.isNaN(Number(v)) || Number(v) < 0)) {
      setMsg("Please type valid numbers.");
      return;
    }
    const { error } = await supabase
      .from("shop_settings")
      .update({
        free_delivery_min: Number(freeMin),
        delivery_fee: Number(delivery),
        cod_fee: Number(cod),
      })
      .eq("id", 1);
    setMsg(error ? error.message : "Saved ✓ Customers see the new charges within a minute.");
  };

  return (
    <div className="mb-5 rounded-2xl border border-amber-200 bg-white p-4">
      <p className="font-semibold">🚚 Delivery and COD charges</p>
      <div className="mt-3 grid grid-cols-3 gap-2">
        <label className="text-xs text-ink/60">
          Free delivery from (₹)
          <input
            className={box}
            inputMode="numeric"
            value={freeMin}
            onChange={(e) => setFreeMin(e.target.value)}
          />
        </label>
        <label className="text-xs text-ink/60">
          Delivery charge (₹)
          <input
            className={box}
            inputMode="numeric"
            value={delivery}
            onChange={(e) => setDelivery(e.target.value)}
          />
        </label>
        <label className="text-xs text-ink/60">
          COD charge (₹)
          <input
            className={box}
            inputMode="numeric"
            value={cod}
            onChange={(e) => setCod(e.target.value)}
          />
        </label>
      </div>
      {msg && <p className="mt-2 text-sm">{msg}</p>}
      <button
        onClick={save}
        className="mt-3 rounded-full bg-maroon px-5 py-2 text-sm font-medium text-white hover:bg-orange-700"
      >
        Save charges
      </button>
    </div>
  );
}