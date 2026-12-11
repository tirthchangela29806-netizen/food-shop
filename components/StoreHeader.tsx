"use client";

import Link from "next/link";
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
    <header className="sticky top-0 z-40 bg-maroon text-white shadow-md">
      <div className="relative mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
        <nav className="hidden items-center gap-5 text-sm font-medium md:flex">
          <a href="#menu" className="hover:underline">
            Menu
          </a>
          <a href="#contact" className="hover:underline">
            Contact
          </a>
          <Link href="/account" className="hover:underline">
            My orders
          </Link>
        </nav>

        <a
          href="#top"
          aria-label={SHOP_NAME}
          className="flex items-center md:absolute md:left-1/2 md:-translate-x-1/2"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo.jpg"
            alt={SHOP_NAME}
            className="h-10 w-10 rounded-full bg-white object-contain p-0.5"
          />
        </a>

        <div className="flex items-center gap-1">
          <button
            onClick={onSearch}
            aria-label="Search"
            className="rounded-full p-2 text-lg hover:bg-white/15"
          >
            🔍
          </button>
          <AccountButton />
          <button
            onClick={onCart}
            aria-label="Open cart"
            className="ml-1 flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-sm font-semibold text-maroon"
          >
            🛒
            {count > 0 ? (
              <span>
                {count} · ₹{total}
              </span>
            ) : (
              <span className="hidden sm:inline">Cart</span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}