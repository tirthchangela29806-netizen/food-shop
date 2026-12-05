"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { supabase } from "../../../lib/supabase";

type Line = { name: string; size: string; qty: number; price: number };
type OrderInfo = {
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
    const timer = setInterval(load, 10000); // refresh every 10 seconds
    return () => clearInterval(timer);
  }, [id]);

  if (state === "loading") return <p className="p-8">Loading...</p>;
  if (state === "missing" || !order)
    return <p className="p-8">Order not found. Please check your link.</p>;

  const current = STEPS.findIndex((s) => s.key === order.status);

  return (
    <main className="mx-auto max-w-md p-6">
      <h1 className="text-2xl font-bold">Track your order</h1>
      <p className="mt-1 text-sm text-gray-400">
        Order #{id.slice(0, 8).toUpperCase()} · {new Date(order.created_at).toLocaleString("en-IN")}
      </p>

      {order.status === "rejected" ? (
        <p className="mt-6 rounded border border-red-500 p-4 text-red-400">
          Sorry, we could not accept this order. Please call us or try again.
        </p>
      ) : (
        <ol className="mt-6 space-y-4">
          {STEPS.map((s, i) => (
            <li key={s.key} className="flex items-center gap-3">
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-full text-sm ${
                  i <= current ? "bg-green-600 text-white" : "border border-gray-600 text-gray-500"
                }`}
              >
                {i <= current ? "✓" : i + 1}
              </span>
              <span className={i === current ? "font-bold" : i < current ? "" : "text-gray-500"}>
                {s.label}
              </span>
            </li>
          ))}
        </ol>
      )}

      <div className="mt-8 rounded-lg border border-gray-700 p-4">
        <h2 className="mb-2 font-bold">Your items</h2>
        <ul className="text-sm">
          {order.items.map((l, i) => (
            <li key={i}>
              {l.qty} × {l.name} ({l.size}) — ₹{l.price * l.qty}
            </li>
          ))}
        </ul>
        <p className="mt-3 font-bold">Total: ₹{order.total} (Cash on Delivery)</p>
      </div>

      <p className="mt-4 text-xs text-gray-400">This page updates by itself every few seconds.</p>
    </main>
  );
}

export default function Track() {
  return (
    <Suspense fallback={<p className="p-8">Loading...</p>}>
      <TrackContent />
    </Suspense>
  );
}