import { Suspense } from "react";
import { connection } from "next/server";
import { supabase } from "../lib/supabase";
import { SHOP_NAME, TAGLINE } from "../lib/config";
import Shop from "../components/Shop";
import ShopBanner from "../components/ShopBanner";
import AccountButton from "../components/AccountButton";
import Link from "next/link";

async function Menu() {
  await connection();
  const { data, error } = await supabase
    .from("menu_items")
    .select("*")
    .order("name");

  if (error) return <p>Error: {error.message}</p>;
  return <Shop items={data ?? []} />;
}

export default function Home() {
  return (
    <div className="min-h-screen pb-24 md:pb-10">
      <header className="relative bg-gradient-to-br from-saffron to-maroon text-white">
        <AccountButton />
        <div className="mx-auto max-w-5xl px-6 pb-14 pt-16 text-center">
          <p className="text-xs uppercase tracking-[0.35em] text-white/90">Welcome to</p>
          <h1 className="mt-2 font-display text-4xl font-bold md:text-5xl">{SHOP_NAME}</h1>
          <p className="mt-3 text-white/90">{TAGLINE}</p>
        </div>
        <div className="h-2 bg-[repeating-linear-gradient(45deg,#ffffff_0_10px,#ff9f1c_10px_20px)]" />
      </header>

      <ShopBanner />

      <main className="mx-auto max-w-5xl px-4 py-8">
        <Suspense fallback={<p className="text-center text-ink/60">Loading menu...</p>}>
          <Menu />
        </Suspense>
      </main>

            <footer className="border-t border-amber-200 py-6 text-center text-sm text-ink/60">
        <p>© {SHOP_NAME}</p>
        <p className="mt-1">
          <Link href="/privacy" className="underline">
            Privacy Policy
          </Link>{" "}
          ·{" "}
          <Link href="/terms" className="underline">
            Terms of Service
          </Link>
        </p>
      </footer>
    </div>
  );
}