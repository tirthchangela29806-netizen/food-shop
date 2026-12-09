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

// Discount % is taken off the items total. Delivery is checked on the items total
// BEFORE the discount, and delivery / COD charges are not discounted.
export function calcFees(
  subtotal: number,
  method: "upi" | "cod",
  f: Fees,
  discountPct = 0
) {
  const delivery = subtotal >= f.freeMin ? 0 : f.delivery;
  const cod = method === "cod" ? f.cod : 0;
  const discount = Math.round((subtotal * discountPct) / 100);
  return { delivery, cod, discount, total: subtotal - discount + delivery + cod };
}