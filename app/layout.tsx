import type { Metadata, Viewport } from "next";
import { Poppins, Rozha_One, Noto_Sans_Gujarati } from "next/font/google";
import "./globals.css";
import { SITE_URL, SHOP_NAME } from "../lib/config";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-poppins",
});
const rozha = Rozha_One({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-rozha",
});
const gujarati = Noto_Sans_Gujarati({
  subsets: ["gujarati"],
  weight: ["400", "600", "700"],
  variable: "--font-gujarati",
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

export const viewport: Viewport = {
  themeColor: "#e4570a",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${poppins.variable} ${rozha.variable} ${gujarati.variable}`}>
      <body>{children}</body>
    </html>
  );
}