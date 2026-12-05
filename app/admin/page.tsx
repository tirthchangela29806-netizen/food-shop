"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";

type Line = { name: string; size: string; qty: number; price: number };
type Order = {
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

  // Check login
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setLoggedIn(!!data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) =>
      setLoggedIn(!!session)
    );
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

  const markPaid = async (id: string) => {
    await supabase.from("orders").update({ payment_status: "paid" }).eq("id", id);
    load();
  };

  const setStatus = async (id: string, status: string) => {
    await supabase.from("orders").update({ status }).eq("id", id);
    load();
  };

  if (loggedIn === null) return <p className="p-8">Loading...</p>;

  if (!loggedIn) {
    return (
      <main className="mx-auto max-w-sm p-8">
        <h1 className="mb-6 text-2xl font-bold">Owner Login</h1>
        <div className="space-y-3">
          <input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email"
            className="w-full rounded border border-gray-600 bg-transparent px-3 py-2"
          />
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            className="w-full rounded border border-gray-600 bg-transparent px-3 py-2"
          />
          {loginError && <p className="text-sm text-red-400">{loginError}</p>}
          <button onClick={login} className="w-full rounded bg-orange-500 py-2 text-white">
            Login
          </button>
        </div>
      </main>
    );
  }

  const isDone = (s: string) => s === "delivered" || s === "rejected";
  const shown = orders.filter((o) => (showHistory ? isDone(o.status) : !isDone(o.status)));
  const newCount = orders.filter((o) => o.status === "placed").length;

  return (
    <main className="mx-auto max-w-3xl p-6">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">
          Orders {newCount > 0 && <span className="text-orange-500">({newCount} new)</span>}
        </h1>
                <div className="flex gap-2">
          <Link href="/admin/menu" className="rounded border border-gray-500 px-3 py-1 text-sm">
            Manage menu
          </Link>
          <button
            onClick={() => supabase.auth.signOut()}
            className="rounded border border-gray-500 px-3 py-1 text-sm"
          >
            Logout
          </button>
        </div>
      </div>

      <div className="mb-4 flex gap-2">
        <button
          onClick={() => setShowHistory(false)}
          className={`rounded-full border px-4 py-1 ${
            !showHistory ? "border-orange-500 bg-orange-500 text-white" : "border-gray-500"
          }`}
        >
          Active
        </button>
        <button
          onClick={() => setShowHistory(true)}
          className={`rounded-full border px-4 py-1 ${
            showHistory ? "border-orange-500 bg-orange-500 text-white" : "border-gray-500"
          }`}
        >
          History
        </button>
      </div>

      {shown.length === 0 && <p className="text-gray-400">No orders here.</p>}

      <div className="space-y-4">
        {shown.map((o) => (
          <div key={o.id} className="rounded-lg border border-gray-700 p-4">
            <div className="flex items-center justify-between">
              <p className="font-bold">#{o.id.slice(0, 8).toUpperCase()}</p>
              <span className="rounded bg-gray-700 px-2 py-1 text-xs">{LABEL[o.status] ?? o.status}</span>
            </div>
            <p className="mt-1 text-xs text-gray-400">
              {new Date(o.created_at).toLocaleString("en-IN")}
            </p>

            <p className="mt-3">
              {o.customer_name} ·{" "}
              <a href={`tel:${o.phone}`} className="text-blue-400 underline">
                {o.phone}
              </a>
            </p>
            <p className="text-sm text-gray-300">{o.address}</p>

            <ul className="mt-3 text-sm">
              {o.items.map((l, i) => (
                <li key={i}>
                  {l.qty} × {l.name} ({l.size}) — ₹{l.price * l.qty}
                </li>
              ))}
            </ul>
                        <p className="mt-2 font-bold">Total: ₹{o.total}</p>
            <p className="mt-1 text-sm">
              {o.payment_method === "upi"
                ? o.payment_status === "paid"
                  ? "✅ Paid by UPI"
                  : o.payment_status === "verifying"
                    ? `🕒 UPI paid? Ref: ${o.upi_ref} (check your bank app)`
                    : "⏳ UPI payment not done yet"
                : "💵 Cash on Delivery"}
            </p>
            {o.payment_method === "upi" && o.payment_status !== "paid" && (
              <button
                onClick={() => markPaid(o.id)}
                className="mt-2 rounded border border-green-600 px-3 py-1 text-sm text-green-400"
              >
                Mark as paid
              </button>
            )}

            {!isDone(o.status) && (
              <div className="mt-4 flex gap-2">
                <button
                  onClick={() => setStatus(o.id, FLOW[FLOW.indexOf(o.status) + 1])}
                  className="rounded bg-green-600 px-4 py-2 text-white"
                >
                  {NEXT_BUTTON[o.status]}
                </button>
                {o.status === "placed" && (
                  <button
                    onClick={() => setStatus(o.id, "rejected")}
                    className="rounded border border-red-500 px-4 py-2 text-red-400"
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