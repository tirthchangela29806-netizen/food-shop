"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import { supabase } from "../lib/supabase";
import { HOURS_TEXT } from "../lib/hours";
import { UPI_ID, SHOP_NAME } from "../lib/config";
import { useShopStatus } from "./useShopStatus";
import { useFees, calcFees, distanceKm, type Fees, type LatLng } from "./useFees";
import CouponBox, { type AppliedCoupon } from "./CouponBox";
import LocationPicker from "./LocationPicker";

type Line = { id: string; name: string; size: string; qty: number; price: number };
type Method = "upi" | "cod";

const field =
  "w-full rounded-xl border border-amber-200 bg-white px-3 py-2 text-ink outline-none placeholder:text-ink/40 focus:ring-2 focus:ring-saffron";

function Summary({
  subtotal,
  method,
  fees,
  discountPct,
  km,
}: {
  subtotal: number;
  method: Method;
  fees: Fees;
  discountPct: number;
  km: number | null;
}) {
  const { delivery, cod, discount, distance, total } = calcFees(
    subtotal,
    method,
    fees,
    discountPct,
    km
  );
  const remaining = Math.max(0, fees.freeMin - subtotal);
  const needsPin = fees.shopLat !== null && km === null;
  return (
    <div>
      <div className="space-y-1 text-sm">
        <p className="flex justify-between">
          <span>Items</span>
          <span>₹{subtotal}</span>
        </p>
        {discount > 0 && (
          <p className="flex justify-between text-leaf">
            <span>Coupon discount ({discountPct}%)</span>
            <span>−₹{discount}</span>
          </p>
        )}
        <p className="flex justify-between">
          <span>Delivery</span>
          {delivery === 0 ? (
            <span className="font-semibold text-leaf">FREE</span>
          ) : (
            <span>₹{delivery}</span>
          )}
        </p>
        {km !== null && (
          <p className="flex justify-between">
            <span>
              Distance ({km} km{distance > 0 ? ` → ${Math.ceil(km)} km × ₹${fees.kmRate}` : ""})
            </span>
            {distance > 0 ? (
              <span>₹{distance}</span>
            ) : (
              <span className="font-semibold text-leaf">No charge</span>
            )}
          </p>
        )}
        {method === "cod" && cod > 0 && (
          <p className="flex justify-between">
            <span>Cash on delivery charge</span>
            <span>₹{cod}</span>
          </p>
        )}
        <p className="flex justify-between border-t border-amber-200 pt-2 text-lg font-bold">
          <span>Total</span>
          <span className="text-maroon">₹{total}</span>
        </p>
      </div>
      {needsPin && (
        <p className="mt-2 rounded-xl bg-amber-50 p-2 text-xs text-ink/80">
          📍 Mark your delivery location to see the distance charge (no charge within{" "}
          {fees.freeKm} km, then ₹{fees.kmRate} per km).
        </p>
      )}
      {remaining > 0 && (
        <p className="mt-2 rounded-xl bg-amber-50 p-2 text-xs text-ink/80">
          🚚 Add ₹{remaining} more to get free delivery
        </p>
      )}
      {method === "upi" && fees.cod > 0 && (
        <p className="mt-2 text-xs text-ink/60">
          Pay by UPI to avoid the ₹{fees.cod} cash on delivery charge.
        </p>
      )}
    </div>
  );
}

