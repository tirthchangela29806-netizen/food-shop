"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "../../lib/supabase";

const field =
  "w-full rounded-xl border border-amber-200 bg-white px-3 py-2 text-ink outline-none placeholder:text-ink/40 focus:ring-2 focus:ring-saffron";

export default function ResetPassword() {
  const [ready, setReady] = useState<boolean | null>(null);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setReady(true);
    });
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) setReady(true);
      else setTimeout(() => setReady((r) => (r === null ? false : r)), 1500);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const save = async () => {
    setErr("");
    if (password.length < 6) {
      setErr("Password must be at least 6 characters.");
      return;
    }
    if (password !== confirm) {
      setErr("The two passwords do not match.");
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) setErr(error.message);
    else setDone(true);
  };

  if (ready === null) return <p className="p-8 text-center text-ink/60">Loading...</p>;

  return (
    <main className="mx-auto max-w-md px-4 py-8">
      <div className="rounded-2xl border border-amber-200 bg-white p-6 shadow-md">
        <h1 className="font-display text-3xl font-bold text-maroon">Set a new password</h1>

        {done ? (
          <div className="mt-4">
            <p className="font-medium text-leaf">Password changed ✓</p>
            <Link
              href="/account"
              className="mt-4 block rounded-full bg-maroon py-3 text-center font-semibold text-white"
            >
              Go to my account
            </Link>
          </div>
        ) : !ready ? (
          <div className="mt-4 text-sm">
            <p>This link is not valid or has expired.</p>
            <Link href="/account" className="mt-3 block text-maroon underline">
              Request a new reset link
            </Link>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="New password (at least 6 characters)"
              className={field}
            />
            <input
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="Type the new password again"
              className={field}
            />
            {err && <p className="text-sm text-red-600">{err}</p>}
            <button
              onClick={save}
              disabled={busy}
              className="w-full rounded-full bg-maroon py-3 font-semibold text-white disabled:opacity-50"
            >
              {busy ? "Saving..." : "Save new password"}
            </button>
          </div>
        )}
      </div>
    </main>
  );
}