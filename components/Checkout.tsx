"use client";

import { useState } from "react";
import Link from "next/link";
import { supabase } from "../lib/supabase";

type Line = { name: string; size: string; qty: number; price: number };

export default function Checkout({
  lines,
  total,
  onDone,
}: {
  lines: Line[];
  total: number;
  onDone: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [orderId, setOrderId] = useState("");

  const place = async () => {
    if (!name.trim() || !address.trim()) {
      setErr("Please enter your name and address.");
      return;
    }
    if (!/^[6-9]\d{9}$/.test(phone.trim())) {
      setErr("Please enter a valid 10-digit mobile number.");
      return;
    }
    setBusy(true);
    setErr("");
    const id = crypto.randomUUID();
    const { error } = await supabase.from("orders").insert({
      id,
      customer_name: name.trim(),
      phone: phone.trim(),
      address: address.trim(),
      items: lines,
      total,
    });
    setBusy(false);
    if (error) {
      setErr("Could not place order: " + error.message);
      return;
    }
    setOrderId(id);
    setOpen(false);
    onDone();
  };

    // After the order is placed
  if (orderId) {
    return (
      <div className="mt-4 rounded border border-green-600 p-4">
        <p className="font-bold text-green-500">✅ Order placed!</p>
        <p className="mt-1">
          Order number: <b>{orderId.slice(0, 8).toUpperCase()}</b>
        </p>
        <Link
          href={`/track/${orderId}`}
          className="mt-3 block rounded bg-orange-500 py-2 text-center text-white"
        >
          Track your order
        </Link>
        <p className="mt-2 text-sm text-gray-400">
          Save the tracking page link. Payment: Cash on Delivery.
        </p>
        <button
          onClick={() => setOrderId("")}
          className="mt-3 rounded border border-gray-500 px-3 py-1 text-sm"
        >
          Order something else
        </button>
      </div>
    );
  }

  if (lines.length === 0) return null;

  return (
    <div className="mt-4 border-t border-gray-700 pt-4">
      <p className="flex justify-between font-bold">
        <span>Total</span>
        <span>₹{total}</span>
      </p>

      {!open ? (
        <button
          onClick={() => setOpen(true)}
          className="mt-4 w-full rounded bg-green-600 py-2 text-white"
        >
          Checkout
        </button>
      ) : (
        <div className="mt-4 space-y-3">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
            className="w-full rounded border border-gray-600 bg-transparent px-3 py-2"
          />
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Mobile number (10 digits)"
            inputMode="numeric"
            maxLength={10}
            className="w-full rounded border border-gray-600 bg-transparent px-3 py-2"
          />
          <textarea
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Full delivery address"
            rows={3}
            className="w-full rounded border border-gray-600 bg-transparent px-3 py-2"
          />
          {err && <p className="text-sm text-red-400">{err}</p>}
          <button
            onClick={place}
            disabled={busy}
            className="w-full rounded bg-orange-500 py-2 text-white disabled:opacity-50"
          >
            {busy ? "Placing order..." : `Place order · ₹${total}`}
          </button>
          <p className="text-center text-xs text-gray-400">Payment: Cash on Delivery</p>
        </div>
      )}
    </div>
  );
}