export default function Checkout({
  lines,
  total,
  onDone,
}: {
  lines: Line[];
  total: number; // items total (before coupon, delivery, distance and COD charges)
  onDone: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [pos, setPos] = useState<LatLng | null>(null);
  const [method, setMethod] = useState<Method>("upi");
  const [coupon, setCoupon] = useState<AppliedCoupon | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [placed, setPlaced] = useState<{ id: string; total: number; method: Method } | null>(null);
  const [ref, setRef] = useState("");
  const [refSent, setRefSent] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const status = useShopStatus();
  const fees = useFees();

  useEffect(() => {
    const loadProfile = async () => {
      const { data: s } = await supabase.auth.getSession();
      const user = s.session?.user;
      setAuthReady(true);
      if (!user) return;
      setUserId(user.id);
      const { data: p } = await supabase
        .from("profiles")
        .select("name, phone, address, lat, lng")
        .eq("id", user.id)
        .maybeSingle();
      setName(p?.name ?? (user.user_metadata?.full_name as string | undefined) ?? "");
      if (p) {
        setPhone(p.phone ?? "");
        setAddress(p.address ?? "");
        if (p.lat !== null && p.lat !== undefined && p.lng !== null && p.lng !== undefined) {
          setPos({ lat: Number(p.lat), lng: Number(p.lng) });
        }
      }
    };
    loadProfile();
  }, []);

  const discountPct = coupon && total >= coupon.min ? coupon.pct : 0;
  const km = pos ? distanceKm(fees, pos) : null;
  const grand = calcFees(total, method, fees, discountPct, km).total;
  const locationRequired = fees.shopLat !== null && fees.shopLng !== null;

  const place = async () => {
    if (!userId) {
      setErr("Please login first.");
      return;
    }
    if (status && !status.open) {
      setErr("Sorry, the shop is closed right now. " + status.message + " " + HOURS_TEXT);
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
    if (locationRequired && !pos) {
      setErr("Please mark your delivery location on the map.");
      return;
    }
    if (km !== null && fees.maxKm > 0 && km > fees.maxKm) {
      setErr(`Sorry, we deliver only within ${fees.maxKm} km of the shop.`);
      return;
    }
    if (coupon && total < coupon.min) {
      setErr(
        `Coupon ${coupon.code} needs a cart of at least ₹${coupon.min}. Please add more items or remove it.`
      );
      return;
    }
    setBusy(true);
    setErr("");
    const id = crypto.randomUUID();
    const { data, error } = await supabase
      .from("orders")
      .insert({
        id,
        user_id: userId,
        customer_name: name.trim(),
        phone: phone.trim(),
        address: address.trim(),
        dest_lat: pos ? pos.lat : null,
        dest_lng: pos ? pos.lng : null,
        items: lines,
        total: grand,
        payment_method: method,
        payment_status: "pending",
        coupon_code: coupon?.code ?? null,
      })
      .select("total")
      .single();
    setBusy(false);
    if (error || !data) {
      const m = error?.message ?? "Please try again.";
      if (/coupon/i.test(m)) setCoupon(null);
      setErr("Could not place order: " + m);
      return;
    }
    await supabase.from("profiles").upsert({
      id: userId,
      name: name.trim(),
      phone: phone.trim(),
      address: address.trim(),
      lat: pos ? pos.lat : null,
      lng: pos ? pos.lng : null,
      updated_at: new Date().toISOString(),
    });
    // Email alert to the shop (runs quietly in the background)
    fetch("/api/notify-order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId: id }),
    }).catch(() => {});
    // Use the total calculated by the database, so the QR always matches
    setPlaced({ id, total: Number(data.total), method });
    setCoupon(null);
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
      <div className="mt-4 rounded-2xl border border-leaf/40 bg-green-50 p-4">
        <p className="text-lg font-bold text-leaf">✅ Order placed!</p>
        <p className="mt-1 text-sm">
          Order number: <b>{shortId}</b>
        </p>

        {placed.method === "upi" && (
          <div className="mt-4 rounded-xl border border-amber-200 bg-white p-3">
            <p className="font-semibold">Pay ₹{placed.total} by UPI</p>
            <div className="my-3 flex justify-center rounded-xl border border-amber-100 bg-white p-3">
              <QRCodeSVG value={upiLink} size={170} />
            </div>
            <a
              href={upiLink}
              className="block rounded-full bg-leaf py-2 text-center font-medium text-white"
            >
              Pay now (opens UPI app)
            </a>
            <p className="mt-2 text-center text-xs text-ink/60">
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
                  className={field}
                />
                {err && <p className="text-sm text-red-600">{err}</p>}
                <button
                  onClick={sendRef}
                  className="w-full rounded-full bg-maroon py-2 font-medium text-white"
                >
                  I have paid
                </button>
              </div>
            ) : (
              <p className="mt-3 text-sm font-medium text-leaf">
                Thank you! We will confirm your payment shortly.
              </p>
            )}
          </div>
        )}

        {placed.method === "cod" && (
          <p className="mt-2 text-sm text-ink/70">
            Payment: Cash on Delivery. Please keep ₹{placed.total} ready.
          </p>
        )}

        <Link
          href={`/track/${placed.id}`}
          className="mt-4 block rounded-full bg-saffron py-2 text-center font-semibold text-ink"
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
          className="mt-3 w-full rounded-full border border-maroon/30 py-2 text-sm text-maroon"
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
      <div className="mt-4 rounded-2xl border border-red-300 bg-red-50 p-4 text-sm">
        <p className="font-bold text-red-700">Shop is closed right now</p>
        <p className="mt-1">{status.message}</p>
        <p className="mt-1 text-ink/60">{HOURS_TEXT}</p>
        <p className="mt-2 text-ink/60">Your cart is saved. Please come back when we are open.</p>
      </div>
    );
  }

  // Not logged in
  if (authReady && !userId) {
    return (
      <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm">
        <Summary subtotal={total} method="upi" fees={fees} discountPct={0} km={null} />
        <p className="mt-4 font-semibold">Please login to place your order</p>
        <p className="mt-1 text-ink/70">
          Your cart is saved. Login or create a free account, then come back and checkout.
        </p>
        <Link
          href="/account"
          className="mt-3 block rounded-full bg-maroon py-3 text-center font-semibold text-white hover:bg-orange-700"
        >
          Login / Sign up
        </Link>
      </div>
    );
  }

  return (
    <div className="mt-4 border-t border-amber-200 pt-4">
      <div className="mb-3">
        <CouponBox applied={coupon} onApply={setCoupon} subtotal={total} />
      </div>

      <Summary subtotal={total} method={method} fees={fees} discountPct={discountPct} km={km} />

      {!open ? (
        <button
          onClick={() => setOpen(true)}
          className="mt-4 w-full rounded-full bg-maroon py-3 font-semibold text-white transition hover:bg-orange-700"
        >
          Checkout
        </button>
      ) : (
        <div className="mt-4 space-y-3">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
            className={field}
          />
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Mobile number (10 digits)"
            inputMode="numeric"
            maxLength={10}
            className={field}
          />
          <textarea
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Full delivery address (house, building, landmark)"
            rows={3}
            className={field}
          />

          {fees.loaded && fees.shopLat !== null && fees.shopLng !== null && (
            <div className="rounded-xl border border-amber-200 p-3">
              <p className="mb-2 text-sm font-semibold">📍 Mark your delivery location</p>
              <LocationPicker
                value={pos}
                onChange={setPos}
                shop={{ lat: fees.shopLat, lng: fees.shopLng }}
                circleKm={fees.freeKm / fees.roadFactor}
              />
              <p className="mt-2 text-xs text-ink/60">
                🏪 = our shop. Inside the orange circle there is no distance charge. Beyond{" "}
                {fees.freeKm} km it is ₹{fees.kmRate} per km of the whole distance (rounded up).
              </p>
              {km !== null && (
                <p className="mt-1 text-sm">
                  Distance: <b>{km} km</b>
                </p>
              )}
            </div>
          )}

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
                className={`flex-1 rounded-full border py-2 text-sm font-medium ${
                  method === key
                    ? "border-saffron bg-saffron text-ink"
                    : "border-amber-200 bg-white text-ink/70"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {err && <p className="text-sm text-red-600">{err}</p>}
          <button
            onClick={place}
            disabled={busy}
            className="w-full rounded-full bg-maroon py-3 font-semibold text-white disabled:opacity-50"
          >
            {busy ? "Placing order..." : `Place order · ₹${grand}`}
          </button>
        </div>
      )}
    </div>
  );
}