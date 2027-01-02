/** What has to be done in a building, and how many minutes that takes at the starting times. No web code. */
import times from "../../rules/starting-times.json" with { type: "json" };

export { times };
export type FloorDo = keyof Omit<typeof times.floor, "note">;
export type EachDo = keyof Omit<typeof times.each, "note">;
export const FLOOR_DO = ["vacuum", "sweep", "dustmop", "mop", "wetmop", "scrub", "buff", "strip"] as const satisfies readonly FloorDo[];
export const EACH_DO = ["bin", "desk", "table", "chair", "door", "glassdoor", "fountain", "toilet", "urinal", "sink", "mirror", "towel", "blind"] as const satisfies readonly EachDo[];
export type Do = FloorDo | EachDo | "own";
/** Kinds of work that a crew can be fast or slow at. Pace is learned for each. */
export const GROUPS = ["vacuum", "hard", "machine", "restroom", "surface", "bins", "own", "setup"] as const;
export type Group = (typeof GROUPS)[number];
export const GROUP_NAME: Record<Group, string> = { vacuum: "Vacuuming", hard: "Sweeping and mopping", machine: "Machine floor work", restroom: "Restrooms", surface: "Dusting and wiping", bins: "Bins", own: "Your own tasks", setup: "Set-up and put away" };
const GROUP: Record<Do, Group> = { vacuum: "vacuum", sweep: "hard", dustmop: "hard", mop: "hard", wetmop: "hard", scrub: "machine", buff: "machine", strip: "machine", bin: "bins", desk: "surface", table: "surface", chair: "surface", door: "surface", glassdoor: "surface", fountain: "surface", toilet: "restroom", urinal: "restroom", sink: "restroom", mirror: "restroom", towel: "restroom", blind: "surface", own: "own" };
export const groupOf = (d: Do): Group => GROUP[d];
export const isFloor = (d: Do): d is FloorDo => (FLOOR_DO as readonly string[]).includes(d);
export const isEach = (d: Do): d is EachDo => (EACH_DO as readonly string[]).includes(d);
export const doName = (d: Do, own = "") => (d === "own" ? own || "Your own task" : isFloor(d) ? times.floor[d].name : times.each[d as EachDo].name);

/** "visit" is every night that you clean. */
export type Often = { per: "visit" | "week" | "month" | "year"; n: number };
export interface Task { do: Do; often: Often; /** for "own": name and minutes for one room */ name?: string; minutes?: number }
export type Floor = "carpet" | "hard" | "none";
export type Crowd = 0 | 1 | 2 | 3;
export const CROWD = ["Open", "A little furniture", "Furnished", "Crowded"] as const;
export interface Room { id: string; name: string; kind: Kind; /** how many rooms just like this one */ count: number; sqft: number; floor: Floor; crowd: Crowd; items: Partial<Record<EachDo, number>>; tasks: Task[]; /** Things nobody has said a number for yet. None of them is taken as zero. */ open?: EachDo[] }
export interface Building { nights: number; setup: number; rooms: Room[] }
/** Your own number for a starting time: minutes for 1,000 sq ft (four levels) or seconds for one. */
export type Changed = Partial<Record<FloorDo, [number, number, number, number]>> & Partial<Record<EachDo, number>>;

