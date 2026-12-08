import { SHOP_NAME } from "../../lib/config";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-white text-ink">
      <header className="bg-gradient-to-r from-saffron to-maroon text-white">
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-6 py-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.jpg" alt="" className="h-11 w-11 rounded-full bg-white object-contain p-0.5" />
          <span className="font-display text-xl font-bold">{SHOP_NAME} · Owner Panel</span>
        </div>
      </header>
      {children}
    </div>
  );
}