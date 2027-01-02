/** Puts a building, the firm's pace and its costs together. Every screen and paper gets its figures from here. */
import { type Crew, crew } from "../engine/crew.ts";
import { type Guess, guess, learn, type Pace, type Seen } from "../engine/pace.ts";
import { at, chanceOfLoss, type Costs, evenAt, type Money, monthly, priceFor } from "../engine/price.ts";
import { area, type Changed, isFloor, type Line, lines, load, type Load, minutesOnce, regular, type Room, toCount, zero, groupOf, total, type EachDo } from "../engine/work.ts";
import type { Scoped } from "../server/scoped.ts";
import { all, type BuildingRow, changedOf, costsOf, daysOf, engineOf, type RoomRow, type ShopRow, shopOf, type TimingRow, type WorkedRow } from "./store.ts";

export const WEEKS_USED = 12, WEEKS_NOW = 4;
/** The middle of the last weeks, so that one snow week or one deep clean doesn't move it. */
export function usualWeek(rows: { week: string; minutes: number }[], weeks = WEEKS_USED): number {
  const m = [...rows].sort((a, b) => b.week.localeCompare(a.week)).slice(0, weeks).map(r => r.minutes).sort((a, b) => a - b), n = m.length; return n ? (n % 2 ? m[(n - 1) / 2] : (m[n / 2 - 1] + m[n / 2]) / 2) : 0;
}
export function timedLoad(t: Pick<TimingRow, "task" | "amount" | "crowd">, own: Changed): Load {
  const r: Room = { id: "", name: "", kind: "open", count: 1, sqft: isFloor(t.task) ? t.amount : 0, floor: "none", crowd: t.crowd, items: isFloor(t.task) ? {} : { [t.task]: t.amount }, tasks: [] };
  return { ...zero(), [groupOf(t.task)]: minutesOnce(r, { do: t.task, often: { per: "visit", n: 1 } }, own) };
}
export interface Job { b: BuildingRow; rooms: Room[]; lines: Line[]; base: Load; /** minutes of an ordinary week at the starting times */ book: number; worked: WorkedRow[]; week: number; sqft: number; counts: boolean; open: Open[] }
/** A room with things in it that nobody has counted yet. */
export interface Open { room: Room; things: EachDo[] }
export interface Firm { shop: ShopRow; own: Changed; pace: Pace; jobs: Job[]; timings: TimingRow[] }
/** The firm as it stands: every building with hours teaches the pace, unless the owner left it out. */
export function firmOf(data: Scoped): Firm {
  const shop = shopOf(data), own = changedOf(shop), rooms = new Map<string, Room[]>(), worked = new Map<string, WorkedRow[]>();
  for (const r of data.list<RoomRow>("room", { order: "seq", ...all })) rooms.set(r.building_id, [...(rooms.get(r.building_id) ?? []), { ...(JSON.parse(r.body) as Room), id: r.id.slice(r.building_id.length + 1) }]);
  for (const w of data.list<WorkedRow>("worked", { order: "week", desc: true, ...all })) worked.set(w.building_id, [...(worked.get(w.building_id) ?? []), w]);
  const jobs = data.list<BuildingRow>("building", all).map((b): Job => { const rs = rooms.get(b.id) ?? [], open = rs.map(room => ({ room, things: toCount(room) })).filter(o => o.things.length > 0), ls = lines(engineOf(b, rs), own), base = load(regular(ls)), w = worked.get(b.id) ?? [], book = total(base); return { b, rooms: rs, lines: ls, base, book, worked: w, week: usualWeek(w), sqft: area({ rooms: rs }), counts: !!b.teaches && w.length > 0 && rs.length > 0 && book > 0 && !open.length, open }; });
  const timings = data.list<TimingRow>("timing", { desc: true, ...all });
  const seen: Seen[] = [...jobs.filter(j => j.counts).map(j => ({ base: j.base, took: j.week })), ...timings.map(t => ({ base: timedLoad(t, own), took: t.seconds / 60, timed: true }))];
  return { shop, own, pace: learn(seen), jobs, timings };
}
export interface Estimate { job: Job; /** Rooms to count first. While there are any, there is no price. */ open: Open[]; /** all work, once a month and once a year included, minutes a week */ week: Guess; /** an ordinary week */ plain: Guess; hours: number; crew: Crew; costs: Costs | null; suggested: Money | null; money: Money | null; own: boolean; even: number; loss: number; bookPrice: Money | null }
export const upToDollar = (cents: number) => Math.ceil(cents / 100 - 1e-9) * 100;
export function estimate(f: Firm, id: string): Estimate {
  const job = f.jobs.find(j => j.b.id === id)!, week = guess(f.pace, load(job.lines)), plain = guess(f.pace, job.base), hours = monthly(week.minutes), costs = costsOf(f.shop, job.b), other = job.b.other_cents / 100;
  const some = costs && week.minutes > 0 && !job.open.length, price = (h: number) => at(upToDollar(priceFor(h, costs!, other).price), h, costs!, other), suggested = some ? price(hours) : null, bookPrice = some ? price(monthly(total(load(job.lines)))) : null;
  const money = some ? (job.b.own_cents ? at(job.b.own_cents, hours, costs, other) : suggested) : null;
  return { job, open: job.open, week, plain, hours, crew: crew(job.lines, daysOf(job.b), job.b.hours_window, f.pace), costs, suggested, money, own: !!job.b.own_cents, even: money ? evenAt(money.price, costs!, other) : 0, loss: money ? chanceOfLoss(week, money.price, costs!, other) : 0, bookPrice };
}
export interface Track { /** what we said an ordinary week takes */ said: number; now: number; over: number; weeks: number; flag: boolean; extra: number; left: Money | null; fair: Money | null }
/** A job you clean, against what the bid said. Flagged when the last weeks run more than a tenth over. */
export function track(f: Firm, j: Job, saidMinutes: number | null): Track | null {
  if (!j.worked.length) return null;
  const now = usualWeek(j.worked, WEEKS_NOW), said = saidMinutes ?? 0, costs = costsOf(f.shop, j.b), other = j.b.other_cents / 100, rare = guess(f.pace, load(j.lines.filter(l => l.often.per === "month" || l.often.per === "year"))).minutes, h = monthly(now + rare);
  const weeks = Math.min(WEEKS_NOW, j.worked.length);
  return { said, now, over: said ? now / said - 1 : 0, weeks, flag: said > 0 && weeks >= 2 && now > said * 1.1, extra: said && costs ? Math.round(monthly(now - said) * costs.wage * (1 + costs.payroll / 100) * (1 + costs.supplies / 100) * 100) : 0, left: costs && j.b.price_cents ? at(j.b.price_cents, h, costs, other) : null, fair: costs ? at(upToDollar(priceFor(h, costs, other).price), h, costs, other) : null };
}
export const usd = (cents: number, whole = cents % 100 === 0) => `${cents < 0 ? "-" : ""}$${(Math.abs(cents) / 100).toLocaleString("en-US", { minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: whole ? 0 : 2 })}`;
export const hrs = (minutes: number) => { const h = minutes / 60; return h < 10 ? (Math.round(h * 10) / 10).toString() : Math.round(h).toLocaleString("en-US"); };
