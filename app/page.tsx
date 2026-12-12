import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { supabase } from "../lib/supabase";
import {
  SHOP_NAME,
  SITE_URL,
  CONTACT_EMAIL,
  SHOP_ADDRESS,
  MAPS_LINK,
  WHATSAPP_NUMBER,
  INSTAGRAM_URL,
  FACEBOOK_URL,
  YOUTUBE_URL,
} from "../lib/config";
import { HOURS_TEXT } from "../lib/hours";
import Shop from "../components/Shop";

async function Store() {
  await connection();
  const [itemsRes, sectionsRes] = await Promise.all([
    supabase.from("menu_items").select("*, item_sections(section_id)").order("name"),
    supabase.from("sections").select("id, name").order("sort_order").order("name"),
  ]);

  if (itemsRes.error) return <p className="p-8">Error: {itemsRes.error.message}</p>;
  return <Shop items={itemsRes.data ?? []} sections={sectionsRes.data ?? []} />;
}

// Helps Google show your shop details in search (change the address here if it ever changes)
const jsonLd = {
  "@context": "https://schema.org",
  "@type": "FoodEstablishment",
  name: SHOP_NAME,
  url: SITE_URL,
  image: `${SITE_URL}/logo.jpg`,
  description: "Order your favourite snacks online. Pay by UPI or cash on delivery. Since 1999.",
  foundingDate: "1999",
  address: {
    "@type": "PostalAddress",
    streetAddress:
      "11, Ground floor, Siddhi Sarjan Apartment, Near Seema Hall, 100 Feet Road, Satellite",
    addressLocality: "Ahmedabad",
    postalCode: "380015",
    addressCountry: "IN",
  },
  openingHoursSpecification: [
    {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
      opens: "09:00",
      closes: "21:00",
    },
    {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: "Sunday",
      opens: "09:00",
      closes: "15:00",
    },
  ],
};

export default function Home() {
  const wa = WHATSAPP_NUMBER.replace(/\D/g, "");
  const socials = [
    ["WhatsApp", wa ? `https://wa.me/${wa}` : ""],
    ["Instagram", INSTAGRAM_URL],
    ["Facebook", FACEBOOK_URL],
    ["YouTube", YOUTUBE_URL],
  ].filter(([, url]) => url);

  const shareLink = `https://wa.me/?text=${encodeURIComponent(
    `${SHOP_NAME} - order online: ${SITE_URL}`
  )}`;

  return (
    <div className="min-h-screen">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <Suspense fallback={<p className="p-10 text-center text-ink/60">Loading menu...</p>}>
        <Store />
      </Suspense>

      <footer id="contact" className="mt-6 bg-ink text-white/80">
        <div className="toran toran-up" aria-hidden="true" />
        <div className="mx-auto grid max-w-6xl gap-8 px-6 pb-24 pt-10 text-sm md:grid-cols-3 md:pb-10">
          <div>
            <p className="font-display text-2xl text-white">{SHOP_NAME}</p>
            <p className="mt-1 text-xs text-turmeric">Since 1999</p>
            <p className="mt-3">📍 {SHOP_ADDRESS}</p>
            <p className="mt-1">
              <a href={MAPS_LINK} target="_blank" rel="noreferrer" className="underline">
                Open in Google Maps
              </a>
            </p>
            <p className="mt-3">{HOURS_TEXT}</p>
          </div>

          <div>
            <p className="font-semibold text-white">Help and policies</p>
            <ul className="mt-3 space-y-2">
              <li>
                <a href={`mailto:${CONTACT_EMAIL}`} className="underline">
                  Contact Information
                </a>
              </li>
              <li>
                <Link href="/shipping" className="underline">
                  Shipping Policy
                </Link>
              </li>
              <li>
                <Link href="/refund" className="underline">
                  Refund Policy
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="underline">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="underline">
                  Terms of Service
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <p className="font-semibold text-white">Follow us and share</p>
            <ul className="mt-3 space-y-2">
              {socials.map(([label, url]) => (
                <li key={label}>
                  <a href={url} target="_blank" rel="noreferrer" className="underline">
                    {label}
                  </a>
                </li>
              ))}
              <li>
                <a href={shareLink} target="_blank" rel="noreferrer" className="underline">
                  💚 Share our shop on WhatsApp
                </a>
              </li>
            </ul>
          </div>
        </div>
        <div className="bg-black/30 py-3 text-center text-xs text-white/60">© {SHOP_NAME}</div>
      </footer>
    </div>
  );
}