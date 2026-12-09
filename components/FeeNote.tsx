"use client";

import { useFees } from "./useFees";

export default function FeeNote() {
  const f = useFees();
  return (
    <div className="mx-auto mt-4 max-w-xl px-4">
      <p className="rounded-2xl bg-amber-50 px-4 py-2 text-center text-sm text-ink/80">
        🚚 <b>Free home delivery</b> on orders of ₹{f.freeMin} or more · otherwise ₹{f.delivery}{" "}
        delivery charge
        {f.cod > 0 && <> · ₹{f.cod} extra for cash on delivery</>}
      </p>
    </div>
  );
}