import { SHOP_NAME } from "../../lib/config";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-white text-ink">
      <header className="bg-gradient-to-r from-saffron to-maroon text-white">
        <div className="mx-auto max-w-3xl px-6 py-4 font-display text-xl font-bold">
          {SHOP_NAME} · Owner Panel
        </div>
      </header>
      {children}
    </div>
  );
}