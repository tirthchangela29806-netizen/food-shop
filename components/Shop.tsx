"use client";

import { useEffect, useRef, useState } from "react";
import Checkout from "./Checkout";
import StoreHeader from "./StoreHeader";
import AnnouncementBar from "./AnnouncementBar";
import CartDrawer from "./CartDrawer";
import FloatingButtons from "./FloatingButtons";
import ShopBanner from "./ShopBanner";
import FeeNote from "./FeeNote";
import { SHOP_NAME, TAGLINE } from "../lib/config";

export type SectionInfo = { id: string; name: string };

export type MenuItem = {
  id: string;
  name: string;
  category: string;
  image_url: string | null;
  description?: string | null;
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

// Short description with a "Read more" button
function Description({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  const long = text.length > 70;
  return (
    <div className="mt-1 text-xs text-ink/70 sm:text-sm">
      <p className={`whitespace-pre-line ${open || !long ? "" : "line-clamp-2"}`}>{text}</p>
      {long && (
        <button onClick={() => setOpen(!open)} className="mt-0.5 font-medium text-maroon">
          {open ? "Show less" : "Read more"}
        </button>
      )}
    </div>
  );
}

export default function Shop({
  items,
  sections,
}: {
  items: MenuItem[];
  sections: SectionInfo[];
}) {
  const [cart, setCart] = useState<Record<string, number>>({});
  const [cartLoaded, setCartLoaded] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [picked, setPicked] = useState<Record<string, string>>({});
  const [search, setSearch] = useState("");
  const [active, setActive] = useState("all");
  const searchRef = useRef<HTMLInputElement>(null);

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
      [i.name, i.description].some((t) =>
        (t ?? "").toLowerCase().includes(search.toLowerCase())
      )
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

  const focusSearch = () => {
    searchRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    searchRef.current?.focus();
  };

  return (
    <div id="top">
      <StoreHeader
        count={cartCount}
        total={total}
        onCart={() => setCartOpen(true)}
        onSearch={focusSearch}
      />
      <AnnouncementBar />

      {/* Banner */}
      <section className="relative overflow-hidden bg-gradient-to-br from-saffron via-orange-500 to-maroon pb-12 pt-8 text-center text-white">
        <div className="pointer-events-none absolute -left-10 top-6 h-40 w-40 rounded-full bg-white/10" />
        <div className="pointer-events-none absolute -right-8 bottom-0 h-48 w-48 rounded-full bg-white/10" />
        <div className="relative mx-auto max-w-6xl px-6">
          <h1 className="sr-only">{SHOP_NAME}</h1>
          <div className="mx-auto flex h-32 w-32 items-center justify-center overflow-hidden rounded-full bg-white shadow-xl ring-4 ring-white/60">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.jpg" alt={SHOP_NAME} className="h-28 w-28 object-contain" />
          </div>
          <p className="mt-4 text-lg text-white/95">{TAGLINE}</p>
          <a
            href="#menu"
            className="mt-4 inline-block rounded-full bg-white px-8 py-2.5 font-semibold text-maroon shadow-lg transition hover:scale-105"
          >
            Order now
          </a>
        </div>
      </section>

      <ShopBanner />
      <FeeNote />

      <main id="menu" className="mx-auto max-w-6xl scroll-mt-16 px-4 pb-10">
        {/* Search + section buttons (stay visible while scrolling) */}
        <div className="sticky top-14 z-30 -mx-4 mt-4 bg-white/95 px-4 pb-3 pt-3 shadow-sm backdrop-blur">
          <div className="relative">
            <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2">🔍</span>
            <input
              ref={searchRef}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search items..."
              className="w-full rounded-full border border-amber-200 bg-white py-2.5 pl-11 pr-4 shadow-sm outline-none placeholder:text-ink/40 focus:ring-2 focus:ring-saffron"
            />
          </div>

          {visibleSections.length > 0 && (
            <div className="mt-3 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] md:flex-wrap md:overflow-visible">
              {filters.map((f) => (
                <button
                  key={f.id}
                  onClick={() => setActive(f.id)}
                  className={`shrink-0 whitespace-nowrap rounded-md px-4 py-2 text-xs font-bold uppercase tracking-wide ${
                    current === f.id
                      ? "bg-maroon text-white"
                      : "bg-saffron text-ink hover:brightness-95"
                  }`}
                >
                  {f.name} ({f.count})
                </button>
              ))}
            </div>
          )}
        </div>

        <h2 className="mb-4 mt-5 font-display text-2xl font-bold text-maroon">
          {current === "all" ? "Our Menu" : sections.find((s) => s.id === current)?.name}{" "}
          <span className="font-sans text-base font-normal text-ink/50">({shown.length} items)</span>
        </h2>

        {shown.length === 0 && <p className="text-ink/60">No items found.</p>}

        <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {shown.map((item) => {
            const available = SIZES.filter((s) => item[s.field]);
            const size = picked[item.id] ?? available[0]?.key ?? "250g";
            const key = `${item.id}|${size}`;
            const qty = cart[key] || 0;
            return (
              <div
                key={item.id}
                className="fade-up flex flex-col overflow-hidden rounded-2xl border border-amber-100 bg-white shadow-sm transition hover:shadow-lg"
              >
                <div className="relative aspect-square w-full overflow-hidden bg-gradient-to-br from-saffron/20 to-amber-50">
                  {item.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.image_url}
                      alt={item.name}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center">
                      <span className="font-display text-5xl font-bold text-saffron-dark/60">
                        {item.name.charAt(0).toUpperCase()}
                      </span>
                    </div>
                  )}
                  {!item.in_stock && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                      <span className="rounded-full bg-red-600 px-4 py-1 text-sm font-semibold text-white">
                        Out of stock
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex flex-1 flex-col p-3 text-center sm:p-4">
                  <p className="text-sm font-semibold sm:text-base">{item.name}</p>

                  {item.in_stock && available.length > 0 && (
                    <p className="mt-1 text-base font-bold text-maroon sm:text-lg">
                      ₹{priceOf(item, size)}
                    </p>
                  )}

                  {item.description && <Description text={item.description} />}

                  {item.in_stock && available.length === 0 && (
                    <span className="mt-2 text-sm text-ink/50">Price coming soon</span>
                  )}

                  {item.in_stock && available.length > 0 && (
                    <div className="mt-auto pt-3">
                      <div className="mb-3 flex flex-wrap justify-center gap-1.5">
                        {available.map((s) => (
                          <button
                            key={s.key}
                            onClick={() => setPicked((p) => ({ ...p, [item.id]: s.key }))}
                            className={`rounded-md border px-2.5 py-1 text-xs font-semibold ${
                              size === s.key
                                ? "border-saffron bg-saffron text-ink"
                                : "border-amber-200 bg-white text-ink/70"
                            }`}
                          >
                            {s.key}
                          </button>
                        ))}
                      </div>

                      {qty > 0 ? (
                        <div className="flex items-center justify-between rounded-full border-2 border-maroon px-1 py-0.5 text-maroon">
                          <button
                            onClick={() => remove(key)}
                            aria-label="Remove one"
                            className="h-8 w-8 rounded-full text-xl font-bold hover:bg-amber-50"
                          >
                            −
                          </button>
                          <span className="text-sm font-bold">{qty} in cart</span>
                          <button
                            onClick={() => add(key)}
                            aria-label="Add one more"
                            className="h-8 w-8 rounded-full text-xl font-bold hover:bg-amber-50"
                          >
                            +
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => add(key)}
                          className="w-full rounded-full bg-maroon py-2 text-sm font-semibold text-white transition hover:bg-orange-700"
                        >
                          Add to cart
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </main>

      {/* Cart (slides in from the right) */}
      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        title={`Your Cart${cartCount > 0 ? ` (${cartCount})` : ""}`}
      >
        {lines.length === 0 && (
          <p className="text-sm text-ink/60">Your cart is empty. Pick a size and tap “Add to cart”.</p>
        )}

        <div className="space-y-2">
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
      </CartDrawer>

      {/* Phone: bottom cart bar */}
      {cartCount > 0 && !cartOpen && (
        <button
          onClick={() => setCartOpen(true)}
          className="fixed inset-x-4 bottom-4 z-30 flex items-center justify-between rounded-full bg-maroon px-6 py-3 text-white shadow-xl md:hidden"
        >
          <span>
            🛒 {cartCount} item{cartCount > 1 ? "s" : ""}
          </span>
          <span className="font-semibold">View cart · ₹{total}</span>
        </button>
      )}

      <FloatingButtons />
    </div>
  );
}