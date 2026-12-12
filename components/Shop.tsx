"use client";

import { useEffect, useRef, useState } from "react";
import Checkout from "./Checkout";
import StoreHeader from "./StoreHeader";
import Ticker from "./Ticker";
import CartDrawer from "./CartDrawer";
import FloatingButtons from "./FloatingButtons";
import ShopBanner from "./ShopBanner";
import FeeNote from "./FeeNote";
import { useFees } from "./useFees";
import { SHOP_NAME, TAGLINE, HERO_KICKER, STORY_TEXT } from "../lib/config";

export type SectionInfo = { id: string; name: string };

export type MenuItem = {
  id: string;
  name: string;
  category: string;
  image_url: string | null;
  description?: string | null;
  badge?: string | null;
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

const BADGE_STYLE: Record<string, string> = {
  Bestseller: "bg-gradient-to-r from-amber-400 to-orange-500 text-white",
  New: "bg-leaf text-white",
  "Must try": "bg-ink text-turmeric",
  "Festival special": "bg-gradient-to-r from-saffron to-maroon text-white",
};

// Short description with a "Read more" button
function Description({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  const long = text.length > 70;
  return (
    <div className="mt-1 text-xs text-ink/70 sm:text-sm">
      <p className={`whitespace-pre-line ${open || !long ? "" : "line-clamp-2"}`}>{text}</p>
      {long && (
        <button onClick={() => setOpen(!open)} className="mt-0.5 font-semibold text-maroon">
          {open ? "Show less" : "Read more"}
        </button>
      )}
    </div>
  );
}

// The little truck that drives toward free delivery
function DeliveryProgress({ subtotal }: { subtotal: number }) {
  const f = useFees();
  if (f.freeMin <= 0) return null;
  const pct = Math.min(100, Math.round((subtotal / f.freeMin) * 100));
  const remaining = Math.max(0, f.freeMin - subtotal);
  return (
    <div className="mb-4 rounded-2xl border border-amber-200 bg-white p-3">
      <p className="text-sm font-semibold">
        {remaining > 0 ? (
          <>
            🚚 Add <span className="text-maroon">₹{remaining}</span> more for FREE delivery
          </>
        ) : (
          <span className="text-leaf">🎉 You unlocked FREE delivery!</span>
        )}
      </p>
      <div className="relative mt-4 h-2.5 rounded-full bg-sand">
        <div
          className="h-full rounded-full bg-gradient-to-r from-saffron to-maroon transition-all duration-500"
          style={{ width: `${pct}%` }}
        />
        <span
          className="absolute -top-3.5 text-xl transition-all duration-500"
          style={{ left: `calc(${pct}% - 14px)` }}
        >
          🚚
        </span>
      </div>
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
  const fees = useFees();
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

  // "Add more" suggestions: items not in the cart (Bestsellers first)
  const inCart = new Set(lines.map((l) => l.item.id));
  const suggestions = items
    .filter((i) => i.in_stock && !inCart.has(i.id) && SIZES.some((s) => i[s.field]))
    .sort((a, b) => Number(b.badge === "Bestseller") - Number(a.badge === "Bestseller"))
    .slice(0, 6);

  const focusSearch = () => {
    searchRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    searchRef.current?.focus();
  };

  const perks = [
    "⭐ Since 1999",
    `🚚 Free delivery ₹${fees.freeMin}+`,
    "💳 UPI or cash on delivery",
  ];

  return (
    <div id="top">
      <StoreHeader
        count={cartCount}
        total={total}
        onCart={() => setCartOpen(true)}
        onSearch={focusSearch}
      />

      {/* Banner */}
      <section className="relative overflow-hidden bg-gradient-to-br from-saffron via-orange-500 to-maroon pb-14 pt-28 text-center text-white">
        <div className="bandhani pointer-events-none absolute inset-0" />
        <div className="pointer-events-none absolute left-1/2 top-24 h-80 w-80 -translate-x-1/2 rounded-full bg-turmeric/40 blur-3xl" />
        <div className="relative mx-auto max-w-3xl px-6">
          <h1 className="sr-only">{SHOP_NAME}</h1>
          <div className="float mx-auto flex h-44 w-36 items-center justify-center overflow-hidden rounded-b-2xl rounded-t-full border-4 border-turmeric bg-white shadow-2xl sm:h-52 sm:w-44">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.jpg" alt={SHOP_NAME} className="h-32 w-32 object-contain sm:h-40 sm:w-40" />
          </div>
          <p className="mt-6 text-xs font-semibold uppercase tracking-[0.35em] text-turmeric">
            {HERO_KICKER}
          </p>
          <p className="mt-2 font-display text-4xl leading-tight sm:text-6xl">{TAGLINE}</p>
          <a
            href="#menu"
            className="glow mt-7 inline-block rounded-full bg-white px-10 py-3.5 text-lg font-bold text-maroon shadow-xl transition hover:scale-105"
          >
            Order now →
          </a>
          <div className="mt-6 flex flex-wrap justify-center gap-2 text-xs sm:text-sm">
            {perks.map((p) => (
              <span key={p} className="rounded-full bg-white/20 px-4 py-1.5 backdrop-blur">
                {p}
              </span>
            ))}
          </div>
        </div>
      </section>

      <Ticker names={items.map((i) => i.name)} />
      <div className="toran" aria-hidden="true" />

      <ShopBanner />
      <FeeNote />

      <main id="menu" className="mx-auto max-w-6xl scroll-mt-24 px-4 pb-10">
        <div className="mt-8 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.35em] text-maroon">
            ✦ Order online ✦
          </p>
          <h2 className="font-display text-4xl text-ink sm:text-5xl">
            {current === "all" ? "Our Menu" : sections.find((s) => s.id === current)?.name}
          </h2>
          <p className="mt-1 text-sm text-ink/60">{shown.length} items</p>
        </div>

        {/* Search + section buttons (stay visible while scrolling) */}
        <div className="sticky top-[80px] z-30 -mx-4 mt-4 bg-cream/95 px-4 pb-3 pt-3 backdrop-blur">
          <div className="relative mx-auto max-w-xl">
            <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2">🔍</span>
            <input
              ref={searchRef}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search items..."
              className="w-full rounded-full border-2 border-saffron/40 bg-white py-2.5 pl-11 pr-4 shadow-sm outline-none placeholder:text-ink/40 focus:border-saffron focus:ring-2 focus:ring-saffron/40"
            />
          </div>

          {visibleSections.length > 0 && (
            <div className="mt-3 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] md:flex-wrap md:justify-center md:overflow-visible">
              {filters.map((f) => (
                <button
                  key={f.id}
                  onClick={() => setActive(f.id)}
                  className={`shrink-0 whitespace-nowrap rounded-full border-2 px-5 py-2 text-sm font-bold transition ${
                    current === f.id
                      ? "border-transparent bg-gradient-to-r from-saffron to-maroon text-white shadow-md"
                      : "border-saffron/50 bg-white text-maroon hover:bg-sand"
                  }`}
                >
                  {f.name} ({f.count})
                </button>
              ))}
            </div>
          )}
        </div>

        {shown.length === 0 && <p className="mt-6 text-center text-ink/60">No items found.</p>}

        <div className="mt-5 grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 lg:grid-cols-4">
          {shown.map((item) => {
            const available = SIZES.filter((s) => item[s.field]);
            const size = picked[item.id] ?? available[0]?.key ?? "250g";
            const key = `${item.id}|${size}`;
            const qty = cart[key] || 0;
            return (
              <div
                key={item.id}
                className="fade-up group flex flex-col overflow-hidden rounded-3xl border border-amber-100 bg-white shadow-md shadow-orange-900/5 transition hover:-translate-y-1 hover:shadow-xl hover:shadow-orange-900/10"
              >
                <div className="relative px-3 pt-3">
                  <div className="bandhani-dark relative aspect-square w-full overflow-hidden rounded-b-2xl rounded-t-full bg-gradient-to-b from-sand to-amber-100">
                    {item.image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.image_url}
                        alt={item.name}
                        loading="lazy"
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <span className="font-display text-6xl text-saffron-dark/60">
                          {item.name.charAt(0).toUpperCase()}
                        </span>
                      </div>
                    )}
                    {!item.in_stock && (
                      <div className="absolute inset-0 flex items-center justify-center bg-ink/55">
                        <span className="rounded-full bg-red-600 px-4 py-1 text-sm font-semibold text-white">
                          Out of stock
                        </span>
                      </div>
                    )}
                  </div>

                  {item.badge && (
                    <span
                      className={`absolute left-1/2 top-1 -translate-x-1/2 whitespace-nowrap rounded-full px-3 py-0.5 text-[11px] font-bold shadow ${
                        BADGE_STYLE[item.badge] ?? "bg-ink text-turmeric"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}

                  {item.in_stock && available.length > 0 && (
                    <span className="absolute -bottom-4 right-5 rounded-full border-2 border-white bg-gradient-to-br from-saffron to-maroon px-3 py-1.5 font-display text-base text-white shadow-lg">
                      ₹{priceOf(item, size)}
                    </span>
                  )}
                </div>

                <div className="flex flex-1 flex-col p-3 pt-6 text-center sm:p-4 sm:pt-6">
                  <p className="font-display text-lg leading-snug sm:text-xl">{item.name}</p>

                  {item.description && <Description text={item.description} />}

                  {item.in_stock && available.length === 0 && (
                    <span className="mt-2 text-sm text-ink/50">Price coming soon</span>
                  )}

                  {item.in_stock && available.length > 0 && (
                    <div className="mt-auto pt-3">
                      <div className="mb-3 inline-flex rounded-full bg-sand p-1">
                        {available.map((s) => (
                          <button
                            key={s.key}
                            onClick={() => setPicked((p) => ({ ...p, [item.id]: s.key }))}
                            className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                              size === s.key
                                ? "bg-white text-maroon shadow"
                                : "text-ink/60 hover:text-ink"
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
                            className="h-8 w-8 rounded-full text-xl font-bold hover:bg-sand"
                          >
                            −
                          </button>
                          <span className="text-sm font-bold">{qty} in cart</span>
                          <button
                            onClick={() => add(key)}
                            aria-label="Add one more"
                            className="h-8 w-8 rounded-full text-xl font-bold hover:bg-sand"
                          >
                            +
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => add(key)}
                          className="w-full rounded-full bg-gradient-to-r from-saffron to-maroon py-2.5 text-sm font-bold text-white shadow-md shadow-orange-500/30 transition hover:brightness-110"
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

        {/* Our story */}
        <section id="story" className="mt-14 scroll-mt-24">
          <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-ink to-[#4a2209] px-6 py-12 text-center text-white">
            <div className="bandhani pointer-events-none absolute inset-0 opacity-40" />
            <div className="relative mx-auto max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.35em] text-turmeric">
                ✦ Our story ✦
              </p>
              <h2 className="mt-2 font-display text-3xl sm:text-4xl">A taste of Ahmedabad since 1999</h2>
              <p className="mt-4 whitespace-pre-line text-white/85">{STORY_TEXT}</p>
              <div className="mt-8 grid grid-cols-3 gap-3">
                <div>
                  <p className="font-display text-3xl text-turmeric">1999</p>
                  <p className="text-xs text-white/70">Since</p>
                </div>
                <div>
                  <p className="font-display text-3xl text-turmeric">3</p>
                  <p className="text-xs text-white/70">Packs: 250g · 500g · 1kg</p>
                </div>
                <div>
                  <p className="font-display text-3xl text-turmeric">₹{fees.freeMin}</p>
                  <p className="text-xs text-white/70">Free delivery from</p>
                </div>
              </div>
            </div>
          </div>
        </section>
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

        {lines.length > 0 && <DeliveryProgress subtotal={total} />}

        <div className="space-y-2">
          {lines.map((l) => (
            <div
              key={l.key}
              className="flex items-center justify-between gap-2 rounded-2xl border border-amber-100 bg-white p-3"
            >
              <div className="min-w-0 text-sm">
                <p className="font-semibold">{l.item.name}</p>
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

        {lines.length > 0 && suggestions.length > 0 && (
          <div className="mt-5">
            <p className="mb-2 text-sm font-bold text-maroon">✦ Add more to your order</p>
            <div className="flex gap-3 overflow-x-auto pb-2 [scrollbar-width:none]">
              {suggestions.map((s) => {
                const first = SIZES.find((z) => s[z.field]);
                if (!first) return null;
                return (
                  <div
                    key={s.id}
                    className="w-32 shrink-0 rounded-2xl border border-amber-100 bg-white p-2 text-center"
                  >
                    <p className="line-clamp-2 min-h-[2.5rem] text-xs font-semibold">{s.name}</p>
                    <p className="text-xs text-ink/60">
                      {first.key} · ₹{Number(s[first.field])}
                    </p>
                    <button
                      onClick={() => add(`${s.id}|${first.key}`)}
                      className="mt-2 w-full rounded-full bg-gradient-to-r from-saffron to-maroon py-1.5 text-xs font-bold text-white"
                    >
                      + Add
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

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
          className="fixed inset-x-4 bottom-4 z-30 flex items-center justify-between rounded-full bg-gradient-to-r from-saffron to-maroon px-6 py-3.5 text-white shadow-xl shadow-orange-900/30 md:hidden"
        >
          <span className="font-semibold">
            🛒 {cartCount} item{cartCount > 1 ? "s" : ""}
          </span>
          <span className="font-bold">View cart · ₹{total}</span>
        </button>
      )}

      <FloatingButtons />
    </div>
  );
}