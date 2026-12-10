"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "../../lib/supabase";
import ShopSwitch from "../../components/ShopSwitch";
import FeeSettings from "../../components/FeeSettings";

type Line = { name: string; size: string; qty: number; price: number };
type Order = {
  subtotal: number | null;
  delivery_fee: number | null;
  cod_fee: number | null;
  coupon_code: string | null;
  discount: number | null;
  discount_percent: number | null;
  dest_lat: number | null;
  dest_lng: number | null;
  distance_km: number | null;
  distance_fee: number | null;
  id: string;
  customer_name: string;
  phone: string;
  address: string;
  items: Line[];
  total: number;
  status: string;
  created_at: string;
  payment_method: string;
  payment_status: string;
  upi_ref: string | null;
};

const FLOW = ["placed", "accepted", "preparing", "out_for_delivery", "delivered"];
const LABEL: Record<string, string> = {
  placed: "New",
  accepted: "Accepted",
  preparing: "Preparing",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  rejected: "Rejected",
};
const NEXT_BUTTON: Record<string, string> = {
  placed: "Accept order",
  accepted: "Start preparing",
  preparing: "Out for delivery",
  out_for_delivery: "Mark delivered",
};
const BADGE: Record<string, string> = {
  placed: "bg-orange-100 text-orange-700",
  accepted: "bg-blue-100 text-blue-700",
  preparing: "bg-amber-100 text-amber-800",
  out_for_delivery: "bg-purple-100 text-purple-700",
  delivered: "bg-green-100 text-green-700",
  rejected: "bg-red-100 text-red-700",
};

const field =
  "w-full rounded-xl border border-amber-200 bg-white px-3 py-2 outline-none placeholder:text-ink/40 focus:ring-2 focus:ring-saffron";

const payText = (o: Order) =>
  o.payment_method === "upi"
    ? o.payment_status === "paid"
      ? "✅ Paid by UPI"
      : o.payment_status === "verifying"
        ? `🕒 UPI paid? Ref: ${o.upi_ref} (check your bank app)`
        : "⏳ UPI payment not done yet"
    : "💵 Cash on Delivery";

const beep = () => {
  try {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    osc.connect(ctx.destination);
    osc.frequency.value = 880;
    osc.start();
    setTimeout(() => {
      osc.stop();
      ctx.close();
    }, 400);
  } catch {}
};

