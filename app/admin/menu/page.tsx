"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "../../../lib/supabase";
import PhotoUpload from "../../../components/PhotoUpload";
import {
  useSections,
  SectionsManager,
  ItemSectionChips,
  BulkTag,
  SectionPicker,
} from "../../../components/SectionsAdmin";

type Item = {
  id: string;
  name: string;
  category: string | null;
  price_250: number | null;
  price_500: number | null;
  price_1kg: number | null;
  in_stock: boolean;
  image_url: string | null;
};

const field =
  "w-full rounded-xl border border-amber-200 bg-white px-3 py-2 outline-none placeholder:text-ink/40 focus:ring-2 focus:ring-saffron";

export default function MenuManager() {
  const [loggedIn, setLoggedIn] = useState<boolean | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [msg, setMsg] = useState("");
  const [search, setSearch] = useState("");
  const [nw, setNw] = useState({ name: "", p250: "", p500: "", p1kg: "" });
  const [newSecs, setNewSecs] = useState<string[]>([]);
  const [bulk, setBulk] = useState("");
  const [bulkSecs, setBulkSecs] = useState<string[]>([]);
  const sec = useSections(loggedIn === true);

  const load = useCallback(async () => {
    const { data } = await supabase.from("menu_items").select("*").order("name");
    setItems((data as Item[]) ?? []);
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      if (!data.session) {
        setLoggedIn(false);
        return;
      }
      const { data: owner } = await supabase.rpc("is_owner");
      setLoggedIn(!!owner);
    });
  }, []);

  useEffect(() => {
    if (loggedIn) load();
  }, [loggedIn, load]);

  const save = async (id: string, fieldName: string, value: string | boolean) => {
    let v: string | number | boolean | null;
    if (fieldName === "name") v = String(value).trim();
    else if (typeof value === "boolean") v = value;
    else v = value.trim() === "" ? null : Number(value);

    if (typeof v === "number" && Number.isNaN(v)) {
      setMsg("Please type a number.");
      return;
    }
    if (fieldName === "name" && v === "") {
      setMsg("Name cannot be empty.");
      return;
    }
    const { error } = await supabase.from("menu_items").update({ [fieldName]: v }).eq("id", id);
    setMsg(error ? error.message : "Saved ✓");
    load();
  };

  const addItem = async () => {
    if (!nw.name.trim()) {
      setMsg("Please type the item name.");
      return;
    }
    const num = (s: string) => (s.trim() === "" ? null : Number(s));
    const { data, error } = await supabase
      .from("menu_items")
      .insert({
        name: nw.name.trim(),
        category: "Main",
        price_250: num(nw.p250),
        price_500: num(nw.p500),
        price_1kg: num(nw.p1kg),
      })
      .select("id")
      .single();
    if (error || !data) {
      setMsg(error?.message ?? "Could not add the item.");
      return;
    }
    if (newSecs.length > 0) {
      const { error: e2 } = await supabase
        .from("item_sections")
        .insert(newSecs.map((section_id) => ({ item_id: data.id, section_id })));
      if (e2) {
        setMsg("Item added, but the sections were not saved: " + e2.message);
        load();
        sec.reload();
        return;
      }
    }
    setNw({ name: "", p250: "", p500: "", p1kg: "" });
    setNewSecs([]);
    setMsg("Item added ✓");
    load();
    sec.reload();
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
    const { data, error } = await supabase.from("menu_items").insert(rows).select("id");
    if (error) {
      setMsg(error.message);
      return;
    }
    if (bulkSecs.length > 0 && data) {
      const links = data.flatMap((r: { id: string }) =>
        bulkSecs.map((section_id) => ({ item_id: r.id, section_id }))
      );
      const { error: e2 } = await supabase.from("item_sections").insert(links);
      if (e2) {
        setMsg(`${rows.length} items added, but the sections were not saved: ` + e2.message);
        setBulk("");
        load();
        sec.reload();
        return;
      }
    }
    setBulk("");
    setBulkSecs([]);
    setMsg(`${rows.length} items added ✓`);
    load();
    sec.reload();
  };

  const remove = async (item: Item) => {
    if (!confirm(`Delete "${item.name}"?`)) return;
    const { error } = await supabase.from("menu_items").delete().eq("id", item.id);
    setMsg(error ? error.message : "Deleted ✓");
    load();
    sec.reload();
  };

  if (loggedIn === null) return <p className="p-8 text-center text-ink/60">Loading...</p>;
  if (!loggedIn)
    return (
      <p className="p-8 text-center">
        Please{" "}
        <Link href="/admin" className="text-saffron-dark underline">
          log in as the owner
        </Link>{" "}
        first.
      </p>
    );

  const shown = items.filter((i) => i.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <main className="mx-auto max-w-3xl px-4 py-6">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="font-display text-2xl font-bold text-maroon">
          Manage Menu ({items.length} items)
        </h1>
        <Link
          href="/admin"
          className="rounded-full border border-amber-300 px-4 py-2 text-sm text-ink/70"
        >
          ← Orders
        </Link>
      </div>

      {msg && (
        <p className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm">
          {msg}
        </p>
      )}

      <SectionsManager sec={sec} />

      {/* Add new item */}
      <div className="mb-6 rounded-2xl border border-saffron bg-white p-5 shadow-sm">
        <h2 className="mb-3 font-bold">Add new item</h2>
        <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
          <input
            className={field}
            placeholder="Item name"
            value={nw.name}
            onChange={(e) => setNw({ ...nw, name: e.target.value })}
          />
          <input
            className={field}
            placeholder="250g price"
            inputMode="numeric"
            value={nw.p250}
            onChange={(e) => setNw({ ...nw, p250: e.target.value })}
          />
          <input
            className={field}
            placeholder="500g price"
            inputMode="numeric"
            value={nw.p500}
            onChange={(e) => setNw({ ...nw, p500: e.target.value })}
          />
          <input
            className={field}
            placeholder="1kg price"
            inputMode="numeric"
            value={nw.p1kg}
            onChange={(e) => setNw({ ...nw, p1kg: e.target.value })}
          />
        </div>
        <SectionPicker sec={sec} value={newSecs} onChange={setNewSecs} />
        <button
          onClick={addItem}
          className="mt-4 rounded-full bg-maroon px-5 py-2 font-medium text-white hover:bg-orange-700"
        >
          Add item
        </button>
      </div>

      {/* Add many items at once */}
      <div className="mb-6 rounded-2xl border border-amber-200 bg-white p-5 shadow-sm">
        <h2 className="mb-1 font-bold">Add many items at once</h2>
        <p className="mb-2 text-xs text-ink/60">
          One item per line: name - 250g price - 500g price - 1kg price (write none if a size is not
          sold)
        </p>
        <textarea
          value={bulk}
          onChange={(e) => setBulk(e.target.value)}
          rows={6}
          placeholder={"Papdi - 110 - 210 - 400\nChavanu - 80 - 150 - 280"}
          className={field}
        />
        <SectionPicker sec={sec} value={bulkSecs} onChange={setBulkSecs} />
        <button
          onClick={addBulk}
          className="mt-4 rounded-full bg-maroon px-5 py-2 font-medium text-white hover:bg-orange-700"
        >
          Add all items
        </button>
      </div>

      <input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search items..."
        className={`${field} mb-4 rounded-full py-3`}
      />

      <BulkTag sec={sec} ids={shown.map((i) => i.id)} />

      {/* Existing items */}
      <div className="space-y-3">
        {shown.map((i) => (
          <div key={i.id} className="rounded-2xl border border-amber-100 bg-white p-5 shadow-sm">
            <input
              key={`n-${i.id}-${i.name}`}
              className={`${field} mb-3 font-semibold`}
              defaultValue={i.name}
              onBlur={(e) => e.target.value !== i.name && save(i.id, "name", e.target.value)}
            />
            <PhotoUpload id={i.id} url={i.image_url} onDone={load} />
            <ItemSectionChips sec={sec} itemId={i.id} />
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  ["price_250", "250g ₹", i.price_250],
                  ["price_500", "500g ₹", i.price_500],
                  ["price_1kg", "1kg ₹", i.price_1kg],
                ] as const
              ).map(([f, label, val]) => (
                <label key={f} className="text-xs text-ink/60">
                  {label}
                  <input
                    key={`${f}-${i.id}-${val}`}
                    className={`${field} mt-1 text-ink`}
                    inputMode="numeric"
                    defaultValue={val ?? ""}
                    onBlur={(e) =>
                      e.target.value !== String(val ?? "") && save(i.id, f, e.target.value)
                    }
                  />
                </label>
              ))}
            </div>
            <div className="mt-3 flex items-center justify-between">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-orange-600"
                  checked={i.in_stock}
                  onChange={(e) => save(i.id, "in_stock", e.target.checked)}
                />
                In stock
              </label>
              <button onClick={() => remove(i)} className="text-sm text-red-600">
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}