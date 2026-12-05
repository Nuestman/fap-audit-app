"use server";

import { eq } from "drizzle-orm";
import { refresh } from "next/cache";
import { z } from "zod";
import { db, schema } from "@/db";
import type { FapStaffModel } from "@/db/schema";
import { requireUser } from "@/lib/auth/session";
import { parsePeopleCsv, type PeopleCsvField, type PeopleCsvRow } from "@/lib/people/csv";
import { effectivePinStatus, pinStatusFromCsv, pinStatusFromExpiry } from "@/lib/people/pin-status";

const blank = (v: string | null | undefined) => {
  const t = v?.trim();
  return t ? t : null;
};

const SiteInput = z.object({
  name: z.string().trim().min(1),
  location: z.string().trim().nullable(),
  active: z.boolean(),
});

export async function saveSite(id: number, input: z.infer<typeof SiteInput>) {
  await requireUser();
  const d = SiteInput.parse(input);
  await db
    .update(schema.site)
    .set({ name: d.name, location: d.location || null, active: d.active })
    .where(eq(schema.site.id, z.number().int().positive().parse(id)));
}

const NewSite = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9]{2,10}$/, "Code must be 2–10 letters or digits"),
  name: z.string().trim().min(1, "Name is required"),
  location: z.string().trim().optional(),
});