export default function Admin() {
  const [loggedIn, setLoggedIn] = useState<boolean | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [orders, setOrders] = useState<Order[]>([]);
  const [showHistory, setShowHistory] = useState(false);

  const load = useCallback(async () => {
    const { data } = await supabase
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false });
    setOrders((data as Order[]) ?? []);
  }, []);

    // Check login (only the owner gets in)
  useEffect(() => {
    const check = async (hasSession: boolean) => {
      if (!hasSession) {
        setLoggedIn(false);
        return;
      }
      const { data } = await supabase.rpc("is_owner");
      if (!data) setLoginError("This account is not the owner account.");
      setLoggedIn(!!data);
    };
    supabase.auth.getSession().then(({ data }) => check(!!data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setTimeout(() => check(!!session), 0);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  // Load orders + listen for new ones
  useEffect(() => {
    if (!loggedIn) return;
    load();
    const channel = supabase
      .channel("orders-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, (p) => {
        if (p.eventType === "INSERT") beep();
        load();
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [loggedIn, load]);

  const login = async () => {
    setLoginError("");
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setLoginError(error.message);
  };

  const setStatus = async (id: string, status: string) => {
    await supabase.from("orders").update({ status }).eq("id", id);
    load();
  };

  const markPaid = async (id: string) => {
    await supabase.from("orders").update({ payment_status: "paid" }).eq("id", id);
    load();
  };

  if (loggedIn === null) return <p className="p-8 text-center text-ink/60">Loading...</p>;

  if (!loggedIn) {
    return (
      <main className="mx-auto max-w-sm px-4 py-10">
        <div className="rounded-2xl border border-amber-200 bg-white p-6 shadow-md">
          <h1 className="mb-5 font-display text-2xl font-bold text-maroon">Owner Login</h1>
          <div className="space-y-3">
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email"
              className={field}
            />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              className={field}
            />
            {loginError && <p className="text-sm text-red-600">{loginError}</p>}
            <button
              onClick={login}
              className="w-full rounded-full bg-maroon py-3 font-semibold text-white hover:bg-orange-700"
            >
              Login
            </button>
          </div>
        </div>
      </main>
    );
  }

  const isDone = (s: string) => s === "delivered" || s === "rejected";
  const shown = orders.filter((o) => (showHistory ? isDone(o.status) : !isDone(o.status)));
  const newCount = orders.filter((o) => o.status === "placed").length;

  return (
    <main className="mx-auto max-w-3xl px-4 py-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-bold text-maroon">
          Orders {newCount > 0 && <span className="text-saffron-dark">({newCount} new)</span>}
        </h1>
        <div className="flex gap-2">
          <Link
            href="/admin/menu"
            className="rounded-full bg-maroon px-4 py-2 text-sm font-medium text-white hover:bg-orange-700"
          >
            Manage menu
          </Link>
          <button
            onClick={() => supabase.auth.signOut()}
            className="rounded-full border border-amber-300 px-4 py-2 text-sm text-ink/70"
          >
            Logout
          </button>
        </div>
      </div>

      <ShopSwitch />
            <FeeSettings />
      <div className="mb-5 flex gap-2">
        {(
          [
            [false, "Active"],
            [true, "History"],
          ] as const
        ).map(([value, label]) => (
          <button
            key={label}
            onClick={() => setShowHistory(value)}
            className={`rounded-full border px-5 py-1.5 text-sm font-medium ${
              showHistory === value
                ? "border-saffron bg-saffron text-ink"
                : "border-amber-200 bg-white text-ink/70"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {shown.length === 0 && <p className="text-ink/60">No orders here.</p>}

      <div className="space-y-4">
        {shown.map((o) => (
          <div
            key={o.id}
            className={`rounded-2xl border bg-white p-5 shadow-sm ${
              o.status === "placed" ? "border-saffron ring-2 ring-saffron/30" : "border-amber-100"
            }`}
          >
            <div className="flex items-center justify-between">
              <p className="font-bold">#{o.id.slice(0, 8).toUpperCase()}</p>
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  BADGE[o.status] ?? "bg-gray-100 text-gray-700"
                }`}
              >
                {LABEL[o.status] ?? o.status}
              </span>
            </div>
            <p className="mt-1 text-xs text-ink/50">
              {new Date(o.created_at).toLocaleString("en-IN")}
            </p>

            <p className="mt-3 font-medium">
              {o.customer_name} ·{" "}
              <a href={`tel:${o.phone}`} className="text-saffron-dark underline">
                {o.phone}
              </a>
            </p>
            <p className="text-sm text-ink/70">{o.address}</p>
                        {o.dest_lat != null && o.dest_lng != null && (
              <p className="mt-1 text-sm">
                📍 {o.distance_km != null ? `${o.distance_km} km from the shop · ` : ""}
                <a
                  className="text-saffron-dark underline"
                  target="_blank"
                  rel="noreferrer"
                  href={`https://www.google.com/maps/dir/?api=1&destination=${o.dest_lat},${o.dest_lng}`}
                >
                  Open directions
                </a>
              </p>
            )}
            {Number(o.distance_fee) > 0 && (
              <p className="mt-2 flex justify-between text-sm text-ink/70">
                <span>Distance charge</span>
                <span>₹{o.distance_fee}</span>
              </p>
            )}

            <ul className="mt-3 space-y-1 rounded-xl bg-amber-50 p-3 text-sm">
              {o.items.map((l, i) => (
                <li key={i} className="flex justify-between">
                  <span>
                    {l.qty} × {l.name} ({l.size})
                  </span>
                  <span>₹{l.price * l.qty}</span>
                </li>
              ))}
            </ul>
            
                        {(Number(o.delivery_fee) > 0 || Number(o.cod_fee) > 0) && (
              <div className="mt-3 space-y-0.5 text-sm text-ink/70">
                <p className="flex justify-between">
                  <span>Items</span>
                  <span>₹{o.subtotal ?? o.total}</span>
                </p>
                {Number(o.delivery_fee) > 0 && (
                  <p className="flex justify-between">
                    <span>Delivery charge</span>
                    <span>₹{o.delivery_fee}</span>
                  </p>
                )}
                {Number(o.cod_fee) > 0 && (
                  <p className="flex justify-between">
                    <span>COD charge</span>
                    <span>₹{o.cod_fee}</span>
                  </p>
                )}
              </div>
            )}

            {Number(o.discount) > 0 && (
              <p className="mt-1 flex justify-between text-sm text-leaf">
                <span>
                  Coupon {o.coupon_code} (−{o.discount_percent}%)
                </span>
                <span>−₹{o.discount}</span>
              </p>
            )}

            <p className="mt-3 flex justify-between text-lg font-bold">
              <span>Total</span>
              <span className="text-maroon">₹{o.total}</span>
            </p>
            <p className="mt-1 text-sm">{payText(o)}</p>
            {o.payment_method === "upi" && o.payment_status !== "paid" && (
              <button
                onClick={() => markPaid(o.id)}
                className="mt-2 rounded-full border border-leaf px-4 py-1 text-sm font-medium text-leaf"
              >
                Mark as paid
              </button>
            )}

            {!isDone(o.status) && (
              <div className="mt-4 flex gap-2">
                <button
                  onClick={() => setStatus(o.id, FLOW[FLOW.indexOf(o.status) + 1])}
                  className="rounded-full bg-leaf px-5 py-2 font-medium text-white"
                >
                  {NEXT_BUTTON[o.status]}
                </button>
                {o.status === "placed" && (
                  <button
                    onClick={() => setStatus(o.id, "rejected")}
                    className="rounded-full border border-red-400 px-5 py-2 text-red-600"
                  >
                    Reject
                  </button>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </main>
  );
}