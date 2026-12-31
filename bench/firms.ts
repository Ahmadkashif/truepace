/**
 * Made-up cleaning firms and the hours their jobs "really" take. No open data has hours for each building, so the size of
 * the differences comes from a public study: California Janitor Workload Study, 2025, table 5.3.1.B. In common areas 18
 * samples were on average 37 percent faster than the standard time and 23 were 65 percent slower. On a log scale that is a
 * spread of about 0.5 for one kind of work in one place. The study can't say how much of it belongs to the firm (which can
 * be learned) and how much to the building (which can't), so we test three splits that all add up to about 0.5.
 * The hours are made with rules the program doesn't know: heavy tails, large buildings a little faster, work nobody listed,
 * and time sheets in quarter hours.
 */
import { type Building, type EachDo, GROUPS, type Group, KINDS, type Kind, lines, load, type Load, type Room, total, usual } from "../src/engine/work.ts";
export const WORLDS = { "mostly the firm": [0.3, 0.33, 0.22], "even": [0.2, 0.25, 0.38], "mostly the building": [0.1, 0.15, 0.46] } as const;
export type World = keyof typeof WORLDS;
export function dice(seed: number) {
  let a = seed >>> 0; const u = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const z = () => Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(2 * Math.PI * u());
  /** heavy tails: Student's t with 5 degrees of freedom, scaled to a spread of 1 */
  const t = () => { const c = Math.hypot(z(), z(), z(), z(), z()) / Math.sqrt(5); return (z() / c) * Math.sqrt(3 / 5); };
  return { u, z, t, int: (lo: number, hi: number) => lo + Math.floor(u() * (hi - lo + 1)), one: <T>(l: readonly T[]) => l[Math.floor(u() * l.length)] };
}
type Dice = ReturnType<typeof dice>;
export interface Job { b: Building; base: Load; sqft: number; took: number; nights: number }
export interface Firm { jobs: Job[]; next: Job }

function building(d: Dice): Building {
  const size = Math.exp(Math.log(2500) + d.u() * Math.log(24)), nights = d.one([1, 2, 3, 5, 5, 5, 6]), rooms: Room[] = [], hardy = d.u();
  const add = (kind: Kind, count: number, sqft: number, items: Partial<Record<EachDo, number>>) => { const k = KINDS[kind], floor = k.floor === "carpet" && d.u() < hardy * 0.6 ? "hard" : k.floor; rooms.push({ id: String(rooms.length), name: kind, kind, count, sqft: Math.round(sqft), floor, crowd: Math.max(0, Math.min(3, k.crowd + d.int(-1, 1))) as 0, items, tasks: usual(kind, floor, items) }); };
  const mix = d.one(["office", "office", "office", "school", "shop"]);
  if (mix === "office") { const open = size * (0.2 + 0.4 * d.u()), desks = Math.round(open / 90); add("open", 1, open, { desk: desks, bin: Math.ceil(desks / d.int(1, 6)) }); const p = Math.max(1, Math.round((size * 0.2) / 140)); add("office", p, 140, { desk: 1, bin: 1, door: 1 }); add("meeting", d.int(1, 1 + Math.ceil(size / 8000)), 280, { table: 1, chair: 8, bin: 1, glassdoor: 1 }); }
  if (mix === "school") add("classroom", Math.max(2, Math.round((size * 0.55) / 850)), 850, { desk: 25, table: 1, bin: 2, door: 1 });
  if (mix === "shop") add("shop", 1, size * 0.6, { glassdoor: 2, table: 3, bin: 3 });
  add("lobby", 1, Math.min(2500, size * 0.06), { glassdoor: d.int(1, 4), table: 1, bin: 1, fountain: d.int(0, 1) }); add("corridor", 1, size * 0.13, { door: d.int(2, 12), fountain: d.int(0, 2) });
  const wc = Math.max(1, Math.round((size / 6000) * (0.6 + d.u()))); add("restroom", 2 * wc, 60 + 45 * d.int(1, 4), { toilet: d.int(1, 4), urinal: d.int(0, 2), sink: d.int(1, 4), mirror: d.int(1, 3), towel: 2, bin: 1 });
  add("kitchen", Math.max(1, Math.round(size / 15000)), d.int(120, 500), { table: d.int(1, 6), chair: d.int(4, 20), sink: 1, bin: 2 }); if (d.u() < 0.5) add("stairs", d.int(1, 3), 220, { door: 2 });
  return { nights, setup: 15, rooms };
}
export function firm(seed: number, world: World, jobs: number): Firm {
  const d = dice(seed), [f, g, b] = WORLDS[world], shared = f * d.t(), pace = Object.fromEntries(GROUPS.map(k => [k, shared + g * d.t()])) as Record<Group, number>;
  const job = (): Job => {
    const bl = building(d), base = load(lines(bl)), sqft = bl.rooms.reduce((t, r) => t + r.sqft * r.count, 0), scale = Math.exp(-0.06 * Math.log(sqft / 12_000)), missed = 1 + 0.08 * d.u();
    const week = GROUPS.reduce((t, k) => t + base[k] * Math.exp(pace[k] + b * d.t()), 0) * scale * missed;
    return { b: bl, base, sqft, nights: bl.nights, took: Math.max(15, Math.round(week / bl.nights / 15) * 15) * bl.nights };
  };
  return { jobs: Array.from({ length: jobs }, job), next: job() };
}
export { total };
