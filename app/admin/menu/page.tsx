"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "../../../lib/supabase";

type Item = {
  id: string;
  name: string;
  category: string;
  price_250: number | null;
  price_500: number | null;
  price_1kg: number | null;
  in_stock: boolean;
};

export default function MenuManager() {
  const [loggedIn, setLoggedIn] = useState<boolean | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [msg, setMsg] = useState("");
  const [search, setSearch] = useState("");
  const [nw, setNw] = useState({ name: "", p250: "", p500: "", p1kg: "" });
  const [bulk, setBulk] = useState("");

  const load = useCallback(async () => {
    const { data } = await supabase.from("menu_items").select("*").order("name");
    setItems((data as Item[]) ?? []);
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setLoggedIn(!!data.session));
  }, []);

  useEffect(() => {
    if (loggedIn) load();
  }, [loggedIn, load]);

  const save = async (id: string, field: string, value: string | boolean) => {
    let v: string | number | boolean | null;
    if (field === "name") v = String(value).trim();
    else if (typeof value === "boolean") v = value;
    else v = value.trim() === "" ? null : Number(value);

    if (typeof v === "number" && Number.isNaN(v)) {
      setMsg("Please type a number.");
      return;
    }
    if (field === "name" && v === "") {
      setMsg("Name cannot be empty.");
      return;
    }
    const { error } = await supabase.from("menu_items").update({ [field]: v }).eq("id", id);
    setMsg(error ? error.message : "Saved ✓");
    load();
  };

  const addItem = async () => {
    if (!nw.name.trim()) {
      setMsg("Please type the item name.");
      return;
    }
    const num = (s: string) => (s.trim() === "" ? null : Number(s));
    const { error } = await supabase.from("menu_items").insert({
      name: nw.name.trim(),
      category: "Main",
      price_250: num(nw.p250),
      price_500: num(nw.p500),
      price_1kg: num(nw.p1kg),
    });
    if (error) {
      setMsg(error.message);
      return;
    }
    setNw({ name: "", p250: "", p500: "", p1kg: "" });
    setMsg("Item added ✓");
    load();
  };

    const addBulk = async () => {
    const rows: {
      name: string;
      category: string;
      price_250: number | null;
      price_500: number | null;
      price_1kg: number | null;
    }[] = [];
    const bad: string[] = [];

    for (const raw of bulk.split("\n")) {
      const line = raw.trim();
      if (!line) continue;
      const parts = line.split(/\s*[-–—,|\t]\s*/);
      if (parts.length < 4) {
        bad.push(line);
        continue;
      }
      const prices = parts.slice(-3).map((p) => {
        const t = p.trim().toLowerCase();
        if (t === "" || t === "none") return null;
        return Number(t);
      });
      const itemName = parts.slice(0, -3).join("-").trim();
      if (!itemName || prices.some((p) => Number.isNaN(p))) {
        bad.push(line);
        continue;
      }
      rows.push({
        name: itemName,
        category: "Main",
        price_250: prices[0],
        price_500: prices[1],
        price_1kg: prices[2],
      });
    }

    if (bad.length > 0) {
      setMsg("Please fix these lines and try again: " + bad.join(" | "));
      return;
    }
    if (rows.length === 0) {
      setMsg("Nothing to add. Please paste your list first.");
      return;
    }
    const { error } = await supabase.from("menu_items").insert(rows);
    if (error) {
      setMsg(error.message);
      return;
    }
    setBulk("");
    setMsg(`${rows.length} items added ✓`);
    load();
  };

  const remove = async (item: Item) => {
    if (!confirm(`Delete "${item.name}"?`)) return;
    const { error } = await supabase.from("menu_items").delete().eq("id", item.id);
    setMsg(error ? error.message : "Deleted ✓");
    load();
  };

  if (loggedIn === null) return <p className="p-8">Loading...</p>;
  if (!loggedIn)
    return (
      <p className="p-8">
        Please <Link href="/admin" className="text-blue-400 underline">log in</Link> first.
      </p>
    );

  const box = "w-full rounded border border-gray-600 bg-transparent px-2 py-1";
  const shown = items.filter((i) => i.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <main className="mx-auto max-w-3xl p-6">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Manage Menu ({items.length} items)</h1>
        <Link href="/admin" className="rounded border border-gray-500 px-3 py-1 text-sm">
          ← Orders
        </Link>
      </div>

      {msg && <p className="mb-3 text-sm text-green-400">{msg}</p>}

      {/* Add new item */}
      <div className="mb-6 rounded-lg border border-orange-500 p-4">
        <h2 className="mb-3 font-bold">Add new item</h2>
        <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
          <input className={box} placeholder="Item name" value={nw.name}
            onChange={(e) => setNw({ ...nw, name: e.target.value })} />
          <input className={box} placeholder="250g price" inputMode="numeric" value={nw.p250}
            onChange={(e) => setNw({ ...nw, p250: e.target.value })} />
          <input className={box} placeholder="500g price" inputMode="numeric" value={nw.p500}
            onChange={(e) => setNw({ ...nw, p500: e.target.value })} />
          <input className={box} placeholder="1kg price" inputMode="numeric" value={nw.p1kg}
            onChange={(e) => setNw({ ...nw, p1kg: e.target.value })} />
        </div>
        <button onClick={addItem} className="mt-3 rounded bg-orange-500 px-4 py-2 text-white">
          Add item
        </button>
      </div>

          {/* Add many items at once */}
      <div className="mb-6 rounded-lg border border-gray-600 p-4">
        <h2 className="mb-1 font-bold">Add many items at once</h2>
        <p className="mb-2 text-xs text-gray-400">
          One item per line: name - 250g price - 500g price - 1kg price (write none if a size is not sold)
        </p>
        <textarea
          value={bulk}
          onChange={(e) => setBulk(e.target.value)}
          rows={6}
          placeholder={"Papdi - 110 - 210 - 400\nChavanu - 80 - 150 - 280"}
          className={box}
        />
        <button onClick={addBulk} className="mt-3 rounded bg-orange-500 px-4 py-2 text-white">
          Add all items
        </button>
      </div>

      <input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search items..."
        className={`${box} mb-4 py-2`}
      />

      {/* Existing items */}
      <div className="space-y-3">
        {shown.map((i) => (
          <div key={i.id} className="rounded-lg border border-gray-700 p-4">
            <input
              key={`n-${i.id}-${i.name}`}
              className={`${box} mb-3 font-semibold`}
              defaultValue={i.name}
              onBlur={(e) => e.target.value !== i.name && save(i.id, "name", e.target.value)}
            />
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  ["price_250", "250g ₹", i.price_250],
                  ["price_500", "500g ₹", i.price_500],
                  ["price_1kg", "1kg ₹", i.price_1kg],
                ] as const
              ).map(([field, label, val]) => (
                <label key={field} className="text-xs text-gray-400">
                  {label}
                  <input
                    key={`${field}-${i.id}-${val}`}
                    className={`${box} mt-1 text-white`}
                    inputMode="numeric"
                    defaultValue={val ?? ""}
                    onBlur={(e) =>
                      e.target.value !== String(val ?? "") && save(i.id, field, e.target.value)
                    }
                  />
                </label>
              ))}
            </div>
            <div className="mt-3 flex items-center justify-between">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={i.in_stock}
                  onChange={(e) => save(i.id, "in_stock", e.target.checked)}
                />
                In stock
              </label>
              <button onClick={() => remove(i)} className="text-sm text-red-400">
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}