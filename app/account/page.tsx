"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "../../lib/supabase";

type OrderRow = {
  id: string;
  status: string;
  total: number;
  created_at: string;
  items: { name: string; size: string; qty: number }[];
};

type Mode = "login" | "signup" | "forgot";

const LABEL: Record<string, string> = {
  placed: "Placed",
  accepted: "Accepted",
  preparing: "Preparing",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  rejected: "Rejected",
};

const field =
  "w-full rounded-xl border border-amber-200 bg-white px-3 py-2 text-ink outline-none placeholder:text-ink/40 focus:ring-2 focus:ring-saffron";

export default function Account() {
  const [userId, setUserId] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [orders, setOrders] = useState<OrderRow[]>([]);

  const loadAccount = useCallback(async (uid: string, fallbackName: string) => {
    const { data: p } = await supabase
      .from("profiles")
      .select("name, phone, address")
      .eq("id", uid)
      .maybeSingle();
    setName(p?.name ?? fallbackName);
    if (p) {
      setPhone(p.phone ?? "");
      setAddress(p.address ?? "");
    }
    const { data: o } = await supabase
      .from("orders")
      .select("id, status, total, created_at, items")
      .eq("user_id", uid)
      .order("created_at", { ascending: false });
    setOrders((o as OrderRow[]) ?? []);
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      const u = data.session?.user;
      setUserId(u?.id ?? null);
      setReady(true);
      if (u) loadAccount(u.id, (u.user_metadata?.full_name as string | undefined) ?? "");
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setTimeout(() => {
        const u = session?.user;
        setUserId(u?.id ?? null);
        if (u) loadAccount(u.id, (u.user_metadata?.full_name as string | undefined) ?? "");
      }, 0);
    });
    return () => sub.subscription.unsubscribe();
  }, [loadAccount]);

  const switchMode = (m: Mode) => {
    setMode(m);
    setErr("");
    setMsg("");
  };

  const submit = async () => {
    setErr("");
    setMsg("");
    if (!email.trim() || password.length < 6) {
      setErr("Please enter your email and a password of at least 6 characters.");
      return;
    }
    if (mode === "signup") {
      if (!name.trim()) {
        setErr("Please enter your name.");
        return;
      }
      if (!/^[6-9]\d{9}$/.test(phone.trim())) {
        setErr("Please enter a valid 10-digit mobile number.");
        return;
      }
    }
    setBusy(true);
    if (mode === "signup") {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
      });
      if (error) {
        setErr(error.message);
      } else if (data.session && data.user) {
        await supabase.from("profiles").upsert({
          id: data.user.id,
          name: name.trim(),
          phone: phone.trim(),
        });
        setPassword("");
      } else {
        setMsg("Account created. Please check your email (and Spam folder) to confirm, then login.");
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) setErr(error.message);
      else setPassword("");
    }
    setBusy(false);
  };

  const googleLogin = async () => {
    setErr("");
    setMsg("");
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/account` },
    });
    if (error) setErr(error.message);
  };

  const sendReset = async () => {
    setErr("");
    setMsg("");
    if (!email.trim()) {
      setErr("Please enter your email.");
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setBusy(false);
    if (error) setErr(error.message);
    else setMsg("If this email has an account, we have sent a link to reset your password. Please check your Spam folder too.");
  };

  const saveProfile = async () => {
    if (!userId) return;
    setErr("");
    setMsg("");
    if (phone.trim() && !/^[6-9]\d{9}$/.test(phone.trim())) {
      setErr("Please enter a valid 10-digit mobile number.");
      return;
    }
    const { error } = await supabase.from("profiles").upsert({
      id: userId,
      name: name.trim(),
      phone: phone.trim(),
      address: address.trim(),
      updated_at: new Date().toISOString(),
    });
    if (error) setErr(error.message);
    else setMsg("Saved ✓");
  };

  const logout = async () => {
    await supabase.auth.signOut();
    setOrders([]);
    setName("");
    setPhone("");
    setAddress("");
    setMsg("");
    setErr("");
  };

  if (!ready) return <p className="p-8 text-center text-ink/60">Loading...</p>;

  return (
    <main className="mx-auto max-w-md px-4 py-8">
      <Link href="/" className="text-sm text-maroon underline">
        ← Back to shop
      </Link>

      {!userId ? (
        <div className="mt-4 rounded-2xl border border-amber-200 bg-white p-6 shadow-md">
          <h1 className="font-display text-3xl font-bold text-maroon">
            {mode === "login"
              ? "Welcome back"
              : mode === "signup"
                ? "Create your account"
                : "Reset your password"}
          </h1>
          <p className="mt-1 text-sm text-ink/60">
            {mode === "forgot"
              ? "We will email you a link to set a new password."
              : "Save your details and see your past orders."}
          </p>

          {mode !== "forgot" && (
            <>
              <div className="mt-4 flex gap-2">
                {(
                  [
                    ["login", "Login"],
                    ["signup", "Sign up"],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    onClick={() => switchMode(key)}
                    className={`flex-1 rounded-full border py-2 text-sm font-medium ${
                      mode === key
                        ? "border-saffron bg-saffron text-ink"
                        : "border-amber-200 bg-white text-ink/70"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <button
                onClick={googleLogin}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-full border border-amber-300 bg-white py-3 font-medium"
              >
                <span className="text-lg font-bold text-[#4285F4]">G</span> Continue with Google
              </button>
              <div className="my-4 flex items-center gap-3 text-xs text-ink/40">
                <span className="h-px flex-1 bg-amber-200" />
                or
                <span className="h-px flex-1 bg-amber-200" />
              </div>
            </>
          )}

          <div className="mt-4 space-y-3">
            {mode === "signup" && (
              <>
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
              </>
            )}
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email"
              type="email"
              className={field}
            />
            {mode !== "forgot" && (
              <input
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password (at least 6 characters)"
                type="password"
                className={field}
              />
            )}

            {mode === "login" && (
              <button
                onClick={() => switchMode("forgot")}
                className="text-sm text-maroon underline"
              >
                Forgot password?
              </button>
            )}

            {err && <p className="text-sm text-red-600">{err}</p>}
            {msg && <p className="text-sm text-leaf">{msg}</p>}

            {mode === "forgot" ? (
              <>
                <button
                  onClick={sendReset}
                  disabled={busy}
                  className="w-full rounded-full bg-maroon py-3 font-semibold text-white hover:bg-orange-700 disabled:opacity-50"
                >
                  {busy ? "Please wait..." : "Send reset link"}
                </button>
                <button
                  onClick={() => switchMode("login")}
                  className="w-full text-sm text-ink/60 underline"
                >
                  ← Back to login
                </button>
              </>
            ) : (
              <button
                onClick={submit}
                disabled={busy}
                className="w-full rounded-full bg-maroon py-3 font-semibold text-white hover:bg-orange-700 disabled:opacity-50"
              >
                {busy ? "Please wait..." : mode === "login" ? "Login" : "Create account"}
              </button>
            )}
          </div>
        </div>
      ) : (
        <>
          <Link
            href="/"
            className="mt-4 block rounded-full bg-saffron py-3 text-center font-semibold text-ink"
          >
            Continue to shop
          </Link>

          <div className="mt-4 rounded-2xl border border-amber-200 bg-white p-6 shadow-md">
            <h1 className="font-display text-3xl font-bold text-maroon">My account</h1>
            <p className="mt-1 text-sm text-ink/60">
              These details are filled in for you at checkout.
            </p>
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
                placeholder="Delivery address"
                rows={3}
                className={field}
              />
              {err && <p className="text-sm text-red-600">{err}</p>}
              {msg && <p className="text-sm text-leaf">{msg}</p>}
              <button
                onClick={saveProfile}
                className="w-full rounded-full bg-maroon py-3 font-semibold text-white hover:bg-orange-700"
              >
                Save details
              </button>
              <button
                onClick={logout}
                className="w-full rounded-full border border-amber-300 py-2 text-sm text-ink/70"
              >
                Logout
              </button>
            </div>
          </div>

          <h2 className="mb-3 mt-8 font-display text-2xl font-bold text-maroon">My orders</h2>
          {orders.length === 0 && <p className="text-sm text-ink/60">You have no orders yet.</p>}
          <div className="space-y-3">
            {orders.map((o) => (
              <div
                key={o.id}
                className="rounded-2xl border border-amber-100 bg-white p-4 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <p className="font-bold">#{o.id.slice(0, 8).toUpperCase()}</p>
                  <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
                    {LABEL[o.status] ?? o.status}
                  </span>
                </div>
                <p className="mt-1 text-xs text-ink/50">
                  {new Date(o.created_at).toLocaleString("en-IN")}
                </p>
                <p className="mt-2 text-sm text-ink/80">
                  {o.items.map((l) => `${l.qty}× ${l.name} (${l.size})`).join(", ")}
                </p>
                <div className="mt-3 flex items-center justify-between">
                  <p className="font-bold text-maroon">₹{o.total}</p>
                  <Link
                    href={`/track/${o.id}`}
                    className="rounded-full bg-saffron px-4 py-1 text-sm font-semibold text-ink"
                  >
                    Track
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </main>
  );
}