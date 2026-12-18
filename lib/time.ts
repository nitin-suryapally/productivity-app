// Calendar days are represented as UTC-midnight Dates ("civil days"), so day maths
// never depends on the server's timezone. Only these helpers know about APP_TZ.
const DAY = 86_400_000;
export const tz = () => process.env.APP_TZ || "UTC";

const fmt = new Map<string, Intl.DateTimeFormat>();
function parts(instant: Date, zone: string) {
  if (!fmt.has(zone)) fmt.set(zone, new Intl.DateTimeFormat("en-US", {
    timeZone: zone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit",
  }));
  const p = Object.fromEntries(fmt.get(zone)!.formatToParts(instant).map((x) => [x.type, Number(x.value)]));
  return { y: p.year, m: p.month - 1, d: p.day, h: p.hour, min: p.minute, s: p.second };
}

/** Offset of `zone` from UTC at `instant`, in ms (IST = +19800000). */
export function tzOffset(instant: Date, zone = tz()) {
  const p = parts(instant, zone);
  return Date.UTC(p.y, p.m, p.d, p.h, p.min, p.s) - Math.floor(instant.getTime() / 1000) * 1000;
}

/** The local calendar day containing `instant`. */
export function civil(instant: Date, zone = tz()) {
  const p = parts(instant, zone);
  return new Date(Date.UTC(p.y, p.m, p.d));
}

/** The real instant for wall-clock time h:min on local `day`. */
export function fromCivil(day: Date, h = 0, min = 0, zone = tz()) {
  const wall = Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate(), h, min);
  const first = wall - tzOffset(new Date(wall), zone);
  return new Date(wall - tzOffset(new Date(first), zone)); // second pass settles DST edges
}

export function localHM(instant: Date, zone = tz()) {
  const p = parts(instant, zone);
  return { h: p.h, min: p.min };
}

export const addDays = (day: Date, n: number) => new Date(day.getTime() + n * DAY);
export const dayKey = (day: Date) => day.toISOString().slice(0, 10);
/** "2026-02-28" yes; "2026-02-31" no (JS would roll it over to 3 March). */
export function isRealDay(s: string) {
  const d = new Date(s + "T00:00:00Z"); // month 13 etc. give Invalid Date
  return /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(d.getTime()) && dayKey(d) === s;
}
export const daysBetween = (a: Date, b: Date) => Math.round((b.getTime() - a.getTime()) / DAY);

/** Monday of the local week containing `instant`. */
export function weekStart(instant: Date, zone = tz()) {
  const day = civil(instant, zone);
  return addDays(day, -((day.getUTCDay() + 6) % 7));
}

export function addMonths(day: Date, n: number, dom = day.getUTCDate()) {
  const y = day.getUTCFullYear(), m = day.getUTCMonth() + n;
  const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m, Math.min(dom, last)));
}
