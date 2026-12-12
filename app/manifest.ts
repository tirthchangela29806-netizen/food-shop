import type { MetadataRoute } from "next";
import { SHOP_NAME } from "../lib/config";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SHOP_NAME,
    short_name: "Umiya Gathiya",
    description: "Order your favourite snacks online. Since 1999.",
    start_url: "/",
    display: "standalone",
    background_color: "#fffaf1",
    theme_color: "#e4570a",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}