import type { PinStatus } from "@/db/schema";

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export const MANUAL_PIN_STATUSES = ["in_progress", "blocked", "suspended"] as const;
export type ManualPinStatus = (typeof MANUAL_PIN_STATUSES)[number];
export type DatePinStatus = "active" | "expired" | "unknown";

/** Calendar date on this machine, so a PIN that expires today is still active. */
function localTodayIso(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

/** Active through the expiry date, expired after it, unknown when the date is missing. */
export function pinStatusFromExpiry(expiresOn: string | null | undefined): DatePinStatus {
  const value = expiresOn?.slice(0, 10) ?? "";
  if (!ISO_DATE.test(value)) return "unknown";
  return value < localTodayIso() ? "expired" : "active";
}

export function manualPinStatus(value: string | null | undefined): ManualPinStatus | null {
  if (value === "in_progress" || value === "blocked" || value === "suspended") return value;
  return null;
}

/** A chosen status overrides the date. Otherwise the expiry date decides. */
export function effectivePinStatus(
  stored: string | null | undefined,
  expiresOn: string | null | undefined,
): PinStatus {
  return manualPinStatus(stored) ?? pinStatusFromExpiry(expiresOn);
}

/** Blank, or an old date status, means follow the expiry date. */
export function pinStatusFromCsv(raw: string | null | undefined): ManualPinStatus | "from-date" | "invalid" {
  const key = (raw ?? "")
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ");
  if (!key || key === "active" || key === "expired" || key === "unknown" || key === "from expiry date") {
    return "from-date";
  }
  if (key === "blocked") return "blocked";
  if (key === "suspended") return "suspended";
  if (key === "in progress") return "in_progress";
  return "invalid";
}
