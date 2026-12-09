import Link from "next/link";
import { SHOP_NAME } from "../../lib/config";

const NAV = [
  ["/admin", "Orders"],
  ["/admin/menu", "Menu"],
  ["/admin/coupons", "Coupons"],
] as const;

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-white text-ink">
      <header className="bg-gradient-to-r from-saffron to-maroon text-white">
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-6 py-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.jpg" alt="" className="h-11 w-11 rounded-full bg-white object-contain p-0.5" />
          <span className="font-display text-xl font-bold">{SHOP_NAME} · Owner Panel</span>
        </div>
        <nav className="mx-auto flex max-w-3xl gap-2 px-6 pb-3 text-sm">
          {NAV.map(([href, label]) => (
            <Link
              key={href}
              href={href}
              className="rounded-full bg-white/20 px-4 py-1 font-medium hover:bg-white/30"
            >
              {label}
            </Link>
          ))}
        </nav>
      </header>
      {children}
    </div>
  );
}