import { z } from "zod";
import { type Building, type Changed, CROWD, EACH_DO, FLOOR_DO, isFloor, KINDS, kinds, type Room, times } from "../engine/work.ts";
import { type Costs } from "../engine/price.ts";
import { db } from "../server/db.ts";
import type { Scoped } from "../server/scoped.ts";
import { ZONES } from "./clock.ts";

export type Actor = { id: string; userName: string; data: Scoped; record: (action: string, subject?: string | null, before?: unknown, after?: unknown) => void };
export type ShopRow = { id: string; timezone: string; wage: number | null; payroll: number; supplies: number; overhead: number; margin: number; setup: number; address: string; phone: string; email: string; terms: string; times: string };
export type Stage = "bid" | "job" | "ended" | "lost";
export type BuildingRow = { id: string; name: string; customer: string; email: string; address: string; note: string; stage: Stage; days: string; setup: number; hours_window: number; other_cents: number; other_name: string; wage: number | null; margin: number | null; own_cents: number | null; price_cents: number | null; teaches: number; finished_at: string | null; created_at: string; updated_at: string };
export type RoomRow = { id: string; building_id: string; seq: number; body: string };
export type WorkedRow = { id: string; building_id: string; week: string; minutes: number; by_name: string };
export type TimingRow = { id: string; task: (typeof FLOOR_DO)[number] | (typeof EACH_DO)[number]; amount: number; crowd: 0 | 1 | 2 | 3; seconds: number; note: string; by_name: string; created_at: string };
export type ProposalRow = { id: string; building_id: string; number: number; state: "open" | "accepted" | "question" | "replaced" | "closed"; shown: string; inside: string; price_cents: number; made_by: string; answer_name: string | null; answer_note: string | null; answered_at: string | null; /** The day of the answer, by the firm's clock. */ answered_on: string | null; created_at: string };

export const all = { limit: 100_000 };
export const shopOf = (data: Scoped): ShopRow => data.list<ShopRow>("shop")[0] ?? data.insert<ShopRow>("shop", { terms: TERMS });
export const TERMS = "We bring our own equipment and cleaning products. Paper goods, hand soap and bin liners are not included. Either side may end this agreement with 30 days' written notice. We bill once a month and payment is due within 30 days. Sales tax, where it applies, is added.";
export const roomsOf = (data: Scoped, building: string): Room[] => data.list<RoomRow>("room", { where: { building_id: building }, order: "seq", ...all }).map(r => ({ ...(JSON.parse(r.body) as Room), id: r.id.slice(building.length + 1) }));
export const engineOf = (b: BuildingRow, rooms: Room[]): Building => ({ nights: (JSON.parse(b.days) as number[]).length, setup: b.setup, rooms });
export const daysOf = (b: BuildingRow) => JSON.parse(b.days) as number[];
export const changedOf = (s: ShopRow) => JSON.parse(s.times) as Changed;
export const costsOf = (s: ShopRow, b?: Pick<BuildingRow, "wage" | "margin">): Costs | null => { const wage = b?.wage ?? s.wage; return wage ? { wage, payroll: s.payroll, supplies: s.supplies, overhead: s.overhead, margin: b?.margin ?? s.margin } : null; };

