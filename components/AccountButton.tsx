"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "../lib/supabase";

export default function AccountButton() {
  const [label, setLabel] = useState<string | null>(null); // null = not logged in

  useEffect(() => {
    const update = async (hasSession: boolean) => {
      if (!hasSession) {
        setLabel(null);
        return;
      }
      const { data } = await supabase.auth.getSession();
      const user = data.session?.user;
      if (!user) {
        setLabel(null);
        return;
      }
      const { data: p } = await supabase
        .from("profiles")
        .select("name")
        .eq("id", user.id)
        .maybeSingle();
      setLabel((p?.name || "Account").split(" ")[0]);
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
      aria-label="Account"
      className="flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-sm font-medium hover:bg-white/15"
    >
      <span className="text-lg">👤</span>
      <span className="hidden sm:inline">{label ?? "Login"}</span>
    </Link>
  );
}