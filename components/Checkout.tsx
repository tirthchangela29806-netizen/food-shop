"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import { supabase } from "../lib/supabase";
import { shopStatus, HOURS_TEXT } from "../lib/hours";

// ✏️ CHANGE THESE TWO LINES
const UPI_ID = "tirthchangela29806@okaxis";
const SHOP_NAME = "Shree Umiya Gathiya Rath";

type Line = { name: string; size: string; qty: number; price: number };
type Method = "upi" | "cod";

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
  const [method, setMethod] = useState<Method>("upi");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [placed, setPlaced] = useState<{ id: string; total: number; method: Method } | null>(null);
  const [ref, setRef] = useState("");
  const [refSent, setRefSent] = useState(false);
  const [status, setStatus] = useState<ReturnType<typeof shopStatus> | null>(null);

  useEffect(() => {
    const update = () => setStatus(shopStatus());
    update();
    const timer = setInterval(update, 30000);
    return () => clearInterval(timer);
  }, []);

  const place = async () => {
    if (!shopStatus().open) {
      setErr("Sorry, the shop is closed right now. " + HOURS_TEXT);
      return;
    }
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
      payment_method: method,
      payment_status: "pending",
    });
    setBusy(false);
    if (error) {
      setErr("Could not place order: " + error.message);
      return;
    }
    setPlaced({ id, total, method });
    setOpen(false);
    onDone();
  };

  const sendRef = async () => {
    if (!placed) return;
    if (!/^\d{12}$/.test(ref.trim())) {
      setErr("The UPI reference number has 12 digits. Please check your payment app.");
      return;
    }
    setErr("");
    const { error } = await supabase.rpc("submit_payment_ref", {
      order_id: placed.id,
      ref: ref.trim(),
    });
    if (error) {
      setErr("Could not save: " + error.message);
      return;
    }
    setRefSent(true);
  };

  // After the order is placed
  if (placed) {
    const shortId = placed.id.slice(0, 8).toUpperCase();
    const upiLink = `upi://pay?pa=${UPI_ID}&pn=${encodeURIComponent(SHOP_NAME)}&am=${placed.total}&cu=INR&tn=${encodeURIComponent("Order " + shortId)}`;

    return (
      <div className="mt-4 rounded border border-green-600 p-4">
        <p className="font-bold text-green-500">✅ Order placed!</p>
        <p className="mt-1">
          Order number: <b>{shortId}</b>
        </p>

        {placed.method === "upi" && (
          <div className="mt-4 rounded border border-gray-600 p-3">
            <p className="font-semibold">Pay ₹{placed.total} by UPI</p>
            <div className="my-3 flex justify-center rounded bg-white p-3">
              <QRCodeSVG value={upiLink} size={170} />
            </div>
            <a
              href={upiLink}
              className="block rounded bg-green-600 py-2 text-center text-white"
            >
              Pay now (opens UPI app)
            </a>
            <p className="mt-2 text-center text-xs text-gray-400">
              Or pay to UPI ID: <b>{UPI_ID}</b>
            </p>

            {!refSent ? (
              <div className="mt-3 space-y-2">
                <p className="text-sm">After paying, type the 12-digit UPI reference number:</p>
                <input
                  value={ref}
                  onChange={(e) => setRef(e.target.value)}
                  placeholder="12-digit reference (UTR)"
                  inputMode="numeric"
                  maxLength={12}
                  className="w-full rounded border border-gray-600 bg-transparent px-3 py-2"
                />
                {err && <p className="text-sm text-red-400">{err}</p>}
                <button onClick={sendRef} className="w-full rounded bg-orange-500 py-2 text-white">
                  I have paid
                </button>
              </div>
            ) : (
              <p className="mt-3 text-sm text-green-400">
                Thank you! We will confirm your payment shortly.
              </p>
            )}
          </div>
        )}

        {placed.method === "cod" && (
          <p className="mt-2 text-sm text-gray-400">Payment: Cash on Delivery.</p>
        )}

        <Link
          href={`/track/${placed.id}`}
          className="mt-4 block rounded bg-orange-500 py-2 text-center text-white"
        >
          Track your order
        </Link>
        <button
          onClick={() => {
            setPlaced(null);
            setRef("");
            setRefSent(false);
            setErr("");
          }}
          className="mt-3 rounded border border-gray-500 px-3 py-1 text-sm"
        >
          Order something else
        </button>
      </div>
    );
  }

  if (lines.length === 0) return null;

  // Shop closed
  if (status && !status.open) {
    return (
      <div className="mt-4 rounded border border-red-500 p-4 text-sm">
        <p className="font-bold text-red-400">Shop is closed right now</p>
        <p className="mt-1 text-gray-300">{status.message}</p>
        <p className="mt-1 text-gray-400">{HOURS_TEXT}</p>
        <p className="mt-2 text-gray-400">Your cart is saved. Please come back when we are open.</p>
      </div>
    );
  }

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

          <div className="flex gap-2">
            {(
              [
                ["upi", "Pay by UPI"],
                ["cod", "Cash on Delivery"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setMethod(key)}
                className={`flex-1 rounded border py-2 text-sm ${
                  method === key ? "border-orange-500 bg-orange-500 text-white" : "border-gray-500"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {err && <p className="text-sm text-red-400">{err}</p>}
          <button
            onClick={place}
            disabled={busy}
            className="w-full rounded bg-orange-500 py-2 text-white disabled:opacity-50"
          >
            {busy ? "Placing order..." : `Place order · ₹${total}`}
          </button>
        </div>
      )}
    </div>
  );
}