const text = (max: number) => z.string().trim().max(max, `Use at most ${max} characters`);
const name = (what: string, max = 120) => text(max).min(1, `Give the ${what} a name`);
const num = (lo: number, hi: number, what = "Write a number") => z.coerce.number({ error: what }).min(lo, `Use ${lo.toLocaleString("en-US")} or more`).max(hi, `Use at most ${hi.toLocaleString("en-US")}`);
const maybe = (n: z.ZodType<number>) => z.union([z.literal("").transform(() => null), z.null(), n]);
const mail = z.union([z.literal(""), z.email("Write a full email address").max(200)]);
const Items = z.partialRecord(z.enum(EACH_DO), z.number().int("Use whole numbers").min(0).max(100_000));
const Task = z.object({ do: z.enum([...FLOOR_DO, ...EACH_DO, "own"]), often: z.object({ per: z.enum(["visit", "week", "month", "year"]), n: z.number().int().min(1).max(365) }), name: text(80).optional(), minutes: z.number().min(0).max(6000).optional() }).refine(t => t.do !== "own" || (!!t.name && t.minutes !== undefined), "Give your own task a name and its minutes");
export const RoomIn = z.object({ id: z.string().regex(/^[\w-]{1,40}$/), name: name("room", 80), kind: z.enum(kinds as [string, ...string[]]), count: z.number().int("How many rooms like this? Use a whole number").min(1, "Use 1 or more").max(5000, "Use at most 5,000"), sqft: z.number({ error: "Write the size" }).min(0).max(1_000_000), floor: z.enum(["carpet", "hard", "none"]), crowd: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]), items: Items, tasks: z.array(Task).max(40), open: z.array(z.enum(EACH_DO)).max(20).optional() });
export const RoomsIn = z.object({ save: z.array(RoomIn).max(500).default([]), remove: z.array(z.string().max(40)).max(500).default([]) });
const Days = z.array(z.number().int().min(0).max(6)).min(1, "Choose at least one day").max(7).transform(d => [...new Set(d)].sort());
const Base = z.object({ name: name("building"), customer: text(120), email: mail, address: text(300), note: text(2000), days: Days, setup: num(0, 240).pipe(z.number().int("Use whole minutes")), hours_window: num(0.5, 24), other: num(0, 1_000_000), other_name: text(100), wage: maybe(num(1, 500)), margin: maybe(num(0, 80)), own_price: maybe(num(1, 10_000_000)), price: maybe(num(0, 10_000_000)), teaches: z.boolean(), stage: z.enum(["bid", "job", "ended", "lost"]) }).partial();
export const NewBuilding = Base.required({ name: true }).extend({ stage: z.enum(["bid", "job"]).default("bid"), from: z.string().max(64).optional(), hours: maybe(num(0.25, 5000)).optional() });
export const BuildingChange = Base;
const four = z.tuple([num(0.1, 1000), num(0.1, 1000), num(0.1, 1000), num(0.1, 1000)]);
export const TimesIn = z.object({ ...Object.fromEntries(FLOOR_DO.map(d => [d, four.nullable()])), ...Object.fromEntries(EACH_DO.map(d => [d, num(0.1, 7200).nullable()])) } as Record<string, z.ZodType>).partial();
export const ShopChange = z.object({ timezone: z.enum(ZONES.map(z => z[0]) as [string, ...string[]]), wage: maybe(num(1, 500, "Write the wage as a number")), payroll: num(0, 200), supplies: num(0, 200), overhead: num(0, 89), margin: num(0, 89), setup: num(0, 240).pipe(z.number().int("Use whole minutes")), address: text(300), phone: text(60), email: mail, terms: text(4000), times: TimesIn }).partial();
export const TimingIn = z.object({ task: z.enum([...FLOOR_DO, ...EACH_DO]), amount: num(0.01, 1_000_000), crowd: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]).default(0), seconds: num(1, 86_400), note: text(200).default("") });
export const Hours = z.object({ week: z.iso.date("Write a real date"), hours: num(0.25, 5000) });

/** The columns a change of a building may touch, from the fields people fill in. */
export function columns(v: z.infer<typeof BuildingChange>): Record<string, unknown> {
  const { other, own_price, price, days, teaches, ...rest } = v, cents = (n: number | null) => (n === null ? null : Math.round(n * 100));
  return { ...rest, ...(other !== undefined && { other_cents: cents(other) }), ...(own_price !== undefined && { own_cents: cents(own_price) }), ...(price !== undefined && { price_cents: cents(price) }), ...(days && { days: JSON.stringify(days) }), ...(teaches !== undefined && { teaches: Number(teaches) }) };
}
export function saveRooms(ws: { id: string; data: Scoped }, building: string, { save, remove }: z.infer<typeof RoomsIn>) {
  db().transaction(() => {
    const now = new Map(ws.data.list<RoomRow>("room", { where: { building_id: building }, order: "seq", ...all }).map(r => [r.id, r])); let seq = Math.max(0, ...[...now.values()].map(r => r.seq));
    for (const id of remove) if (now.has(`${building}:${id}`)) ws.data.remove("room", `${building}:${id}`);
    for (const r of save) { const id = `${building}:${r.id}`, { id: _, ...body } = r; if (now.has(id) && !remove.includes(r.id)) ws.data.update("room", id, { body }); else ws.data.insert("room", { id, building_id: building, seq: ++seq, body }); }
    ws.data.update("building", building, {});
  })();
}
export const kindName = (k: string) => KINDS[k as keyof typeof KINDS]?.name ?? k;
export const unitOf = (task: TimingRow["task"], amount: number) => (isFloor(task) ? `${amount.toLocaleString("en-US")} sq ft` : `${amount.toLocaleString("en-US")} ${times.each[task].one}${amount === 1 ? "" : "s"}`);
export const crowdName = (c: number) => CROWD[c];
