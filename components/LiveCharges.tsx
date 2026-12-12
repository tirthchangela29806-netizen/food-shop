"use client";

import { useFees } from "./useFees";

export default function LiveCharges() {
  const f = useFees();
  return (
    <ul className="list-disc space-y-1 pl-5">
      <li>
        Delivery is <b>free</b> on orders of ₹{f.freeMin} or more. Below that, a delivery charge of{" "}
        ₹{f.delivery} applies.
      </li>
      {f.shopLat !== null && (
        <li>
          There is no distance charge within {f.freeKm} km of the shop. Beyond that, the whole
          distance is charged at ₹{f.kmRate} per km (rounded up to the next full km).
        </li>
      )}
      {f.cod > 0 && <li>Cash on delivery has an extra charge of ₹{f.cod}. Paying by UPI avoids it.</li>}
    </ul>
  );
}