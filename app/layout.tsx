import type { Metadata } from "next";
import { Poppins, Playfair_Display } from "next/font/google";
import "./globals.css";
import { SITE_URL, SHOP_NAME } from "../lib/config";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-poppins",
});
const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-playfair",
});

const DESCRIPTION =
  "Order your favourite snacks online. Pay by UPI or cash on delivery. Since 1999.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: SHOP_NAME,
  description: DESCRIPTION,
  openGraph: {
    title: SHOP_NAME,
    description: DESCRIPTION,
    siteName: SHOP_NAME,
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${poppins.variable} ${playfair.variable}`}>
      <body>{children}</body>
    </html>
  );
}