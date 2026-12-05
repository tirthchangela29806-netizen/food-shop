// ✏️ Change the hours here if they ever change (24-hour numbers)
export const HOURS = {
  weekday: { open: 9, close: 21 }, // Monday to Saturday: 9 AM - 9 PM
  sunday: { open: 9, close: 15 }, // Sunday: 9 AM - 3 PM
};

export const HOURS_TEXT = "Hours: Mon–Sat 9 AM – 9 PM · Sunday 9 AM – 3 PM";

const label = (h: number) => `${h % 12 === 0 ? 12 : h % 12}:00 ${h < 12 ? "AM" : "PM"}`;

export function shopStatus(now: Date = new Date()) {
  // Always use Indian time, whatever the customer's phone says
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    weekday: "short",
    hour: "numeric",
    minute: "numeric",
    hour12: false,
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";

  const isSunday = get("weekday") === "Sun";
  const hour = Number(get("hour")) % 24;
  const minutes = hour * 60 + Number(get("minute"));
  const today = isSunday ? HOURS.sunday : HOURS.weekday;

  const open = minutes >= today.open * 60 && minutes < today.close * 60;

  let message: string;
  if (open) message = `Open until ${label(today.close)} today.`;
  else if (minutes < today.open * 60) message = `Opens today at ${label(today.open)}.`;
  else message = `Opens tomorrow at ${label(HOURS.weekday.open)}.`;

  return { open, message };
}