const v: Often = { per: "visit", n: 1 }, wk = (n: number): Often => ({ per: "week", n }), mo = (n: number): Often => ({ per: "month", n });
type K = { name: string; floor: Floor; crowd: Crowd; ask: EachDo[]; tasks: Task[] };
/** Where each kind of room starts. The tasks and how often are our suggestion, for the estimator to change. */
export const KINDS = {
  open: { name: "Open office", floor: "carpet", crowd: 2, ask: ["desk", "bin"], tasks: [{ do: "bin", often: v }, { do: "vacuum", often: wk(2) }, { do: "desk", often: wk(1) }] },
  office: { name: "Private office", floor: "carpet", crowd: 2, ask: ["desk", "bin", "door"], tasks: [{ do: "bin", often: v }, { do: "vacuum", often: wk(1) }, { do: "desk", often: wk(1) }, { do: "door", often: wk(1) }] },
  meeting: { name: "Meeting room", floor: "carpet", crowd: 2, ask: ["table", "chair", "bin", "glassdoor"], tasks: [{ do: "bin", often: v }, { do: "table", often: v }, { do: "vacuum", often: wk(2) }, { do: "chair", often: mo(1) }, { do: "glassdoor", often: wk(1) }] },
  lobby: { name: "Lobby or reception", floor: "hard", crowd: 1, ask: ["glassdoor", "table", "bin", "fountain"], tasks: [{ do: "bin", often: v }, { do: "dustmop", often: v }, { do: "mop", often: v }, { do: "glassdoor", often: v }, { do: "table", often: v }, { do: "fountain", often: v }, { do: "vacuum", often: v }] },
  corridor: { name: "Corridor", floor: "carpet", crowd: 0, ask: ["door", "fountain", "bin"], tasks: [{ do: "vacuum", often: wk(3) }, { do: "dustmop", often: v }, { do: "mop", often: wk(2) }, { do: "bin", often: v }, { do: "door", often: wk(1) }, { do: "fountain", often: v }] },
  restroom: { name: "Restroom", floor: "hard", crowd: 2, ask: ["toilet", "urinal", "sink", "mirror", "towel", "bin"], tasks: [{ do: "toilet", often: v }, { do: "urinal", often: v }, { do: "sink", often: v }, { do: "mirror", often: v }, { do: "towel", often: v }, { do: "bin", often: v }, { do: "sweep", often: v }, { do: "wetmop", often: v }, { do: "vacuum", often: v }] },
  kitchen: { name: "Kitchen or break room", floor: "hard", crowd: 2, ask: ["table", "chair", "sink", "bin"], tasks: [{ do: "bin", often: v }, { do: "table", often: v }, { do: "sink", often: v }, { do: "sweep", often: v }, { do: "mop", often: v }, { do: "chair", often: wk(1) }, { do: "vacuum", often: v }] },
  stairs: { name: "Stairs", floor: "hard", crowd: 3, ask: ["door"], tasks: [{ do: "sweep", often: wk(2) }, { do: "vacuum", often: wk(1) }, { do: "mop", often: wk(1) }, { do: "door", often: wk(1) }] },
  elevator: { name: "Elevator", floor: "hard", crowd: 0, ask: ["door"], tasks: [{ do: "sweep", often: v }, { do: "mop", often: v }, { do: "vacuum", often: v }, { do: "door", often: v }] },
  classroom: { name: "Classroom or training room", floor: "hard", crowd: 2, ask: ["desk", "table", "bin", "door"], tasks: [{ do: "bin", often: v }, { do: "dustmop", often: v }, { do: "mop", often: wk(2) }, { do: "vacuum", often: v }, { do: "desk", often: wk(1) }, { do: "table", often: wk(1) }, { do: "door", often: wk(1) }] },
  shop: { name: "Showroom or shop", floor: "hard", crowd: 1, ask: ["glassdoor", "table", "bin"], tasks: [{ do: "bin", often: v }, { do: "dustmop", often: v }, { do: "mop", often: v }, { do: "vacuum", often: v }, { do: "glassdoor", often: v }, { do: "table", often: v }] },
  storage: { name: "Storage or copy room", floor: "hard", crowd: 3, ask: ["bin"], tasks: [{ do: "bin", often: wk(1) }, { do: "sweep", often: wk(1) }, { do: "mop", often: mo(1) }, { do: "vacuum", often: wk(1) }] },
} as const satisfies Record<string, K>;
export type Kind = keyof typeof KINDS;
export const kinds = Object.keys(KINDS) as Kind[];
/** A vacuum on a bare floor or a mop on carpet is never meant. */
export const fits = (d: Do, floor: Floor) => !isFloor(d) || (floor === "carpet" ? d === "vacuum" : floor === "hard" && d !== "vacuum");
/** The usual tasks for a kind of room: those that suit its floor and the things that are in it. */
export function usual(kind: Kind, floor: Floor, items: Room["items"]): Task[] {
  return (KINDS[kind] as K).tasks.filter(t => fits(t.do, floor) && (!isEach(t.do) || (items[t.do] ?? 0) > 0)).map(t => ({ do: t.do, often: { ...t.often } }));
}

export const many = (d: EachDo) => `${times.each[d].one}s`;
/** "toilets, sinks and bins" */
export const things = (ds: EachDo[]) => ds.map(many).join(", ").replace(/, ([^,]+)$/, " and $1");
/** What still has to be counted before there is a price. A room without `open` is asked about when nothing in it was counted. */
export function toCount(r: Pick<Room, "kind" | "items" | "open">): EachDo[] {
  const ask = KINDS[r.kind].ask as readonly EachDo[], counted = (d: EachDo) => (r.items[d] ?? 0) > 0;
  return r.open ? r.open.filter(d => !counted(d)) : ask.some(counted) ? [] : [...ask];
}
/** Puts counts in a room, with the usual work for them. 0 means there are none; what is not in `given` stays a question. */
export function answer(r: Room, given: Room["items"]): Room {
  const items = { ...r.items }, open = toCount(r).filter(d => given[d] === undefined), order = (KINDS[r.kind] as K).tasks.map(t => t.do), at = (t: Task) => (order.includes(t.do) ? order.indexOf(t.do) : order.length);
  for (const [d, n] of Object.entries(given) as [EachDo, number][]) if (n > 0) items[d] = n; else delete items[d];
  const more = usual(r.kind, r.floor, items).filter(t => isEach(t.do) && (given[t.do] ?? 0) > 0 && !r.tasks.some(o => o.do === t.do));
  return { ...r, items, open, tasks: [...r.tasks, ...more].sort((a, b) => at(a) - at(b)) };
}

