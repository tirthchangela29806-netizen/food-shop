import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { supabase } from "../lib/supabase";
import { HOURS_TEXT } from "../lib/hours";
import Shop from "../components/Shop";
import ShopBanner from "../components/ShopBanner";
import AccountButton from "../components/AccountButton";
import FeeNote from "../components/FeeNote";
import { SHOP_NAME, TAGLINE, CONTACT_EMAIL, SHOP_ADDRESS, MAPS_LINK } from "../lib/config";

async function Menu() {
  await connection();
  const [itemsRes, sectionsRes] = await Promise.all([
    supabase.from("menu_items").select("*, item_sections(section_id)").order("name"),
    supabase.from("sections").select("id, name").order("sort_order").order("name"),
  ]);

  if (itemsRes.error) return <p>Error: {itemsRes.error.message}</p>;
  return <Shop items={itemsRes.data ?? []} sections={sectionsRes.data ?? []} />;
}

const PERKS = ["⭐ Since 1999", "📍 Live order tracking", "💳 UPI or cash on delivery"];

export default function Home() {
  return (
    <div className="min-h-screen">
      <header className="relative overflow-hidden bg-gradient-to-br from-saffron via-orange-500 to-maroon text-white">
        <div className="pointer-events-none absolute -left-10 top-10 h-40 w-40 rounded-full bg-white/10" />
        <div className="pointer-events-none absolute -right-8 bottom-16 h-52 w-52 rounded-full bg-white/10" />
        <AccountButton />

        <div className="relative mx-auto max-w-5xl px-6 pb-14 pt-16 text-center">
          <h1 className="sr-only">{SHOP_NAME}</h1>
          <div className="mx-auto flex h-40 w-40 items-center justify-center overflow-hidden rounded-full bg-white shadow-xl ring-4 ring-white/60">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.jpg" alt={SHOP_NAME} className="h-36 w-36 object-contain" />
          </div>
          <p className="mt-5 text-lg text-white/95">{TAGLINE}</p>

          <a
            href="#menu"
            className="mt-6 inline-block rounded-full bg-white px-8 py-3 font-semibold text-maroon shadow-lg transition hover:scale-105"
          >
            Order now
          </a>

          <div className="mt-6 flex flex-wrap justify-center gap-2 text-xs">
            {PERKS.map((p) => (
              <span key={p} className="rounded-full bg-white/20 px-3 py-1">
                {p}
              </span>
            ))}
          </div>
        </div>

        <svg
          className="block h-10 w-full"
          viewBox="0 0 1440 60"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M0,30 C240,60 480,0 720,30 C960,60 1200,0 1440,30 L1440,60 L0,60 Z"
            fill="#ffffff"
          />
        </svg>
      </header>

      <ShopBanner />
      <FeeNote />

      <main id="menu" className="mx-auto max-w-5xl scroll-mt-4 px-4 py-8">
        <Suspense fallback={<p className="text-center text-ink/60">Loading menu...</p>}>
          <Menu />
        </Suspense>
      </main>

      <footer className="mt-10 bg-ink text-white/80">
        <div className="mx-auto max-w-5xl px-6 pb-24 pt-8 text-center text-sm md:pb-8">
          <p className="font-display text-2xl font-bold text-white">{SHOP_NAME}</p>
          <p className="mt-1 text-xs text-white/60">Since 1999</p>
                    <p className="mx-auto mt-3 max-w-md">📍 {SHOP_ADDRESS}</p>
          <p className="mt-1">
            <a href={MAPS_LINK} target="_blank" rel="noreferrer" className="underline">
              Open in Google Maps
            </a>
          </p>
          <p className="mt-2">{HOURS_TEXT}</p>
          <p className="mt-1">
            Email:{" "}
            <a href={`mailto:${CONTACT_EMAIL}`} className="underline">
              {CONTACT_EMAIL}
            </a>
          </p>
          <p className="mt-3">
            <Link href="/privacy" className="underline">
              Privacy Policy
            </Link>{" "}
            ·{" "}
            <Link href="/terms" className="underline">
              Terms of Service
            </Link>
          </p>
          <p className="mt-4 text-xs text-white/50">© {SHOP_NAME}</p>
        </div>
      </footer>
    </div>
  );
}