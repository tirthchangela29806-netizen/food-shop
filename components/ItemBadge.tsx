"use client";

import { useState } from "react";
import { supabase } from "../lib/supabase";

const OPTIONS = ["", "Bestseller", "New", "Must try", "Festival special"];

export default function ItemBadge({
  id,
  value,
  onDone,
}: {
  id: string;
  value: string | null;
  onDone: () => void;
}) {
  const [msg, setMsg] = useState("");

  const save = async (v: string) => {
    const { error } = await supabase
      .from("menu_items")
      .update({ badge: v || null })
      .eq("id", id);
    setMsg(error ? error.message : "Badge saved ✓");
    if (!error) onDone();
  };

  return (
    <label className="mb-3 block text-xs text-ink/60">
      🏷️ Badge shown on the shop page
      <select
        value={value ?? ""}
        onChange={(e) => save(e.target.value)}
        className="mt-1 w-full rounded-xl border border-amber-200 bg-white px-3 py-2 text-sm text-ink outline-none focus:ring-2 focus:ring-saffron"
      >
        {OPTIONS.map((o) => (
          <option key={o} value={o}>
            {o || "No badge"}
          </option>
        ))}
      </select>
      {msg && <span className="mt-1 block">{msg}</span>}
    </label>
  );
}