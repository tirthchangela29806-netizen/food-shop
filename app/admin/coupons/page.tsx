"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "../../../lib/supabase";

type Coupon = {
  code: string;
  percent: number;
  active: boolean;
  max_uses: number | null;
  used: number;
  expires_on: string | null;
  min_cart: number;
};

const field =
  "w-full rounded-xl border border-amber-200 bg-white px-3 py-2 text-sm outline-none placeholder:text-ink/40 focus:ring-2 focus:ring-saffron";

// Easy-to-read letters and numbers (no 0/O or 1/I)
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function randomCode() {
  const bytes = new Uint32Array(6);
  crypto.getRandomValues(bytes);
  return "SAVE" + Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join("");
}

const showDate = (d: string) => d.split("-").reverse().join("/");

export default function Coupons() {
  const [isOwner, setIsOwner] = useState<boolean | null>(null);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [today, setToday] = useState("");
  const [code, setCode] = useState("");
  const [percent, setPercent] = useState("10");
  const [maxUses, setMaxUses] = useState("");
  const [expires, setExpires] = useState("");
  const [minCart, setMinCart] = useState("");
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    setToday(new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }));
    const { data } = await supabase
      .from("coupons")
      .select("code, percent, active, max_uses, used, expires_on, min_cart")
      .order("created_at", { ascending: false });
    setCoupons((data as Coupon[]) ?? []);
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      if (!data.session) {
        setIsOwner(false);
        return;
      }
      const { data: owner } = await supabase.rpc("is_owner");
      setIsOwner(!!owner);
    });
  }, []);

  useEffect(() => {
    if (isOwner) load();
  }, [isOwner, load]);

  const create = async () => {
    setMsg("");
    const c = code.trim().toUpperCase();
    const p = Number(percent);
    const m = maxUses.trim() === "" ? null : Number(maxUses);
    const mc = minCart.trim() === "" ? 0 : Number(minCart);
    if (!/^[A-Z0-9-]{3,20}$/.test(c)) {
      setMsg("The code needs 3 to 20 letters or numbers. Tap Generate for a random one.");
      return;
    }
    if (!Number.isInteger(p) || p < 1 || p > 90) {
      setMsg("Discount must be a whole number from 1 to 90.");
      return;
    }
    if (m !== null && (!Number.isInteger(m) || m < 1)) {
      setMsg("Maximum uses must be a whole number, or leave it empty for unlimited.");
      return;
    }
    if (Number.isNaN(mc) || mc < 0) {
      setMsg("Minimum cart must be a number (or leave it empty).");
      return;
    }
    if (expires && today && expires < today) {
      setMsg("The expiry date cannot be in the past.");
      return;
    }
    const { error } = await supabase.from("coupons").insert({
      code: c,
      percent: p,
      max_uses: m,
      min_cart: mc,
      expires_on: expires || null,
      active: true,
    });
    if (error) {
      setMsg(error.code === "23505" ? "This code already exists." : error.message);
      return;
    }
    setCode("");
    setMaxUses("");
    setExpires("");
    setMinCart("");
    setMsg(`Coupon ${c} created ✓`);
    load();
  };

  const toggle = async (c: Coupon) => {
    const { error } = await supabase
      .from("coupons")
      .update({ active: !c.active })
      .eq("code", c.code);
    setMsg(error ? error.message : `${c.code} is now ${c.active ? "OFF" : "ON"}`);
    load();
  };

  const destroy = async (c: Coupon) => {
    if (!confirm(`Delete coupon ${c.code}? Customers will not be able to use it.`)) return;
    const { error } = await supabase.from("coupons").delete().eq("code", c.code);
    setMsg(error ? error.message : `${c.code} deleted ✓`);
    load();
  };

  const copy = async (c: Coupon) => {
    try {
      await navigator.clipboard.writeText(c.code);
      setMsg(`${c.code} copied ✓`);
    } catch {
      setMsg("Could not copy. Please select the code and copy it.");
    }
  };

  if (isOwner === null) return <p className="p-8 text-center text-ink/60">Loading...</p>;
  if (!isOwner)
    return (
      <p className="p-8 text-center">
        Please{" "}
        <Link href="/admin" className="text-saffron-dark underline">
          log in as the owner
        </Link>{" "}
        first.
      </p>
    );

  return (
    <main className="mx-auto max-w-3xl px-4 py-6">
      <h1 className="font-display text-2xl font-bold text-maroon">Coupons</h1>
      <p className="mt-1 text-sm text-ink/60">
        The discount is taken off the items total. Delivery and COD charges are not discounted.
      </p>

      {msg && (
        <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm">
          {msg}
        </p>
      )}

      <div className="mt-5 rounded-2xl border border-saffron bg-white p-5 shadow-sm">
        <h2 className="mb-3 font-bold">Create a coupon</h2>
        <div className="flex gap-2">
          <input
            className={`${field} uppercase`}
            placeholder="Code, e.g. DIWALI10"
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
          <button
            onClick={() => setCode(randomCode())}
            className="shrink-0 rounded-full border border-saffron bg-amber-50 px-4 text-sm font-medium"
          >
            Generate
          </button>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <label className="text-xs text-ink/60">
            Discount (%)
            <input
              className={`${field} mt-1`}
              inputMode="numeric"
              value={percent}
              onChange={(e) => setPercent(e.target.value)}
            />
          </label>
          <label className="text-xs text-ink/60">
            Maximum uses (empty = unlimited)
            <input
              className={`${field} mt-1`}
              inputMode="numeric"
              value={maxUses}
              placeholder="e.g. 1"
              onChange={(e) => setMaxUses(e.target.value)}
            />
          </label>
          <label className="text-xs text-ink/60">
            Minimum cart ₹ (empty = none)
            <input
              className={`${field} mt-1`}
              inputMode="numeric"
              value={minCart}
              placeholder="e.g. 300"
              onChange={(e) => setMinCart(e.target.value)}
            />
          </label>
          <label className="text-xs text-ink/60">
            Valid until (empty = no expiry)
            <input
              type="date"
              className={`${field} mt-1`}
              value={expires}
              min={today || undefined}
              onChange={(e) => setExpires(e.target.value)}
            />
          </label>
        </div>
        <button
          onClick={create}
          className="mt-4 rounded-full bg-maroon px-6 py-2 font-medium text-white hover:bg-orange-700"
        >
          Create coupon
        </button>
      </div>

      <h2 className="mb-3 mt-8 font-display text-xl font-bold text-maroon">
        Your coupons ({coupons.length})
      </h2>
      {coupons.length === 0 && <p className="text-sm text-ink/60">No coupons yet.</p>}

      <div className="space-y-3">
        {coupons.map((c) => {
          const full = c.max_uses !== null && c.used >= c.max_uses;
          const expired = !!c.expires_on && !!today && c.expires_on < today;
          const working = c.active && !full && !expired;
          return (
            <div
              key={c.code}
              className={`rounded-2xl border p-4 shadow-sm ${
                working ? "border-green-300 bg-white" : "border-amber-100 bg-gray-50"
              }`}
            >
              <div className="flex items-center justify-between">
                <p className="font-mono text-xl font-bold tracking-wider">{c.code}</p>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    expired || full
                      ? "bg-amber-100 text-amber-800"
                      : c.active
                        ? "bg-green-100 text-green-700"
                        : "bg-gray-200 text-gray-600"
                  }`}
                >
                  {expired ? "EXPIRED" : full ? "FULLY USED" : c.active ? "ON" : "OFF"}
                </span>
              </div>
              <p className="mt-1 text-sm text-ink/70">
                {c.percent}% off
                {Number(c.min_cart) > 0 ? ` · minimum cart ₹${c.min_cart}` : ""}
                {c.expires_on ? ` · valid until ${showDate(c.expires_on)}` : " · no expiry"}
                {` · used ${c.used}`}
                {c.max_uses !== null ? ` of ${c.max_uses}` : " times"}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  onClick={() => toggle(c)}
                  className="rounded-full border border-maroon/40 px-4 py-1.5 text-sm font-medium text-maroon"
                >
                  {c.active ? "Switch OFF" : "Switch ON"}
                </button>
                <button
                  onClick={() => copy(c)}
                  className="rounded-full border border-amber-300 px-4 py-1.5 text-sm"
                >
                  Copy code
                </button>
                <button onClick={() => destroy(c)} className="ml-auto text-sm text-red-600">
                  Delete
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </main>
  );
}