import Link from "next/link";
import { PageHeader } from "@/components/ui";
import { logoUrl } from "@/lib/email/brand";
import { PinReminderCard } from "@/lib/email/pin-reminder-email";
import type { PinReminderSlot } from "@/lib/people/pin-reminders";

const SLOTS = [21, 14, 7] as const;

function slotFromQuery(value: string | undefined): PinReminderSlot {
  if (value === "14") return 14;
  if (value === "7") return 7;
  return 21;
}

export default async function PinReminderPreviewPage({
  searchParams,
}: PageProps<"/settings/pin-reminders">) {
  const query = await searchParams;
  const slot = slotFromQuery(typeof query.days === "string" ? query.days : undefined);

  return (
    <div className="space-y-4">
      <PageHeader
        title="PIN Reminder Preview"
        description="These go out 21, 14, and 7 days before 31 December, until the expiry date is moved past that day."
        breadcrumb={
          <Link href="/settings" className="hover:text-slate-800 hover:underline">
            Settings
          </Link>
        }
        actions={
          <div className="flex gap-2">
            {SLOTS.map((days) => (
              <Link
                key={days}
                href={`/settings/pin-reminders?days=${days}`}
                className={
                  days === slot
                    ? "rounded-lg bg-brand px-3 py-1.5 text-sm font-medium text-white"
                    : "rounded-lg bg-white px-3 py-1.5 text-sm font-medium text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50"
                }
              >
                {days} Days
              </Link>
            ))}
          </div>
        }
      />
      <div className="overflow-hidden rounded-xl bg-[#f6f7f9] px-3 py-8 ring-1 ring-slate-200">
        <PinReminderCard
          firstName="Ama"
          daysLeft={slot}
          slot={slot}
          year={new Date().getFullYear()}
          logoUrl={logoUrl()}
        />
      </div>
    </div>
  );
}
