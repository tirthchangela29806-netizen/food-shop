import Link from "next/link";
import {
  SHOP_NAME,
  CONTACT_EMAIL,
  CLAIM_WINDOW_TEXT,
  REFUND_TIME_TEXT,
} from "../../lib/config";

export const metadata = { title: `Refund Policy – ${SHOP_NAME}` };

export default function Refund() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-8">
      <Link href="/" className="text-sm text-maroon underline">
        ← Back to shop
      </Link>
      <h1 className="mt-3 font-display text-4xl text-maroon">Refund Policy</h1>

      <div className="mt-6 space-y-5 text-sm leading-relaxed">
        <section>
          <h2 className="font-semibold">If something is wrong with your order</h2>
          <p>
            If you receive a wrong item, a damaged packet, or an item that is not up to our
            quality, please contact us {CLAIM_WINDOW_TEXT} with your order number and a clear
            photo. We will replace the item or refund the amount.
          </p>
        </section>

        <section>
          <h2 className="font-semibold">How refunds are made</h2>
          <p>
            Approved refunds are sent back by UPI or to the original payment method within{" "}
            {REFUND_TIME_TEXT}. For cash on delivery orders, we will arrange a replacement or a UPI
            refund.
          </p>
        </section>

        <section>
          <h2 className="font-semibold">Cancelling an order</h2>
          <p>
            You can cancel before we start preparing your order. Please contact us as early as
            possible. Once preparation or delivery has started, we may not be able to cancel it.
          </p>
        </section>

        <section>
          <h2 className="font-semibold">What we cannot refund</h2>
          <p>
            We cannot refund an order because of a wrong address or an unreachable phone number
            given at checkout, or if the food is opened and used and there is no quality problem.
          </p>
        </section>

        <section>
          <h2 className="font-semibold">Contact us</h2>
          <p>
            Write to{" "}
            <a href={`mailto:${CONTACT_EMAIL}`} className="underline">
              {CONTACT_EMAIL}
            </a>{" "}
            and we will help you quickly.
          </p>
        </section>
      </div>
    </main>
  );
}