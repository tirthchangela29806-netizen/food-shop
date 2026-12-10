import { NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { createClient } from "@supabase/supabase-js";
import { SHOP_NAME, SITE_URL } from "../../../lib/config";

type Line = { name: string; size: string; qty: number; price: number };

export async function POST(req: Request) {
  let orderId: unknown;
  try {
    ({ orderId } = await req.json());
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  if (typeof orderId !== "string" || !/^[0-9a-f-]{36}$/i.test(orderId)) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD;
  if (!url || !key || !user || !pass) {
    return NextResponse.json({ ok: false, error: "Email alerts are not set up" }, { status: 500 });
  }

  const admin = createClient(url, key);

  // Claim the order: only the first request can switch notified from false to true
  const { data: order } = await admin
    .from("orders")
    .update({ notified: true })
    .eq("id", orderId)
    .eq("notified", false)
    .select("*")
    .maybeSingle();

  if (!order) return NextResponse.json({ ok: true, skipped: true });

  // Ignore old orders
  if (Date.now() - new Date(order.created_at).getTime() > 15 * 60 * 1000) {
    return NextResponse.json({ ok: true, skipped: true });
  }

  const shortId = String(order.id).slice(0, 8).toUpperCase();
  const items = (order.items as Line[])
    .map((l) => `${l.qty} x ${l.name} (${l.size}) - Rs ${l.price * l.qty}`)
    .join("\n");
  const pay =
    order.payment_method === "upi"
      ? "UPI (check your bank app, then tap Mark as paid)"
      : "Cash on Delivery";

  const text = [
    `New order #${shortId}`,
    "",
    `Customer: ${order.customer_name}`,
    `Phone: ${order.phone}`,
    `Address: ${order.address}`,
    "",
    items,
    "",
    `Items: Rs ${order.subtotal ?? order.total}`,
    `Delivery charge: Rs ${order.delivery_fee ?? 0}`,
    `COD charge: Rs ${order.cod_fee ?? 0}`,
    `Coupon: ${order.coupon_code ?? "none"} (-Rs ${order.discount ?? 0})`,
    `Distance: ${order.distance_km ?? "-"} km (charge Rs ${order.distance_fee ?? 0})`,
    order.dest_lat != null
      ? `Directions: https://www.google.com/maps/dir/?api=1&destination=${order.dest_lat},${order.dest_lng}`
      : "",
    `Total: Rs ${order.total}`,
    `Payment: ${pay}`,
    "",
    `Open your orders: ${SITE_URL}/admin`,
  ].join("\n");

  try {
    const transporter = nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      auth: { user, pass },
    });
    await transporter.sendMail({
      from: `"${SHOP_NAME}" <${user}>`,
      to: user,
      subject: `New order #${shortId} - Rs ${order.total}`,
      text,
    });
    return NextResponse.json({ ok: true });
  } catch {
    await admin.from("orders").update({ notified: false }).eq("id", orderId);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}