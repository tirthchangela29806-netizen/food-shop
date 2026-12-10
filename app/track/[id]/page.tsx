"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { supabase } from "../../../lib/supabase";

type Line = { name: string; size: string; qty: number; price: number };
type OrderInfo = {
  subtotal: number | null;
  delivery_fee: number | null;
  cod_fee: number | null;
    coupon_code: string | null;
  discount: number | null;
  discount_percent: number | null;
  distance_km: number | null;
  distance_fee: number | null;
  status: string;
  items: Line[];
  total: number;
  created_at: string;
  customer_name: string;
};

const STEPS = [
  { key: "placed", label: "Order placed" },
  { key: "accepted", label: "Accepted" },
  { key: "preparing", label: "Preparing" },
  { key: "out_for_delivery", label: "Out for delivery" },
  { key: "delivered", label: "Delivered" },
];

const MESSAGE: Record<string, string> = {
  placed: "We have received your order.",
  accepted: "Your order is accepted.",
  preparing: "Your order is being prepared.",
  out_for_delivery: "Your order is on the way!",
  delivered: "Delivered. Enjoy!",
};

function TrackContent() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const [order, setOrder] = useState<OrderInfo | null>(null);
  const [state, setState] = useState<"loading" | "found" | "missing">("loading");

  useEffect(() => {
    const load = async () => {
      const { data, error } = await supabase.rpc("get_order", { order_id: id });
      if (error || !data || data.length === 0) {
        setState("missing");
        return;
      }
      setOrder(data[0] as OrderInfo);
      setState("found");
    };
    load();
    const timer = setInterval(load, 10000);
    return () => clearInterval(timer);
  }, [id]);

  if (state === "loading") return <p className="p-8 text-center text-ink/60">Loading...</p>;
  if (state === "missing" || !order)
    return <p className="p-8 text-center">Order not found. Please check your link.</p>;

  const current = STEPS.findIndex((s) => s.key === order.status);

  return (
    <main className="mx-auto max-w-md px-4 py-8">
      <Link href="/" className="text-sm text-maroon underline">
        ← Back to menu
      </Link>
      <h1 className="mt-3 font-display text-3xl font-bold text-maroon">Track your order</h1>
      <p className="mt-1 text-sm text-ink/60">
        Order #{id.slice(0, 8).toUpperCase()} · {new Date(order.created_at).toLocaleString("en-IN")}
      </p>

      {order.status === "rejected" ? (
        <p className="mt-6 rounded-2xl border border-red-300 bg-red-50 p-4 text-red-700">
          Sorry, we could not accept this order. Please call us or try again.
        </p>
      ) : (
        <div className="mt-6 rounded-2xl border border-amber-200 bg-white p-5 shadow-sm">
          <p className="mb-4 font-semibold text-leaf">{MESSAGE[order.status]}</p>
          <ol className="space-y-4">
            {STEPS.map((s, i) => {
              const done = i <= current; // this step has happened
              const next = i === current + 1; // the step we are waiting for
              return (
                <li key={s.key} className="flex items-center gap-3">
                  <span
                    className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold ${
                      done
                        ? "bg-leaf text-white"
                        : next
                          ? "animate-pulse bg-saffron text-ink ring-4 ring-saffron/30"
                          : "border border-amber-300 text-ink/40"
                    }`}
                  >
                    {done ? "✓" : i + 1}
                  </span>
                  <span
                    className={
                      i === current
                        ? "font-bold"
                        : done
                          ? "text-ink/80"
                          : next
                            ? "text-ink/70"
                            : "text-ink/40"
                    }
                  >
                    {s.label}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      )}

      <div className="mt-6 rounded-2xl border border-amber-200 bg-white p-5 shadow-sm">
        <h2 className="mb-2 font-display text-xl font-bold text-maroon">Your items</h2>
        <ul className="space-y-1 text-sm">
          {order.items.map((l, i) => (
            <li key={i} className="flex justify-between">
              <span>
                {l.qty} × {l.name} ({l.size})
              </span>
              <span>₹{l.price * l.qty}</span>
            </li>
          ))}
        </ul>
                {(Number(order.delivery_fee) > 0 || Number(order.cod_fee) > 0) && (
          <div className="mt-3 space-y-1 text-sm text-ink/70">
            <p className="flex justify-between">
              <span>Items</span>
              <span>₹{order.subtotal ?? order.total}</span>
            </p>
            {Number(order.delivery_fee) > 0 && (
              <p className="flex justify-between">
                <span>Delivery charge</span>
                <span>₹{order.delivery_fee}</span>
              </p>
            )}
            {Number(order.cod_fee) > 0 && (
              <p className="flex justify-between">
                <span>COD charge</span>
                <span>₹{order.cod_fee}</span>
              </p>
            )}
          </div>
        )}

                {Number(order.discount) > 0 && (
          <p className="mt-2 flex justify-between text-sm text-leaf">
            <span>
              Coupon {order.coupon_code} (−{order.discount_percent}%)
            </span>
            <span>−₹{order.discount}</span>
          </p>
        )}

        {Number(order.distance_fee) > 0 && (
          <p className="mt-2 flex justify-between text-sm text-ink/70">
            <span>Distance charge ({order.distance_km} km)</span>
            <span>₹{order.distance_fee}</span>
          </p>
        )}

        <p className="mt-3 flex justify-between border-t border-amber-100 pt-3 font-bold">
          <span>Total</span>
          <span className="text-maroon">₹{order.total}</span>
        </p>
      </div>

      <p className="mt-4 text-center text-xs text-ink/50">
        This page updates by itself every few seconds.
      </p>
    </main>
  );
}

export default function Track() {
  return (
    <Suspense fallback={<p className="p-8 text-center text-ink/60">Loading...</p>}>
      <TrackContent />
    </Suspense>
  );
}