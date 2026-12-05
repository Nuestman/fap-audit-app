# Changelog

All notable changes to the FAP Audit app are recorded here.
Format loosely follows [Keep a Changelog](https://keepachangelog.com/). Version numbers follow [SemVer](https://semver.org/).

## [1.1.0] — 2026-12-05

### Added
- FAP staff **mine access number** on the settings table, add/edit forms, and staff CSV. Migration `0006_mine_access_number`. Auditors are unchanged.
- **Bulk CSV upload** for Auditors and FAP staff. An exact trimmed name updates that person; a new name is inserted. Columns missing from the file are left as they are. Empty cells clear that column.
- Sign-off pickers: **Lead Auditor** from the auditors directory, and **First Aid Post / Clinic Lead** from FAP staff (site-filtered when the staff model is site-assigned).
- PIN validity from the expiry date: **Active** through that calendar day, **Expired** after it, **Unknown** when the date is blank or not `YYYY-MM-DD`. Comparison uses the local calendar date, so a PIN that expires today is still active.
- Manual PIN status **In Progress**, **Blocked**, or **Suspended**. Choosing one overrides the date; **From Expiry Date** leaves the date in charge. Migration `0007_pin_status_hold`.
- **PIN reminder emails** via Resend, 21, 14, and 7 days before 31 December. A person is skipped once their expiry date is after that 31 December, and each window is sent only once (`0008_pin_reminder`). The note points to CPD courses on WCEA (`https://cpd.wcea.education/`) and renewal on the NMC portal (`https://nmc.gov.gh/license-renewal/`). Preview at `/settings/pin-reminders`. Vercel cron runs the job daily at 08:00 Ghana time (`CRON_SECRET`).

### Changed
- Labels, table columns, headings, and buttons use title case across the app and in Excel and Word export headers. Protocol criterion sentences, help text, and CSV header names are unchanged.
- Next.js **16.5.0** (`eslint-config-next` matched). Dependency overrides pin `minimatch` ≥11.0.10 and `cross-spawn` ≥7.1.2.

### Ops
- Migrations `0006`–`0008` applied on Neon **dev** and production **main**.

## [1.0.6] — 2026-11-10

### Added
- Excel export **Findings** sheet: side-by-side Response / Finding / Classification for every post, covering checklist criteria plus H1 / H2 / H3 slots, with Cross-site theme helpers (formula-linked to post sheets).

### Changed
- **Actions** tracker is audit-scoped at `/audits/[auditId]/actions` (tab after Findings). Removed from the global header nav. Legacy `/actions` redirects to the latest audit.
- Audit and post **tab bars** stay sticky under the app header; titles and breadcrumbs scroll away.
- `NavTabs` active matching is path-segment aware so Details no longer highlights section D.

### Docs
- Build plan / dashboard-metrics updated for audit-scoped Actions and the Findings export sheet.
- Curated offline workbook archive under `tools/workbook/` with blank **FAP Audit Workbook v1.xlsx** (no note-seeded drafts).

## [1.0.5] — 2026-11-04

### Changed
- Replaced native browser `confirm()` dialogs with on-brand **Confirm** / **Dialog** UI (`ConfirmProvider`, `useConfirm`) for delete/remove flows (extra findings, good practices, photos, profile avatar).
- Shared `Dialog` now backs Settings people editors and the **Previous values** history modal (same look as confirms).

### Docs
- Build plan notes UI primitives under `src/components/ui/` (button, dialog, confirm) instead of a single barrel file only.

## [1.0.4] — 2026-11-02

### Fixed
- ESLint `set-state-in-effect` on the Previous values control — use the `hasHistory` prop directly instead of syncing it in `useEffect`.
- Dependabot / `npm audit` **minimatch** moderate DoS (GHSA-g3hv-75wg-m249): pin `minimatch` ≥11.0.1 via `package.json` overrides (eslint + exceljs transitive trees). Audit reports **0 vulnerabilities**.

## [1.0.3] — 2026-10-31

### Added
- Append-only **change history** (`change_event` / migration `0005`): every persisted edit to checklist responses, H1/H3, corrective actions, post details/conclusion, good practices, and table entries is logged with actor, from/to field values, and source (`ui` / `import`).
- System **Change history** page at `/history` (user-menu link after Changelog), filterable by entity and actor. Not included in Excel/Word exports.
- Per-item **Previous values** control on criterion and H1/H3 cards when history exists (modal, not tooltip).

### Docs
- README / build-plan / dashboard-metrics updated for `/history`, `0005_change_event`, and how the trail relates to live metrics.

## [1.0.2] — 2026-10-31

### Added
- Dashboard panels for **Minor NCs** and **OFIs** alongside Major NCs, each with a link to the filtered Findings view.
- Aggregated **Findings** page (`/audits/[auditId]/findings`) with filters for post, classification, risk, and source, plus quick classification chips. New audit nav tab.
- [`docs/dashboard-metrics.md`](docs/dashboard-metrics.md) — how compliance, completion, classification, risk, Major/Minor/OFI lists, and cross-site themes are computed.

### Changed
- Finding list UI shared between dashboard panels and the Findings page (`FindingList`).

### Notes
- H1 **Linked criterion / reference** is free text (`extra_finding.linked_ref`), not a protocol FK. Existing unlinked H1 rows on Neon **dev** and **main** were backfilled with ISO / related-criterion references (ops data, not a migration).

## [1.0.1] — 2026-10-31

### Fixed
- Production brand colors (`bg-brand`, `text-brand-accent`, etc.) were missing from the built CSS, so primary buttons rendered as white-on-white. Wired the official Tailwind v4 PostCSS plugin, safelisted brand utilities, and dropped the custom Turbopack CSS loader override.
- Empty audits list now also shows a **New audit** CTA (header action was already present but invisible without brand styles).

## [1.0.0] — 2026-10-30

First production release for live FAP / ambulance audits on `audit.mineaidhms.com`.

### Added
- Public **landing page** at `/` (white app-style header, product preview). Signed-in home is `/audits`.
- **Profile** page (`/profile`): edit display name, job title, organisation, phone; upload or remove profile picture (Postgres `user_profile`).
- Migration `0003_user_profile` (profile extras keyed by Neon Auth user id).
- Migration `0004_staff_on_duty` (`audit_post.nurse_in_charge` → `staff_on_duty`).
- Header **user badge** dropdown (avatar or initials, Profile, Settings, Changelog, Sign out).
- MineAid brand mark in the shell; GitHub Actions **CI** (lint / typecheck / build) and **Branch sync** (block PRs into `main` that are behind `main`).
- `docs/git-workflow.md` — `main` / `development` branching and how to stay up to date.

### Changed
- Post visit field renamed **Nurse-in-charge** → **Staff on duty** (person at the post during the visit, not a fixed ward-manager role). Labels updated in UI, Excel/Word export, workbook builder, and protocol notes.
- Auth redirects: sign-in/up → `/audits`; sign-out → landing `/`. Middleware protects app routes only so `/` stays public.
- Neon Auth trusted domains include `https://audit.mineaidhms.com` (ops; see 0.3.2 note).

## [0.3.2] — 2026-10-30

### Fixed
- Resolved Dependabot / `npm audit` findings by pinning nested transitive deps via `package.json` overrides (`better-auth` / `@better-auth/drizzle-adapter` ≥1.7.14, `zod` ≥4.6.7, `uuid` ≥11.1.1, `esbuild` ≥0.25, `@react-email/render` ≥2.2.0). Audit now reports **0 vulnerabilities**.
- Custom domain `https://audit.mineaidhms.com` caused Neon Auth **invalid origin** after Vercel redirect (not CORS). Fixed by adding that origin to Neon Auth **trusted domains** on the production `main` branch (alongside `https://fap-audit-app.vercel.app`). No app code change required for the whitelist; future custom/preview hosts need the same Neon Auth step.

## [0.3.1] — 2026-10-30

### Changed
- Settings **Auditors** and **FAP staff** use a compact table list; add/edit opens a modal instead of inline forms.
- Build plan and README brought up to date with people directories, Neon branch setup, and Drizzle migrations.

### Fixed
- Ensured `0002_people_fields` is recorded in Drizzle’s migration journal on both Neon **main** and **dev** (schema already matched).

## [0.3.0] — 2026-10-30

### Added
- Richer **Auditors** directory: organisation, job title, optional email, phone, employee number.
- Richer **FAP staff** directory: organisation, job title, qualification, PIN status and expiry, optional contact fields, optional FAP assignment.
- **FAP staff model** setting: *Global* (default) vs *Site-assigned* (staff on duty and post action owners filter by assigned FAP).
- Picker labels show `Name — Job title (Org)`.
- App version in the shell footer, with a **Changelog** page (`/changelog`).

### Fixed
- **Other…** on person pickers now opens the free-text field (previously snapped back to blank).
- Settings crash from exporting Zod schemas from a `"use server"` module.
- Missing people-field columns on the local/dev database after migration bookkeeping drift.

## [0.2.0] — 2026-10-30

### Added
- **Auditors** and **FAP staff** directories in Settings (CRUD, active flag), mirroring First aid posts.
- Shared **PersonPicker** (single + multi + Other) for lead auditor, audit team, staff on duty, and action owners.
- Action owners draw from auditors and FAP staff together.

### Changed
- Cleared draft **classifications** in the database (actions left intact) so the team can rate findings together.
- Cleared action **owners** so people can be assigned from the new directories.
- Rebuilt the workbook **Note Mapping** sheet from corrected post sheets (ODD, STP, KMS, GCS).

## [0.1.0] — 2026-10-28

### Added
- Next.js app with Neon Postgres (Drizzle), Neon Auth, and `ALLOWED_EMAILS` sign-up allow-list.
- Protocol v1 seed, four sites (ODD, STP, KMS, GCS), Q4 2026 audit shell.
- Section A–G checklist forms with autosave, conditional finding/action fields, filters.
- Supplementary tables (A2, B2, D2, E2, G2), H1–H3, I1–I4, photo upload (stored as Postgres bytea).
- Dashboard: compliance heatmap, classification/risk charts, Major NCs, cross-site themes.
- Action tracker with owner/status/overdue filters and close-out evidence.
- Excel workbook export/import (merge without duplicates) and Word report draft.
- Settings for First aid posts and protocol version listing.
- Production deploy to Vercel (`fap-audit-app.vercel.app`) with Neon main; local/preview on Neon `dev`.

[1.1.0]: https://github.com/Nuestman/fap-audit-app/compare/v1.0.6...v1.1.0
[1.0.6]: https://github.com/Nuestman/fap-audit-app/compare/v1.0.5...v1.0.6
[1.0.5]: https://github.com/Nuestman/fap-audit-app/compare/v1.0.4...v1.0.5
[1.0.4]: https://github.com/Nuestman/fap-audit-app/compare/v1.0.3...v1.0.4
[1.0.3]: https://github.com/Nuestman/fap-audit-app/compare/v1.0.2...v1.0.3
[1.0.2]: https://github.com/Nuestman/fap-audit-app/compare/v1.0.1...v1.0.2
[1.0.1]: https://github.com/Nuestman/fap-audit-app/compare/v1.0.0...v1.0.1
[1.0.0]: https://github.com/Nuestman/fap-audit-app/compare/v0.3.2...v1.0.0
[0.3.2]: https://github.com/Nuestman/fap-audit-app/compare/v0.3.1...v0.3.2
[0.3.1]: https://github.com/Nuestman/fap-audit-app/compare/v0.3.0...v0.3.1
[0.3.0]: https://github.com/Nuestman/fap-audit-app/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/Nuestman/fap-audit-app/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/Nuestman/fap-audit-app/releases/tag/v0.1.0
