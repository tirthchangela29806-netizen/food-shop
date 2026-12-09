"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "../lib/supabase";

export default function AccountButton() {
  const [label, setLabel] = useState("Login / Sign up");

  useEffect(() => {
    const update = async (hasSession: boolean) => {
      if (!hasSession) {
        setLabel("Login / Sign up");
        return;
      }
      const { data } = await supabase.auth.getSession();
      const user = data.session?.user;
      if (!user) {
        setLabel("Login / Sign up");
        return;
      }
      const { data: p } = await supabase
        .from("profiles")
        .select("name")
        .eq("id", user.id)
        .maybeSingle();
      setLabel(`👤 ${(p?.name || "My account").split(" ")[0]}`);
    };
    supabase.auth.getSession().then(({ data }) => update(!!data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setTimeout(() => update(!!session), 0);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  return (
    <Link
      href="/account"
      className="absolute right-4 top-4 z-20 rounded-full bg-white/95 px-4 py-2 text-sm font-semibold text-maroon shadow"
    >
      {label}
    </Link>
  );
}