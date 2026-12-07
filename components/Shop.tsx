"use client";

import { useEffect, useState } from "react";
import Checkout from "./Checkout";

export type MenuItem = {
  id: string;
  name: string;
  category: string;
  image_url: string | null;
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
    const [cartLoaded, setCartLoaded] = useState(false);

  // Remember the cart even if the customer goes to the login page
  useEffect(() => {
    try {
      const saved = localStorage.getItem("cart");
      if (saved) setCart(JSON.parse(saved));
    } catch {}
    setCartLoaded(true);
  }, []);

  useEffect(() => {
    if (!cartLoaded) return;
    try {
      localStorage.setItem("cart", JSON.stringify(cart));
    } catch {}
  }, [cart, cartLoaded]);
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
  const cartCount = lines.reduce((n, l) => n + l.qty, 0);

  return (
    <div className="grid gap-8 md:grid-cols-3">
      {/* Menu */}
      <section className="md:col-span-2">
        <div className="relative mb-5">
          <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2">🔍</span>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search items..."
            className="w-full rounded-full border border-amber-200 bg-white py-3 pl-11 pr-4 shadow-sm outline-none placeholder:text-ink/40 focus:ring-2 focus:ring-saffron"
          />
        </div>

        {categories.length > 2 && (
          <div className="mb-5 flex flex-wrap gap-2">
            {categories.map((c) => (
              <button
                key={c}
                onClick={() => setActive(c)}
                className={`rounded-full border px-4 py-1 text-sm font-medium ${
                  active === c
                    ? "border-maroon bg-maroon text-white"
                    : "border-amber-200 bg-white text-ink/70"
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        )}

        <h2 className="mb-4 font-display text-2xl font-bold text-maroon">
          Our Menu{" "}
          <span className="font-sans text-base font-normal text-ink/50">({shown.length} items)</span>
        </h2>

        {shown.length === 0 && <p className="text-ink/60">No items found.</p>}

        <div className="grid gap-4 sm:grid-cols-2">
          {shown.map((item) => {
            const available = SIZES.filter((s) => item[s.field]);
            const size = picked[item.id] ?? available[0]?.key ?? "250g";
            return (
              <div
                key={item.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-amber-100 bg-white shadow-sm transition hover:shadow-md"
              >
                {item.image_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.image_url} alt={item.name} className="h-36 w-full object-cover" />
                ) : (
                  <div className="flex h-24 items-center justify-center bg-gradient-to-br from-saffron/30 to-amber-100">
                    <span className="font-display text-4xl font-bold text-saffron-dark/70">
                      {item.name.charAt(0).toUpperCase()}
                    </span>
                  </div>
                )}

                <div className="flex flex-1 flex-col p-4">
                  <p className="text-lg font-semibold">{item.name}</p>

                  {!item.in_stock ? (
                    <span className="mt-2 inline-block w-fit rounded-full bg-red-100 px-3 py-1 text-xs font-medium text-red-700">
                      Out of stock
                    </span>
                  ) : available.length === 0 ? (
                    <span className="mt-2 text-sm text-ink/50">Price coming soon</span>
                  ) : (
                    <>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {available.map((s) => (
                          <button
                            key={s.key}
                            onClick={() => setPicked((p) => ({ ...p, [item.id]: s.key }))}
                            className={`rounded-full border px-3 py-1 text-xs font-medium ${
                              size === s.key
                                ? "border-saffron bg-saffron text-ink"
                                : "border-amber-200 bg-amber-50 text-ink/70"
                            }`}
                          >
                            {s.key} · ₹{item[s.field]}
                          </button>
                        ))}
                      </div>
                      <button
                        onClick={() => add(`${item.id}|${size}`)}
                        className="mt-4 w-full rounded-full bg-maroon py-2 font-medium text-white transition hover:bg-orange-700"
                      >
                        Add to cart · ₹{priceOf(item, size)}
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Cart */}
      <aside
        id="cart"
        className="h-fit scroll-mt-4 rounded-2xl border border-amber-200 bg-white p-5 shadow-md md:sticky md:top-4"
      >
        <h2 className="font-display text-2xl font-bold text-maroon">
          Your Cart {cartCount > 0 && <span className="font-sans text-base">({cartCount})</span>}
        </h2>

        {lines.length === 0 && (
          <p className="mt-3 text-sm text-ink/60">
            Your cart is empty. Pick a size and tap “Add to cart”.
          </p>
        )}

        <div className="mt-3 space-y-2">
          {lines.map((l) => (
            <div
              key={l.key}
              className="flex items-center justify-between gap-2 rounded-xl bg-amber-50 p-3"
            >
              <div className="text-sm">
                <p className="font-medium">{l.item.name}</p>
                <p className="text-xs text-ink/60">
                  {l.size} · ₹{l.price}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => remove(l.key)}
                  className="h-7 w-7 rounded-full border border-maroon/30 bg-white text-maroon"
                >
                  −
                </button>
                <span className="w-5 text-center text-sm font-semibold">{l.qty}</span>
                <button
                  onClick={() => add(l.key)}
                  className="h-7 w-7 rounded-full border border-maroon/30 bg-white text-maroon"
                >
                  +
                </button>
              </div>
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

      {/* Phone: floating cart bar */}
      {cartCount > 0 && (
        <a
          href="#cart"
          className="fixed inset-x-4 bottom-4 z-20 flex items-center justify-between rounded-full bg-maroon px-6 py-3 text-white shadow-xl md:hidden"
        >
          <span>
            🛒 {cartCount} item{cartCount > 1 ? "s" : ""}
          </span>
          <span className="font-semibold">View cart · ₹{total}</span>
        </a>
      )}
    </div>
  );
}