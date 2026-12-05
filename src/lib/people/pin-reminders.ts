/** NMC PINs expire on 31 December. Reminders cover the 21-, 14-, and 7-day windows. */

export const PIN_REMINDER_SLOTS = [21, 14, 7] as const;
export type PinReminderSlot = (typeof PIN_REMINDER_SLOTS)[number];

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Calendar date in Ghana, where the PIN year ends on 31 December. */
export function accraTodayIso(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Accra",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function daysBetween(fromIso: string, toIso: string): number {
  const from = Date.parse(`${fromIso}T00:00:00Z`);
  const to = Date.parse(`${toIso}T00:00:00Z`);
  return Math.round((to - from) / 86_400_000);
}

export type PinReminderDue = {
  year: number;
  expiryOn: string;
  daysLeft: number;
  slot: PinReminderSlot;
};

/**
 * Which reminder is due today.
 * Each slot stays open until the next one, so a missed morning still sends once.
 */
export function pinReminderDue(todayIso: string): PinReminderDue | null {
  if (!ISO_DATE.test(todayIso)) return null;
  const year = Number(todayIso.slice(0, 4));
  const expiryOn = `${year}-12-31`;
  const daysLeft = daysBetween(todayIso, expiryOn);
  const slot = reminderSlot(daysLeft);
  if (!slot) return null;
  return { year, expiryOn, daysLeft, slot };
}

function reminderSlot(daysLeft: number): PinReminderSlot | null {
  if (daysLeft <= 21 && daysLeft >= 15) return 21;
  if (daysLeft <= 14 && daysLeft >= 8) return 14;
  if (daysLeft <= 7 && daysLeft >= 1) return 7;
  return null;
}

/** Renewed or activated once the stored expiry is after this 31 December. */
export function pinRenewedForYear(pinExpiresOn: string | null | undefined, year: number): boolean {
  const value = pinExpiresOn?.slice(0, 10) ?? "";
  if (!ISO_DATE.test(value)) return false;
  return value > `${year}-12-31`;
}

export function isDeliverableEmail(email: string | null | undefined): email is string {
  const value = email?.trim() ?? "";
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}
