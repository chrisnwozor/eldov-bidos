// Date helpers. Business dates (expiry, due dates) are plain "YYYY-MM-DD" strings
// interpreted in the organisation's time zone (Nigeria by default).

export const APP_TIME_ZONE = process.env.APP_TIME_ZONE ?? "Africa/Lagos";

const DAY_MS = 24 * 60 * 60 * 1000;

/** Today's calendar date in the given time zone, as YYYY-MM-DD. */
export function todayIn(timeZone: string = APP_TIME_ZONE, now: Date = new Date()): string {
  return dateKeyIn(now, timeZone);
}

/** Calendar date (YYYY-MM-DD) of an instant, in the given time zone. */
export function dateKeyIn(instant: Date, timeZone: string = APP_TIME_ZONE): string {
  // en-CA formats as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(instant);
}

function parseDateKey(key: string): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
  if (!match) throw new Error(`Invalid date: ${key}`);
  return Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

/** Whole days from `from` to `to` (positive when `to` is later). */
export function daysBetween(from: string, to: string): number {
  return Math.round((parseDateKey(to) - parseDateKey(from)) / DAY_MS);
}

export function isDateKey(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(parseDateKey(value));
  return dateKeyIn(parsed, "UTC") === value;
}

export function formatDate(key: string | null | undefined): string {
  if (!key) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(parseDateKey(key)));
}

export function formatDateTime(value: Date | null | undefined, timeZone: string = APP_TIME_ZONE): string {
  if (!value) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone,
  }).format(value);
}

/** Converts a <input type="datetime-local"> value (local to the org time zone) to a Date. */
export function fromLocalDateTime(value: string, timeZone: string = APP_TIME_ZONE): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value);
  if (!match) throw new Error(`Invalid date-time: ${value}`);
  const [, y, mo, d, h, mi] = match.map(Number);
  const asUtc = Date.UTC(y, mo - 1, d, h, mi);
  // Work out the zone's offset at that moment and correct for it.
  const offset = zoneOffsetMs(new Date(asUtc), timeZone);
  return new Date(asUtc - offset);
}

/** Formats a Date for a <input type="datetime-local"> in the org time zone. */
export function toLocalDateTime(value: Date | null | undefined, timeZone: string = APP_TIME_ZONE): string {
  if (!value) return "";
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(value);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "00";
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}`;
}

function zoneOffsetMs(instant: Date, timeZone: string): number {
  const local = toLocalDateTime(instant, timeZone);
  const [datePart, timePart] = local.split("T");
  const [y, mo, d] = datePart.split("-").map(Number);
  const [h, mi] = timePart.split(":").map(Number);
  const asIfUtc = Date.UTC(y, mo - 1, d, h, mi);
  const truncated = Math.floor(instant.getTime() / 60000) * 60000;
  return asIfUtc - truncated;
}

/** Adds whole days to a YYYY-MM-DD key. */
export function addDays(key: string, days: number): string {
  const d = new Date(`${key}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
