import Link from "next/link";
import { SHOP_NAME, CONTACT_EMAIL } from "../../lib/config";
import { HOURS_TEXT } from "../../lib/hours";

export const metadata = { title: `Terms of Service – ${SHOP_NAME}` };

export default function Terms() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-8">
      <Link href="/" className="text-sm text-maroon underline">
        ← Back to shop
      </Link>
      <h1 className="mt-3 font-display text-3xl font-bold text-maroon">Terms of Service</h1>
      <p className="mt-1 text-sm text-ink/60">Last updated: December 2026</p>

      <div className="mt-6 space-y-5 text-sm leading-relaxed">
        <section>
          <h2 className="font-semibold">Ordering</h2>
          <p>
            You can place orders on this website during our shop hours. {HOURS_TEXT}. An order is
            confirmed only when we accept it. We may decline an order, for example if an item is
            unavailable.
          </p>
        </section>

        <section>
          <h2 className="font-semibold">Prices and payment</h2>
          <p>
            Prices are shown in Indian rupees. Delivery charges and a cash on delivery charge may
            apply. The exact amounts are shown at checkout before you place your order. You can pay
            by UPI or by cash on delivery. A UPI order is processed after we confirm the payment in
            our account. You can pay by UPI or by cash on delivery. A UPI
            order is processed after we confirm the payment in our account.
          </p>
        </section>

        <section>
          <h2 className="font-semibold">Delivery and changes</h2>
          <p>
            Please give a correct address and phone number. To change or cancel an order, contact
            us as early as possible at {CONTACT_EMAIL}.
          </p>
        </section>

        <section>
          <h2 className="font-semibold">Your account</h2>
          <p>
            Please keep your login details private. See our{" "}
            <Link href="/privacy" className="text-maroon underline">
              Privacy Policy
            </Link>{" "}
            for how we use your information.
          </p>
        </section>
      </div>
    </main>
  );
}