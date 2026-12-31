/** Who works when: tasks that aren't nightly are spread over the week, then people are counted for the time window. */
import { type Group, GROUPS, type Line, perWeek, Wrong } from "./work.ts";
import { type Pace, paceOf } from "./pace.ts";

export interface Night { day: number; minutes: number; extra: { room: string; name: string; minutes: number }[] }
export interface Crew { nights: Night[]; /** the longest night */ most: number; people: number; /** hours for each person on the longest night, to the quarter hour */ shift: number; now: { room: string; name: string; minutes: number; often: Line["often"] }[] }
export const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
/** Usual days for a number of visits a week. */
export const USUAL_DAYS: Record<number, number[]> = { 1: [4], 2: [1, 4], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 3, 4], 6: [0, 1, 2, 3, 4, 5], 7: [0, 1, 2, 3, 4, 5, 6] };
function* choose(n: number, k: number, from = 0): Generator<number[]> { if (!k) { yield []; return; } for (let i = from; i <= n - k; i++) for (const r of choose(n, k - 1, i + 1)) yield [i, ...r]; }
const evenly = (c: number[], days: number[]) => c.reduce((t, a, i) => { const gap = (days[c[(i + 1) % c.length]] - days[a] + 7) % 7 || 7; return t + gap * gap; }, 0);
export function crew(ls: Line[], days: number[], window: number, pace?: Pace): Crew {
  if (!days.length) throw new Wrong("Choose the days you clean."); if (!(window > 0 && window <= 24)) throw new Wrong("How many hours may the crew be in the building?");
  const f = Object.fromEntries(GROUPS.map(g => [g, pace ? paceOf(pace, g) : 1])) as Record<Group, number>, n = days.length;
  const nights: Night[] = days.map(day => ({ day, minutes: 0, extra: [] })), some: { l: Line; m: number; k: number }[] = [], now: Crew["now"] = [];
  for (const l of ls) { const m = l.once * f[l.group], k = perWeek(l.often, n); if (l.often.per === "month" || l.often.per === "year") now.push({ room: l.room, name: l.name, minutes: m, often: l.often }); else if (k >= n) for (const d of nights) d.minutes += m; else some.push({ l, m, k }); }
  // longest first, each on the nights that keep the longest night short; among equals, the days that lie most evenly apart
  for (const { l, m, k } of some.sort((a, b) => b.m - a.m || a.l.name.localeCompare(b.l.name))) {
    let best: number[] = [], score = [Infinity, Infinity, Infinity];
    for (const c of choose(n, k)) { const s = [Math.max(...nights.map((d, i) => d.minutes + (c.includes(i) ? m : 0))), evenly(c, days), c.reduce((t, i) => t + nights[i].minutes, 0)]; if (s[0] < score[0] - 1e-6 || (s[0] < score[0] + 1e-6 && (s[1] < score[1] || (s[1] === score[1] && s[2] < score[2] - 1e-6)))) { best = c; score = s; } }
    for (const i of best) { nights[i].minutes += m; nights[i].extra.push({ room: l.room, name: l.name, minutes: m }); }
  }
  const most = Math.max(...nights.map(d => d.minutes)), people = most > 0 ? Math.max(1, Math.ceil(most / 60 / window - 1e-9)) : 0;
  return { nights, most, people, shift: people ? Math.ceil(most / 15 / people - 1e-9) / 4 : 0, now };
}
