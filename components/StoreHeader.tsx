"use client";

import AccountButton from "./AccountButton";
import { SHOP_NAME } from "../lib/config";

export default function StoreHeader({
  count,
  total,
  onCart,
  onSearch,
}: {
  count: number;
  total: number;
  onCart: () => void;
  onSearch: () => void;
}) {
  return (
    <div className="sticky top-3 z-40 h-0">
      <header className="mx-3 mt-3 rounded-full border border-amber-200/80 bg-white/85 shadow-lg shadow-orange-900/10 backdrop-blur-md md:mx-auto md:max-w-6xl">
        <div className="flex h-14 items-center justify-between px-2 md:px-3">
          <a href="#top" className="flex items-center gap-2" aria-label={SHOP_NAME}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo.jpg"
              alt=""
              className="h-11 w-11 rounded-full bg-white object-contain ring-2 ring-saffron"
            />
            <span className="hidden font-display text-lg leading-none text-maroon lg:block">
              {SHOP_NAME}
            </span>
          </a>

          <nav className="hidden items-center gap-1 text-sm font-medium text-ink/80 md:flex">
            <a href="#menu" className="rounded-full px-4 py-2 hover:bg-sand">
              Menu
            </a>
            <a href="#story" className="rounded-full px-4 py-2 hover:bg-sand">
              Our story
            </a>
            <a href="#contact" className="rounded-full px-4 py-2 hover:bg-sand">
              Contact
            </a>
          </nav>

          <div className="flex items-center gap-1">
            <button
              onClick={onSearch}
              aria-label="Search"
              className="rounded-full p-2 text-lg hover:bg-sand"
            >
              🔍
            </button>
            <AccountButton />
            <button
              onClick={onCart}
              aria-label="Open cart"
              className="ml-1 rounded-full bg-gradient-to-r from-saffron to-maroon px-4 py-2 text-sm font-bold text-white shadow-md"
            >
              🛒 {count > 0 ? `${count} · ₹${total}` : "Cart"}
            </button>
          </div>
        </div>
      </header>
    </div>
  );
}