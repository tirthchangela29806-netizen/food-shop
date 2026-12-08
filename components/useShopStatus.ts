"use client";

import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { shopStatus } from "../lib/hours";

export function useShopStatus() {
  const [status, setStatus] = useState<{ open: boolean; message: string } | null>(null);

  useEffect(() => {
    const update = async () => {
      const { data } = await supabase
        .from("shop_settings")
        .select("closed, note")
        .eq("id", 1)
        .maybeSingle();
      if (data?.closed) {
        setStatus({
          open: false,
          message: data.note || "We are closed today. Please check back soon.",
        });
      } else {
        setStatus(shopStatus());
      }
    };
    update();
    const timer = setInterval(update, 30000);
    return () => clearInterval(timer);
  }, []);

  return status;
}