export async function createSite(
  _prev: { error: string } | null,
  formData: FormData,
): Promise<{ error: string } | null> {
  await requireUser();
  const parsed = NewSite.safeParse({
    code: formData.get("code"),
    name: formData.get("name"),
    location: formData.get("location") || undefined,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  const inserted = await db
    .insert(schema.site)
    .values({ code: parsed.data.code, name: parsed.data.name, location: parsed.data.location ?? null })
    .onConflictDoNothing({ target: schema.site.code })
    .returning({ id: schema.site.id });
  if (inserted.length === 0) return { error: `A post with code ${parsed.data.code} already exists` };
  refresh();
  return null;
}

const optionalText = z.string().trim().nullable();

const AuditorInput = z.object({
  name: z.string().trim().min(1),
  organization: optionalText,
  jobTitle: optionalText,
  email: optionalText,
  phone: optionalText,
  employeeNumber: optionalText,
  active: z.boolean(),
});

const FapStaffInput = z.object({
  name: z.string().trim().min(1),
  organization: optionalText,
  jobTitle: optionalText,
  email: optionalText,
  phone: optionalText,
  employeeNumber: optionalText,
  mineAccessNumber: optionalText,
  qualification: optionalText,
  pinStatus: z.enum(["active", "expired", "unknown", "in_progress", "blocked", "suspended"]),
  pinExpiresOn: z.string().trim().nullable(),
  siteId: z.number().int().positive().nullable(),
  active: z.boolean(),
});

export async function saveAuditor(id: number, input: z.infer<typeof AuditorInput>) {
  await requireUser();
  const d = AuditorInput.parse(input);
  await db
    .update(schema.auditor)
    .set({
      name: d.name,
      organization: blank(d.organization),
      jobTitle: blank(d.jobTitle),
      email: blank(d.email),
      phone: blank(d.phone),
      employeeNumber: blank(d.employeeNumber),
      active: d.active,
    })
    .where(eq(schema.auditor.id, z.number().int().positive().parse(id)));
  refresh();
}

type CreateResult = { ok: true } | { error: string };

export async function createAuditor(
  _prev: CreateResult | null,
  formData: FormData,
): Promise<CreateResult> {
  await requireUser();
  const parsed = AuditorInput.omit({ active: true }).safeParse({
    name: formData.get("name"),
    organization: formData.get("organization") || null,
    jobTitle: formData.get("jobTitle") || null,
    email: formData.get("email") || null,
    phone: formData.get("phone") || null,
    employeeNumber: formData.get("employeeNumber") || null,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  const inserted = await db
    .insert(schema.auditor)
    .values({
      name: parsed.data.name,
      organization: blank(parsed.data.organization),
      jobTitle: blank(parsed.data.jobTitle),
      email: blank(parsed.data.email),
      phone: blank(parsed.data.phone),
      employeeNumber: blank(parsed.data.employeeNumber),
    })
    .onConflictDoNothing({ target: schema.auditor.name })
    .returning({ id: schema.auditor.id });
  if (inserted.length === 0) return { error: `"${parsed.data.name}" is already in the auditors list` };
  refresh();
  return { ok: true };
}

export async function saveFapStaff(id: number, input: z.infer<typeof FapStaffInput>) {
  await requireUser();
  const d = FapStaffInput.parse(input);
  const pinExpiresOn = blank(d.pinExpiresOn);
  await db
    .update(schema.fapStaff)
    .set({
      name: d.name,
      organization: blank(d.organization),
      jobTitle: blank(d.jobTitle),
      email: blank(d.email),
      phone: blank(d.phone),
      employeeNumber: blank(d.employeeNumber),
      mineAccessNumber: blank(d.mineAccessNumber),
      qualification: blank(d.qualification),
      pinExpiresOn,
      pinStatus: effectivePinStatus(d.pinStatus, pinExpiresOn),
      siteId: d.siteId,
      active: d.active,
    })
    .where(eq(schema.fapStaff.id, z.number().int().positive().parse(id)));
  refresh();
}

export async function createFapStaff(
  _prev: CreateResult | null,
  formData: FormData,
): Promise<CreateResult> {
  await requireUser();
  const siteRaw = String(formData.get("siteId") ?? "").trim();
  const parsed = FapStaffInput.omit({ active: true, pinStatus: true }).safeParse({
    name: formData.get("name"),
    organization: formData.get("organization") || null,
    jobTitle: formData.get("jobTitle") || null,
    email: formData.get("email") || null,
    phone: formData.get("phone") || null,
    employeeNumber: formData.get("employeeNumber") || null,
    mineAccessNumber: formData.get("mineAccessNumber") || null,
    qualification: formData.get("qualification") || null,
    pinExpiresOn: formData.get("pinExpiresOn") || null,
    siteId: siteRaw ? Number(siteRaw) : null,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  const pinExpiresOn = blank(parsed.data.pinExpiresOn);
  const pinStatus = effectivePinStatus(String(formData.get("pinStatus") ?? ""), pinExpiresOn);
  const inserted = await db
    .insert(schema.fapStaff)
    .values({
      name: parsed.data.name,
      organization: blank(parsed.data.organization),
      jobTitle: blank(parsed.data.jobTitle),
      email: blank(parsed.data.email),
      phone: blank(parsed.data.phone),
      employeeNumber: blank(parsed.data.employeeNumber),
      mineAccessNumber: blank(parsed.data.mineAccessNumber),
      qualification: blank(parsed.data.qualification),
      pinExpiresOn,
      pinStatus,
      siteId: parsed.data.siteId,
    })
    .onConflictDoNothing({ target: schema.fapStaff.name })
    .returning({ id: schema.fapStaff.id });
  if (inserted.length === 0) return { error: `"${parsed.data.name}" is already in the FAP staff list` };
  refresh();
  return { ok: true };
}

export type BulkUploadResult = {
  created: number;
  updated: number;
  errors: string[];
};

function cell(row: PeopleCsvRow, field: PeopleCsvField, columns: ReadonlySet<PeopleCsvField>) {
  if (!columns.has(field)) return undefined;
  const value = row.values[field]?.trim() ?? "";
  return value ? value : null;
}

function parseActive(raw: string | null | undefined): boolean | "invalid" {
  if (raw == null || raw === "") return true;
  const value = raw.trim().toLowerCase();
  if (["yes", "y", "true", "1", "active"].includes(value)) return true;
  if (["no", "n", "false", "0", "inactive"].includes(value)) return false;
  return "invalid";
}

export async function bulkUploadAuditors(csv: string): Promise<BulkUploadResult> {
  await requireUser();
  const parsed = parsePeopleCsv(csv);
  if (!parsed.ok) return { created: 0, updated: 0, errors: [parsed.error] };

  const existing = await db.select({ name: schema.auditor.name }).from(schema.auditor);
  const known = new Set(existing.map((row) => row.name));
  let created = 0;
  let updated = 0;
  const errors: string[] = [];

  for (const row of parsed.rows) {
    const name = row.values.name?.trim() ?? "";
    if (!name) {
      errors.push(`Line ${row.line}: name is required.`);
      continue;
    }
    const activeRaw = cell(row, "active", parsed.columns);
    const active = activeRaw === undefined ? undefined : parseActive(activeRaw);
    if (active === "invalid") {
      errors.push(`Line ${row.line}: active must be yes or no.`);
      continue;
    }
    const values = {
      name,
      ...(parsed.columns.has("organization") ? { organization: cell(row, "organization", parsed.columns) ?? null } : {}),
      ...(parsed.columns.has("jobTitle") ? { jobTitle: cell(row, "jobTitle", parsed.columns) ?? null } : {}),
      ...(parsed.columns.has("email") ? { email: cell(row, "email", parsed.columns) ?? null } : {}),
      ...(parsed.columns.has("phone") ? { phone: cell(row, "phone", parsed.columns) ?? null } : {}),
      ...(parsed.columns.has("employeeNumber")
        ? { employeeNumber: cell(row, "employeeNumber", parsed.columns) ?? null }
        : {}),
      ...(active === undefined ? {} : { active }),
    };
    if (known.has(name)) {
      await db.update(schema.auditor).set(values).where(eq(schema.auditor.name, name));
      updated++;
    } else {
      await db.insert(schema.auditor).values({ ...values, active: active ?? true });
      known.add(name);
      created++;
    }
  }

  if (created > 0 || updated > 0) refresh();
  return { created, updated, errors };
}

export async function bulkUploadFapStaff(csv: string): Promise<BulkUploadResult> {
  await requireUser();
  const parsed = parsePeopleCsv(csv);
  if (!parsed.ok) return { created: 0, updated: 0, errors: [parsed.error] };

  const [existing, sites] = await Promise.all([
    db.select({ name: schema.fapStaff.name, pinExpiresOn: schema.fapStaff.pinExpiresOn }).from(schema.fapStaff),
    db.select({ id: schema.site.id, code: schema.site.code }).from(schema.site),
  ]);
  const known = new Map(existing.map((row) => [row.name, row.pinExpiresOn]));
  const siteByCode = new Map(sites.map((site) => [site.code.toUpperCase(), site.id]));
  let created = 0;
  let updated = 0;
  const errors: string[] = [];

  for (const row of parsed.rows) {
    const name = row.values.name?.trim() ?? "";
    if (!name) {
      errors.push(`Line ${row.line}: name is required.`);
      continue;
    }
    const activeRaw = cell(row, "active", parsed.columns);
    const active = activeRaw === undefined ? undefined : parseActive(activeRaw);
    if (active === "invalid") {
      errors.push(`Line ${row.line}: active must be yes or no.`);
      continue;
    }
    const expiresRaw = cell(row, "pinExpiresOn", parsed.columns);
    if (expiresRaw && !/^\d{4}-\d{2}-\d{2}$/.test(expiresRaw)) {
      errors.push(`Line ${row.line}: pin expires must be YYYY-MM-DD.`);
      continue;
    }
    const statusRaw = cell(row, "pinStatus", parsed.columns);
    const statusChoice = statusRaw === undefined ? undefined : pinStatusFromCsv(statusRaw);
    if (statusChoice === "invalid") {
      errors.push(`Line ${row.line}: pin status must be in progress, blocked, or suspended.`);
      continue;
    }
    const siteRaw = cell(row, "siteCode", parsed.columns);
    let siteId: number | null | undefined;
    if (siteRaw !== undefined) {
      if (!siteRaw) {
        siteId = null;
      } else {
        const id = siteByCode.get(siteRaw.toUpperCase());
        if (!id) {
          errors.push(`Line ${row.line}: unknown post code "${siteRaw}".`);
          continue;
        }
        siteId = id;
      }
    }
    const expiresForStatus = expiresRaw !== undefined ? expiresRaw : known.get(name);
    const pinStatus = (() => {
      switch (statusChoice) {
        case undefined:
          return undefined;
        case "from-date":
          return pinStatusFromExpiry(expiresForStatus);
        case "in_progress":
        case "blocked":
        case "suspended":
          return statusChoice;
        default: {
          const unreachable: never = statusChoice;
          return unreachable;
        }
      }
    })();
    const values = {
      name,
      ...(parsed.columns.has("organization") ? { organization: cell(row, "organization", parsed.columns) ?? null } : {}),
      ...(parsed.columns.has("jobTitle") ? { jobTitle: cell(row, "jobTitle", parsed.columns) ?? null } : {}),
      ...(parsed.columns.has("email") ? { email: cell(row, "email", parsed.columns) ?? null } : {}),
      ...(parsed.columns.has("phone") ? { phone: cell(row, "phone", parsed.columns) ?? null } : {}),
      ...(parsed.columns.has("employeeNumber")
        ? { employeeNumber: cell(row, "employeeNumber", parsed.columns) ?? null }
        : {}),
      ...(parsed.columns.has("mineAccessNumber")
        ? { mineAccessNumber: cell(row, "mineAccessNumber", parsed.columns) ?? null }
        : {}),
      ...(parsed.columns.has("qualification")
        ? { qualification: cell(row, "qualification", parsed.columns) ?? null }
        : {}),
      ...(expiresRaw === undefined ? {} : { pinExpiresOn: expiresRaw }),
      ...(pinStatus === undefined ? {} : { pinStatus }),
      ...(siteId === undefined ? {} : { siteId }),
      ...(active === undefined ? {} : { active }),
    };
    if (known.has(name)) {
      await db.update(schema.fapStaff).set(values).where(eq(schema.fapStaff.name, name));
      if (expiresRaw !== undefined) known.set(name, expiresRaw);
      updated++;
    } else {
      await db.insert(schema.fapStaff).values({
        ...values,
        pinStatus: pinStatus ?? pinStatusFromExpiry(expiresRaw),
        active: active ?? true,
      });
      known.set(name, expiresRaw ?? null);
      created++;
    }
  }

  if (created > 0 || updated > 0) refresh();
  return { created, updated, errors };
}

export async function saveFapStaffModel(model: FapStaffModel) {
  await requireUser();
  const value = z.enum(["global", "site_assigned"]).parse(model);
  await db
    .insert(schema.appConfig)
    .values({ id: 1, fapStaffModel: value })
    .onConflictDoUpdate({
      target: schema.appConfig.id,
      set: { fapStaffModel: value, updatedAt: new Date() },
    });
  refresh();
}
