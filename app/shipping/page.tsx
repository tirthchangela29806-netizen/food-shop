import Link from "next/link";
import {
  SHOP_NAME,
  CONTACT_EMAIL,
  DELIVERY_AREA_TEXT,
  DELIVERY_TIME_TEXT,
} from "../../lib/config";
import { HOURS_TEXT } from "../../lib/hours";
import LiveCharges from "../../components/LiveCharges";

export const metadata = { title: `Shipping Policy – ${SHOP_NAME}` };

export default function Shipping() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-8">
      <Link href="/" className="text-sm text-maroon underline">
        ← Back to shop
      </Link>
      <h1 className="mt-3 font-display text-4xl text-maroon">Shipping Policy</h1>

      <div className="mt-6 space-y-5 text-sm leading-relaxed">
        <section>
          <h2 className="font-semibold">Where we deliver</h2>
          <p>{DELIVERY_AREA_TEXT}</p>
        </section>

        <section>
          <h2 className="font-semibold">Order timings</h2>
          <p>You can place orders during our shop hours. {HOURS_TEXT}</p>
        </section>

        <section>
          <h2 className="font-semibold">Delivery time</h2>
          <p>{DELIVERY_TIME_TEXT}</p>
        </section>

        <section>
          <h2 className="font-semibold">Delivery charges</h2>
          <LiveCharges />
          <p className="mt-2">
            The exact amount is always shown in your cart before you place the order.
          </p>
        </section>

        <section>
          <h2 className="font-semibold">Tracking</h2>
          <p>
            After you order, you get a tracking page that shows when your order is accepted,
            prepared and out for delivery.
          </p>
        </section>

        <section>
          <h2 className="font-semibold">Questions</h2>
          <p>
            Write to us at{" "}
            <a href={`mailto:${CONTACT_EMAIL}`} className="underline">
              {CONTACT_EMAIL}
            </a>
            .
          </p>
        </section>
      </div>
    </main>
  );
}