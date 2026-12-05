import { eq } from "drizzle-orm";
import { Resend } from "resend";
import { db, schema } from "@/db";
import { logoUrl } from "@/lib/email/brand";
import { PinReminderEmail, pinReminderSubject, pinReminderText } from "@/lib/email/pin-reminder-email";
import {
  accraTodayIso,
  isDeliverableEmail,
  pinReminderDue,
  pinRenewedForYear,
} from "@/lib/people/pin-reminders";

export type PinReminderRun = {
  due: boolean;
  year: number | null;
  slot: 21 | 14 | 7 | null;
  daysLeft: number | null;
  sent: number;
  skippedRenewed: number;
  skippedNoEmail: number;
  alreadySent: number;
  failed: number;
};

function firstName(name: string): string {
  const first = name.trim().split(/\s+/)[0];
  return first || "there";
}

function resendClient(): Resend {
  const key = process.env.RESEND_API_KEY?.trim();
  if (!key) throw new Error("RESEND_API_KEY is not set");
  return new Resend(key);
}

function fromAddress(): string {
  const from = process.env.RESEND_FROM_EMAIL?.trim();
  if (!from) throw new Error("RESEND_FROM_EMAIL is not set");
  return from;
}

export async function sendDuePinReminders(now = new Date()): Promise<PinReminderRun> {
  const due = pinReminderDue(accraTodayIso(now));
  if (!due) {
    return {
      due: false,
      year: null,
      slot: null,
      daysLeft: null,
      sent: 0,
      skippedRenewed: 0,
      skippedNoEmail: 0,
      alreadySent: 0,
      failed: 0,
    };
  }

  const staff = await db
    .select({
      id: schema.fapStaff.id,
      name: schema.fapStaff.name,
      email: schema.fapStaff.email,
      pinExpiresOn: schema.fapStaff.pinExpiresOn,
      active: schema.fapStaff.active,
    })
    .from(schema.fapStaff);

  const resend = resendClient();
  const from = fromAddress();
  const mark = logoUrl();
  let sent = 0;
  let skippedRenewed = 0;
  let skippedNoEmail = 0;
  let alreadySent = 0;
  let failed = 0;

  for (const person of staff) {
    if (!person.active) continue;
    if (pinRenewedForYear(person.pinExpiresOn, due.year)) {
      skippedRenewed += 1;
      continue;
    }
    if (!isDeliverableEmail(person.email)) {
      skippedNoEmail += 1;
      continue;
    }

    const claimed = await db
      .insert(schema.pinReminder)
      .values({
        staffId: person.id,
        expiryYear: due.year,
        daysBefore: due.slot,
        sentTo: person.email.trim(),
      })
      .onConflictDoNothing()
      .returning({ id: schema.pinReminder.id });
    if (claimed.length === 0) {
      alreadySent += 1;
      continue;
    }

    const props = {
      firstName: firstName(person.name),
      daysLeft: due.daysLeft,
      slot: due.slot,
      year: due.year,
      logoUrl: mark,
    };
    const { error } = await resend.emails.send({
      from,
      to: person.email.trim(),
      subject: pinReminderSubject(due.daysLeft, due.year),
      react: PinReminderEmail(props),
      text: pinReminderText(props),
    });
    if (error) {
      await db.delete(schema.pinReminder).where(eq(schema.pinReminder.id, claimed[0].id));
      failed += 1;
      continue;
    }
    sent += 1;
  }

  return {
    due: true,
    year: due.year,
    slot: due.slot,
    daysLeft: due.daysLeft,
    sent,
    skippedRenewed,
    skippedNoEmail,
    alreadySent,
    failed,
  };
}
