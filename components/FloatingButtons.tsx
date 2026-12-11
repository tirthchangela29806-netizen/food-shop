"use client";

import { useEffect, useState } from "react";
import { WHATSAPP_NUMBER } from "../lib/config";

export default function FloatingButtons() {
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 500);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const wa = WHATSAPP_NUMBER.replace(/\D/g, "");

  return (
    <div className="fixed bottom-24 right-4 z-30 flex flex-col items-center gap-3 md:bottom-6">
      {showTop && (
        <button
          aria-label="Back to top"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          className="h-11 w-11 rounded-full bg-maroon text-xl text-white shadow-lg"
        >
          ↑
        </button>
      )}
      {wa && (
        <a
          href={`https://wa.me/${wa}?text=${encodeURIComponent("Hello! I would like to order.")}`}
          target="_blank"
          rel="noreferrer"
          aria-label="Chat on WhatsApp"
          className="flex h-12 w-12 items-center justify-center rounded-full bg-[#25D366] text-2xl text-white shadow-lg"
        >
          💬
        </a>
      )}
    </div>
  );
}