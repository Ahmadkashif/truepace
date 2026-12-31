/** The firm's own clock. Moments are kept in UTC and shown in it. */
export const ZONES = [["America/New_York", "Eastern"], ["America/Chicago", "Central"], ["America/Denver", "Mountain"], ["America/Phoenix", "Arizona"], ["America/Los_Angeles", "Pacific"], ["America/Anchorage", "Alaska"], ["Pacific/Honolulu", "Hawaii"], ["America/Puerto_Rico", "Puerto Rico"]] as const;
let fixed: string | null = null;
/** The moment now. Only the sample sets it back. */
export const nowIso = () => fixed ?? new Date().toISOString();
export function atMoment<T>(moment: string, step: () => T): T { fixed = moment; try { return step(); } finally { fixed = null; } }
/** "2027-01-04T06:00" for the firm for a moment in UTC. */
export function local(utc: string | Date, zone: string): string {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date(utc)).map(x => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}
/** The UTC moment of a time for the firm. */
export function utc(stamp: string, zone: string): string {
  const want = Date.parse(`${stamp}:00Z`); let t = want;
  for (let i = 0; i < 3; i++) t += want - Date.parse(`${local(new Date(t), zone)}:00Z`);
  return new Date(t).toISOString();
}
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const parts = (s: string) => new Date(`${s.slice(0, 10)}T00:00:00Z`);
export const dayName = (s: string) => DAYS[parts(s).getUTCDay()];
/** "Mon, Jan 4" */
export const day = (s: string) => { const d = parts(s); return `${DAYS[d.getUTCDay()]}, ${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`; };
/** "6:00 AM" */
export const time = (s: string) => { const h = +s.slice(11, 13), m = s.slice(14, 16); return `${h % 12 || 12}:${m} ${h % 24 < 12 ? "AM" : "PM"}`; };
export const dayTime = (s: string) => `${day(s)}, ${time(s)}`;
/** "2 h 30 min" */
export const span = (min: number) => { const m = Math.round(min), h = Math.floor(m / 60); return h ? `${h.toLocaleString("en-US")} h${m % 60 ? ` ${m % 60} min` : ""}` : `${m} min`; };
/** "Jan 4, 2027" */
export const date = (s: string) => { const d = parts(s); return `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`; };
export const today = (zone: string) => local(nowIso(), zone).slice(0, 10);
export const addDays = (s: string, n: number) => { const d = parts(s); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
/** The Monday of a date's week. */
export const monday = (s: string) => addDays(s, -((parts(s).getUTCDay() + 6) % 7));
