import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatPercent(value: number | null): string {
  return value === null ? "–" : `${Math.round(value * 100)}%`;
}

export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return "–";
  const d = typeof value === "string" ? new Date(`${value.slice(0, 10)}T00:00:00`) : value;
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

const TITLE_MINOR = new Set([
  "a",
  "an",
  "the",
  "and",
  "or",
  "nor",
  "but",
  "of",
  "in",
  "on",
  "to",
  "for",
  "by",
  "at",
  "as",
  "with",
  "from",
]);

function titleSegment(segment: string): string {
  if (/^[A-Z0-9]{2,}([./-][A-Z0-9]+)*$/.test(segment)) return segment;
  const lower = segment.toLowerCase();
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}

function titleWord(word: string, edge: boolean): string {
  const match = /^([^A-Za-z0-9]*)(.*?)([^A-Za-z0-9]*)$/.exec(word);
  if (!match) return word;
  const [, lead, core, tail] = match;
  if (!core) return word;
  if (!edge && TITLE_MINOR.has(core.toLowerCase())) return `${lead}${core.toLowerCase()}${tail}`;
  const titled = core
    .split(/([/-])/)
    .map((part) => (part === "/" || part === "-" ? part : titleSegment(part)))
    .join("");
  return `${lead}${titled}${tail}`;
}

/** Title case for labels, headings, columns, and buttons. Keeps short words lowercase. */
export function toTitleCase(value: string): string {
  const words = value.split(/(\s+)/);
  const indexes = words.flatMap((word, index) => (word.trim() ? [index] : []));
  const first = indexes[0];
  const last = indexes[indexes.length - 1];
  return words
    .map((word, index) => (word.trim() ? titleWord(word, index === first || index === last) : word))
    .join("");
}
