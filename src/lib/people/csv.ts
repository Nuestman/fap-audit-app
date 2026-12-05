/** Parse a people-directory CSV (comma or semicolon, quoted cells, header row). */

export const PEOPLE_CSV_FIELDS = [
  "name",
  "organization",
  "jobTitle",
  "email",
  "phone",
  "employeeNumber",
  "mineAccessNumber",
  "qualification",
  "pinStatus",
  "pinExpiresOn",
  "siteCode",
  "active",
] as const;

export type PeopleCsvField = (typeof PEOPLE_CSV_FIELDS)[number];

export type PeopleCsvRow = {
  line: number;
  values: Partial<Record<PeopleCsvField, string>>;
};

export type PeopleCsv =
  | { ok: true; columns: ReadonlySet<PeopleCsvField>; rows: PeopleCsvRow[] }
  | { ok: false; error: string };

const HEADER_ALIASES: Record<string, PeopleCsvField> = {
  name: "name",
  organisation: "organization",
  organization: "organization",
  "job title": "jobTitle",
  email: "email",
  phone: "phone",
  "employee number": "employeeNumber",
  "mine access number": "mineAccessNumber",
  "mine access": "mineAccessNumber",
  "access number": "mineAccessNumber",
  qualification: "qualification",
  "pin status": "pinStatus",
  "pin expires": "pinExpiresOn",
  "pin expires on": "pinExpiresOn",
  site: "siteCode",
  "site code": "siteCode",
  fap: "siteCode",
  "assigned fap": "siteCode",
  "fap code": "siteCode",
  active: "active",
};

const MAX_ROWS = 500;

function normHeader(value: string): string {
  return value.trim().toLowerCase().replace(/[_-]+/g, " ").replace(/\s+/g, " ");
}

function detectDelimiter(headerLine: string): "," | ";" {
  const commas = headerLine.match(/,/g)?.length ?? 0;
  const semis = headerLine.match(/;/g)?.length ?? 0;
  return semis > commas ? ";" : ",";
}

function parseGrid(text: string, delimiter: "," | ";"): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const src = text.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");

  for (let i = 0; i < src.length; i++) {
    const char = src[i];
    if (quoted) {
      if (char === '"') {
        if (src[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          quoted = false;
        }
      } else {
        cell += char;
      }
      continue;
    }
    if (char === '"') {
      quoted = true;
    } else if (char === delimiter) {
      row.push(cell);
      cell = "";
    } else if (char === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += char;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

export function parsePeopleCsv(text: string): PeopleCsv {
  const trimmed = text.trim();
  if (!trimmed) return { ok: false, error: "The file is empty." };

  const firstLine = trimmed.split(/\r?\n/, 1)[0] ?? "";
  const grid = parseGrid(trimmed, detectDelimiter(firstLine));
  const header = grid[0];
  if (!header) return { ok: false, error: "The file is empty." };

  const columns = new Set<PeopleCsvField>();
  const indexes: { index: number; field: PeopleCsvField }[] = [];
  for (let i = 0; i < header.length; i++) {
    const field = HEADER_ALIASES[normHeader(header[i] ?? "")];
    if (!field || columns.has(field)) continue;
    columns.add(field);
    indexes.push({ index: i, field });
  }
  if (!columns.has("name")) {
    return { ok: false, error: "The CSV needs a header row with a name column." };
  }

  const rows: PeopleCsvRow[] = [];
  for (let r = 1; r < grid.length; r++) {
    const cells = grid[r] ?? [];
    if (cells.every((cell) => !cell.trim())) continue;
    const values: PeopleCsvRow["values"] = {};
    for (const { index, field } of indexes) {
      values[field] = (cells[index] ?? "").trim();
    }
    rows.push({ line: r + 1, values });
  }

  if (rows.length === 0) return { ok: false, error: "The CSV has a header but no people." };
  if (rows.length > MAX_ROWS) {
    return { ok: false, error: `Upload at most ${MAX_ROWS} people at a time.` };
  }
  return { ok: true, columns, rows };
}
