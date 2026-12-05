"use client";

import { useState } from "react";
import Checkout from "./Checkout";

export type MenuItem = {
  id: string;
  name: string;
  category: string;
  price_250: number | null;
  price_500: number | null;
  price_1kg: number | null;
  in_stock: boolean;
};

const SIZES = [
  { key: "250g", field: "price_250" },
  { key: "500g", field: "price_500" },
  { key: "1kg", field: "price_1kg" },
] as const;

const priceOf = (item: MenuItem, size: string) => {
  const s = SIZES.find((x) => x.key === size);
  return s ? Number(item[s.field] ?? 0) : 0;
};

export default function Shop({ items }: { items: MenuItem[] }) {
  const [cart, setCart] = useState<Record<string, number>>({});
  const [picked, setPicked] = useState<Record<string, string>>({});
  const [search, setSearch] = useState("");
  const [active, setActive] = useState("All");

  const categories = ["All", ...Array.from(new Set(items.map((i) => i.category)))];
  const shown = items.filter(
    (i) =>
      (active === "All" || i.category === active) &&
      i.name.toLowerCase().includes(search.toLowerCase())
  );

  const add = (key: string) => setCart((c) => ({ ...c, [key]: (c[key] || 0) + 1 }));
  const remove = (key: string) =>
    setCart((c) => {
      const next = { ...c };
      if (next[key] > 1) next[key] -= 1;
      else delete next[key];
      return next;
    });

  const lines = Object.entries(cart).flatMap(([key, qty]) => {
    const [id, size] = key.split("|");
    const item = items.find((i) => i.id === id);
    if (!item) return [];
    return [{ key, item, size, qty, price: priceOf(item, size) }];
  });
  const total = lines.reduce((sum, l) => sum + l.price * l.qty, 0);

  return (
    <div className="grid gap-8 md:grid-cols-3">
      {/* Menu */}
      <section className="md:col-span-2">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search items..."
          className="mb-4 w-full rounded border border-gray-600 bg-transparent px-4 py-2"
        />

        {categories.length > 2 && (
          <div className="flex flex-wrap gap-2 mb-6">
            {categories.map((c) => (
              <button
                key={c}
                onClick={() => setActive(c)}
                className={`rounded-full px-4 py-1 border ${
                  active === c ? "bg-orange-500 border-orange-500 text-white" : "border-gray-500"
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        )}

        <div className="space-y-3">
          {shown.length === 0 && <p className="text-gray-400">No items found.</p>}
          {shown.map((item) => {
            const size = picked[item.id] ?? "250g";
            return (
              <div key={item.id} className="rounded-lg border border-gray-700 p-4">
                <div className="flex items-center justify-between">
                  <p className="font-semibold">{item.name}</p>
                  {!item.in_stock && <span className="text-sm text-red-400">Out of stock</span>}
                </div>

                {item.in_stock && (
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {SIZES.filter((s) => item[s.field]).map((s) => (
                      <button
                        key={s.key}
                        onClick={() => setPicked((p) => ({ ...p, [item.id]: s.key }))}
                        className={`rounded border px-3 py-1 text-sm ${
                          size === s.key
                            ? "border-orange-500 bg-orange-500 text-white"
                            : "border-gray-500"
                        }`}
                      >
                        {s.key} · ₹{item[s.field]}
                      </button>
                    ))}
                    <button
                      onClick={() => add(`${item.id}|${size}`)}
                      className="ml-auto rounded bg-green-600 px-4 py-1 text-white"
                    >
                      Add
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Cart */}
      <aside className="rounded-lg border border-gray-700 p-4 h-fit">
        <h2 className="text-xl font-bold mb-4">Your Cart</h2>
        {lines.length === 0 && <p className="text-gray-400">Cart is empty.</p>}
        <div className="space-y-3">
          {lines.map((l) => (
            <div key={l.key} className="flex items-center justify-between gap-2">
              <span>
                {l.item.name} <span className="text-gray-400">({l.size})</span>
              </span>
              <span className="flex items-center gap-2">
                <button onClick={() => remove(l.key)} className="rounded border px-2">-</button>
                {l.qty}
                <button onClick={() => add(l.key)} className="rounded border px-2">+</button>
              </span>
            </div>
          ))}
        </div>
                <Checkout
          lines={lines.map((l) => ({
            name: l.item.name,
            size: l.size,
            qty: l.qty,
            price: l.price,
          }))}
          total={total}
          onDone={() => setCart({})}
        />
      </aside>
    </div>
  );
}