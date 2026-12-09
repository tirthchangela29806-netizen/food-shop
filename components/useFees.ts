"use client";

import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

export type Fees = { freeMin: number; delivery: number; cod: number };

export const DEFAULT_FEES: Fees = { freeMin: 449, delivery: 29, cod: 19 };

export function useFees() {
  const [fees, setFees] = useState<Fees>(DEFAULT_FEES);

  useEffect(() => {
    const load = async () => {
      const { data } = await supabase
        .from("shop_settings")
        .select("free_delivery_min, delivery_fee, cod_fee")
        .eq("id", 1)
        .maybeSingle();
      if (data) {
        setFees({
          freeMin: Number(data.free_delivery_min ?? DEFAULT_FEES.freeMin),
          delivery: Number(data.delivery_fee ?? DEFAULT_FEES.delivery),
          cod: Number(data.cod_fee ?? DEFAULT_FEES.cod),
        });
      }
    };
    load();
    const timer = setInterval(load, 60000);
    return () => clearInterval(timer);
  }, []);

  return fees;
}

export function calcFees(subtotal: number, method: "upi" | "cod", f: Fees) {
  const delivery = subtotal >= f.freeMin ? 0 : f.delivery;
  const cod = method === "cod" ? f.cod : 0;
  return { delivery, cod, total: subtotal + delivery + cod };
}