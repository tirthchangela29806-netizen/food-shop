import { Suspense } from "react";
import { connection } from "next/server";
import { supabase } from "../lib/supabase";
import Shop from "../components/Shop";
import ShopBanner from "../components/ShopBanner";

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
    <main className="mx-auto max-w-5xl p-8">
      <h1 className="text-3xl font-bold mb-6">Shree Umiya Gathiya Rath</h1>
      <ShopBanner />
      <Suspense fallback={<p>Loading menu...</p>}>
        <Menu />
      </Suspense>
    </main>
  );
}