export class Wrong extends Error {}
export const WEEKS = 52, WEEKS_A_MONTH = 52 / 12;
export function perWeek(o: Often, nights: number): number {
  if (o.per === "visit") return nights; if (o.per === "week") return Math.min(o.n, nights); return o.per === "month" ? o.n / WEEKS_A_MONTH : o.n / WEEKS;
}
export const oftenName = (o: Often, nights: number) => (o.per === "visit" || (o.per === "week" && o.n >= nights) ? (nights === 1 ? "Every visit" : `Every visit, ${nights} a week`) : o.n === 1 ? { week: "Once a week", month: "Once a month", year: "Once a year" }[o.per] : o.n === 2 ? { week: "Twice a week", month: "Twice a month", year: "Twice a year" }[o.per] : `${o.n} times a ${o.per}`);

export interface Line { room: string; name: string; do: Do; group: Group; often: Often; /** minutes each time, for all rooms of this kind together */ once: number; week: number }
/** Minutes for one task in one room at the starting times. */
export function minutesOnce(r: Room, t: Task, own: Changed = {}): number {
  if (t.do === "own") return t.minutes ?? 0;
  if (isFloor(t.do)) return (r.sqft / 1000) * (own[t.do] ?? times.floor[t.do].minutes)[r.crowd];
  return ((r.items[t.do] ?? 0) * (own[t.do] ?? times.each[t.do].seconds)) / 60;
}
export function check(b: Building): void {
  if (!Number.isInteger(b.nights) || b.nights < 1 || b.nights > 7) throw new Wrong("Choose one to seven visits a week.");
  if (!(b.setup >= 0 && b.setup <= 240)) throw new Wrong("Set-up can be up to 240 minutes a visit.");
  for (const r of b.rooms) {
    if (!(r.count >= 1 && r.count <= 5000 && Number.isInteger(r.count))) throw new Wrong(`${r.name}: how many rooms like this? Give a whole number from 1.`);
    if (!(r.sqft >= 0 && r.sqft <= 1_000_000)) throw new Wrong(`${r.name}: check the size.`);
    for (const t of r.tasks) {
      if (!fits(t.do, r.floor)) throw new Wrong(`${r.name}: ${doName(t.do).toLowerCase()} doesn't suit this floor.`);
      if (t.do === "own" && !(t.minutes! >= 0 && t.minutes! <= 6000)) throw new Wrong(`${r.name}: give the minutes for ${t.name || "your own task"}.`);
      if (!(t.often.n >= 1 && t.often.n <= 365)) throw new Wrong(`${r.name}: check how often.`);
    }
  }
}
/** Every task as a line, and set-up as the last one. */
export function lines(b: Building, own: Changed = {}): Line[] {
  check(b);
  const out: Line[] = b.rooms.flatMap(r => r.tasks.map(t => { const once = minutesOnce(r, t, own) * r.count; return { room: r.id, name: doName(t.do, t.name), do: t.do, group: groupOf(t.do), often: t.often, once, week: once * perWeek(t.often, b.nights) }; })).filter(l => l.once > 0);
  if (out.length && b.setup > 0) out.push({ room: "", name: GROUP_NAME.setup, do: "own", group: "setup", often: v, once: b.setup, week: b.setup * b.nights });
  return out;
}
export type Load = Record<Group, number>;
export const zero = (): Load => ({ vacuum: 0, hard: 0, machine: 0, restroom: 0, surface: 0, bins: 0, own: 0, setup: 0 });
/** Minutes a week by kind of work. */
export function load(ls: Line[]): Load { const o = zero(); for (const l of ls) o[l.group] += l.week; return o; }
/** What happens in an ordinary week. Work done once a month or once a year is not in a weekly time sheet. */
export const regular = (ls: Line[]) => ls.filter(l => l.often.per === "visit" || l.often.per === "week");
export const total = (l: Load) => GROUPS.reduce((t, g) => t + l[g], 0);
export const area = (b: Pick<Building, "rooms">) => b.rooms.reduce((t, r) => t + r.sqft * r.count, 0);
