"use client";

import { useEffect, useState } from "react";
import Checkout from "./Checkout";

export type SectionInfo = { id: string; name: string };

export type MenuItem = {
  id: string;
  name: string;
  category: string;
  image_url: string | null;
  price_250: number | null;
  price_500: number | null;
  price_1kg: number | null;
  in_stock: boolean;
  item_sections?: { section_id: string }[] | null;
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

const sectionIds = (item: MenuItem) => (item.item_sections ?? []).map((x) => x.section_id);

export default function Shop({
  items,
  sections,
}: {
  items: MenuItem[];
  sections: SectionInfo[];
}) {
  const [cart, setCart] = useState<Record<string, number>>({});
  const [cartLoaded, setCartLoaded] = useState(false);
  const [picked, setPicked] = useState<Record<string, string>>({});
  const [search, setSearch] = useState("");
  const [active, setActive] = useState("all");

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

  // Only sections that have at least one item are shown to customers
  const visibleSections = sections.filter((s) => items.some((i) => sectionIds(i).includes(s.id)));
  const current =
    active === "all" || visibleSections.some((s) => s.id === active) ? active : "all";
  const countFor = (id: string) => items.filter((i) => sectionIds(i).includes(id)).length;

  const shown = items.filter(
    (i) =>
      (current === "all" || sectionIds(i).includes(current)) &&
      i.name.toLowerCase().includes(search.toLowerCase())
  );

  const filters = [
    { id: "all", name: "All", count: items.length },
    ...visibleSections.map((s) => ({ id: s.id, name: s.name, count: countFor(s.id) })),
  ];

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
    <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
      {/* Menu */}
      <section className="min-w-0 md:col-span-2">
        {/* Search + filter buttons (stay visible while scrolling) */}
        <div className="sticky top-0 z-10 -mx-4 bg-white/95 px-4 pb-3 pt-2 backdrop-blur">
          <div className="relative">
            <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2">🔍</span>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search items..."
              className="w-full rounded-full border border-amber-200 bg-white py-3 pl-11 pr-4 shadow-sm outline-none placeholder:text-ink/40 focus:ring-2 focus:ring-saffron"
            />
          </div>

          {visibleSections.length > 0 && (
            <div className="mt-3 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
              {filters.map((f) => (
                <button
                  key={f.id}
                  onClick={() => setActive(f.id)}
                  className={`shrink-0 whitespace-nowrap rounded-full border px-4 py-1.5 text-sm font-medium ${
                    current === f.id
                      ? "border-maroon bg-maroon text-white"
                      : "border-amber-200 bg-white text-ink/70"
                  }`}
                >
                  {f.name} <span className="opacity-70">({f.count})</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <h2 className="mb-4 mt-2 font-display text-2xl font-bold text-maroon">
          {current === "all" ? "Our Menu" : sections.find((s) => s.id === current)?.name}{" "}
          <span className="font-sans text-base font-normal text-ink/50">({shown.length} items)</span>
        </h2>

        {shown.length === 0 && <p className="text-ink/60">No items found.</p>}

        <div className="grid gap-5 sm:grid-cols-2">
          {shown.map((item) => {
            const available = SIZES.filter((s) => item[s.field]);
            const size = picked[item.id] ?? available[0]?.key ?? "250g";
            const minPrice =
              available.length > 0
                ? Math.min(...available.map((s) => Number(item[s.field])))
                : null;
            return (
              <div
                key={item.id}
                className="fade-up group flex flex-col overflow-hidden rounded-2xl border border-amber-100 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-gradient-to-br from-saffron/30 to-amber-100">
                  {item.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.image_url}
                      alt={item.name}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center">
                      <span className="font-display text-5xl font-bold text-saffron-dark/60">
                        {item.name.charAt(0).toUpperCase()}
                      </span>
                    </div>
                  )}
                  {item.in_stock && minPrice !== null && (
                    <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-maroon shadow">
                      From ₹{minPrice}
                    </span>
                  )}
                  {!item.in_stock && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                      <span className="rounded-full bg-red-600 px-4 py-1 text-sm font-semibold text-white">
                        Out of stock
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex flex-1 flex-col p-4">
                  <p className="text-lg font-semibold">{item.name}</p>

                  {item.in_stock && available.length === 0 && (
                    <span className="mt-2 text-sm text-ink/50">Price coming soon</span>
                  )}

                  {item.in_stock && available.length > 0 && (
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
        className="h-fit min-w-0 scroll-mt-4 rounded-2xl border border-amber-200 bg-white p-5 shadow-md md:sticky md:top-4"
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
              <div className="min-w-0 text-sm">
                <p className="font-medium">{l.item.name}</p>
                <p className="text-xs text-ink/60">
                  {l.size} · ₹{l.price}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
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
            id: l.item.id,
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