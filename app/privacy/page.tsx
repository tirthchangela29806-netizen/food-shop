import Link from "next/link";
import { SHOP_NAME, CONTACT_EMAIL } from "../../lib/config";

export const metadata = { title: `Privacy Policy – ${SHOP_NAME}` };

export default function Privacy() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-8">
      <Link href="/" className="text-sm text-maroon underline">
        ← Back to shop
      </Link>
      <h1 className="mt-3 font-display text-3xl font-bold text-maroon">Privacy Policy</h1>
      <p className="mt-1 text-sm text-ink/60">Last updated: December 2026</p>

      <div className="mt-6 space-y-5 text-sm leading-relaxed">
        <section>
          <h2 className="font-semibold">Who we are</h2>
          <p>
            {SHOP_NAME} is a food shop that takes orders through this website. You can contact
            us at {CONTACT_EMAIL}.
          </p>
        </section>

        <section>
          <h2 className="font-semibold">What we collect</h2>
          <p>
            Your name, mobile number, delivery address,the delivery location you mark on the map, email address, and the details of the
            orders you place. If you log in with Google, we receive your name and email address
            from Google. We do not receive your Google password.
          </p>
        </section>

        <section>
          <h2 className="font-semibold">Why we collect it</h2>
          <p>
            To take and deliver your orders, to contact you about an order, to keep your account
            and order history, and to fill in your details at checkout next time.
          </p>
        </section>

        <section>
          <h2 className="font-semibold">Payments</h2>
          <p>
            UPI payments are made through your own UPI app directly to our account. We do not
            store your card or bank details. We store only the UPI reference number you type in,
            so we can confirm your payment.
          </p>
        </section>

        <section>
          <h2 className="font-semibold">Where your data is kept and who sees it</h2>
          <p>
            Your data is stored with trusted cloud services that run this website (hosting,
            database and email). We do not sell your data. Our staff see your name, phone number
            and address only to prepare and deliver your order. We may share information if the
            law requires it.
          </p>
        </section>

        <section>
          <h2 className="font-semibold">Your choices</h2>
          <p>
            You can change your saved details at any time in My account. To delete your account
            and data, email us at {CONTACT_EMAIL}.
          </p>
        </section>

        <section>
          <h2 className="font-semibold">Changes</h2>
          <p>We may update this policy. The latest version is always on this page.</p>
        </section>
      </div>
    </main>
  );
}