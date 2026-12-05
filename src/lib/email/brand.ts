export const EMAIL_BRAND = {
  navy: "#142f5c",
  accent: "#f6621e",
  ink: "#0f172a",
  muted: "#64748b",
  line: "#e2e8f0",
  canvas: "#f6f7f9",
  white: "#ffffff",
  header: "#eef0f3",
  black: "#0b0d12",
} as const;

export const NMC_RENEWAL_URL = "https://nmc.gov.gh/license-renewal/";
export const WCEA_COURSES_URL = "https://cpd.wcea.education/";

export function emailOrigin(): string {
  if (process.env.VERCEL_ENV === "production") return "https://audit.mineaidhms.com";
  const configured = process.env.APP_URL?.trim();
  if (configured) return configured.replace(/\/$/, "");
  return "http://localhost:3000";
}

export function logoUrl(): string {
  return `${emailOrigin()}/logos/mineaid-hms-logo-full.png`;
}

/** 31 Dec 2026, matching the rest of the app. */
export function formatExpiryDate(year: number): string {
  return `31 Dec ${year}`;
}
