import { type EachDo, type Floor, GROUPS, type Group, KINDS, type Kind, lines, load, regular, type Room, type Task, usual, zero } from "../engine/work.ts";
import { db } from "../server/db.ts";
import type { Scoped } from "../server/scoped.ts";
import { record } from "../server/audit.ts";
import { addDays, atMoment, monday, today } from "./clock.ts";
import { answerProposal, makeProposal } from "./offer.ts";
import { type BuildingRow, engineOf, saveRooms, shopOf } from "./store.ts";

let n = 0;
type Extra = { count?: number; floor?: Floor; crowd?: 0 | 1 | 2 | 3; more?: Task[] };
export const room = (name: string, kind: Kind, sqft: number, items: Partial<Record<EachDo, number>> = {}, { count = 1, floor = KINDS[kind].floor, crowd = KINDS[kind].crowd, more = [] }: Extra = {}): Room => ({ id: `r${++n}`, name, kind, count, sqft, floor, crowd, items, tasks: [...usual(kind, floor, items), ...more], open: [] });
const wc = (name: string, toilet: number, urinal: number, sink: number, count = 1) => room(name, "restroom", 60 + 40 * toilet, { toilet, sink, mirror: sink, towel: 2, bin: 1, ...(urinal && { urinal }) }, { count });
const strip: Task = { do: "strip", often: { per: "year", n: 1 } }, buff: Task = { do: "buff", often: { per: "month", n: 1 } };

/** How this made-up crew really works: slower in restrooms, quicker with a vacuum. */
const CREW: Record<Group, number> = { ...zero(), vacuum: 0.82, hard: 1.08, machine: 1.1, restroom: 1.42, surface: 1.12, bins: 0.9, own: 1, setup: 1.1 };
/** Fills a sample workspace. Used by "try it with sample data" and by `npm run seed`. Every name is made up. */
export function seedSample({ id, data }: { id: string; data: Scoped }) {
  db().prepare("update organization set name = 'Harbor Lane Cleaning' where id = ? and exists (select 1 from workspace w where w.id = organization.id and w.sample = 1)").run(id);
  const who = "Dana Reyes", ws = { id, name: "Harbor Lane Cleaning", userName: who, data, record: (action: string, subject?: string | null, before?: unknown, after?: unknown) => record({ workspaceId: id, userId: null, userName: who }, action, subject, before, after) };
  const shop = shopOf(data), zone = shop.timezone; data.update("shop", shop.id, { wage: 18.5, payroll: 13, supplies: 6, overhead: 12, margin: 18, address: "40 Harbor Lane, Springfield", phone: "555-0142", email: "bids@example.com" });
  const now = today(zone), week = monday(now);
  const add = (name: string, rooms: Room[], given: Partial<BuildingRow>, ago = 0) => { const b = data.insert<BuildingRow>("building", { name, created_at: `${addDays(now, -ago)}T15:00:00.000Z`, ...given }); saveRooms(ws, b.id, { save: rooms, remove: [] }); ws.record(given.stage === "job" ? "job.added" : "bid.started", name); return b; };
  const hours = (b: BuildingRow, rooms: Room[], factor: number, weeks: number, creep = 0) => { const base = load(regular(lines(engineOf(b, rooms)))), m = GROUPS.reduce((t, g) => t + base[g] * CREW[g], 0) * factor; for (let i = 1; i <= weeks; i++) data.insert("worked", { building_id: b.id, week: addDays(week, -7 * i), minutes: Math.round((m * (1 + 0.035 * Math.sin(i * 2.3 + factor * 9) + creep * (weeks - i))) / 15) * 15, by_name: who }); };

  const jobs: [string, Room[], number, Partial<BuildingRow>][] = [
    ["Linden Street Offices", [room("Main floor", "open", 5200, { desk: 58, bin: 22 }), room("Private offices", "office", 140, { desk: 1, bin: 1, door: 1 }, { count: 9 }), room("Meeting rooms", "meeting", 260, { table: 1, chair: 8, bin: 1, glassdoor: 1 }, { count: 3 }), room("Lobby", "lobby", 620, { glassdoor: 2, table: 1, bin: 1 }), room("Hall", "corridor", 900, { door: 6, fountain: 1 }), wc("Restrooms", 3, 0, 3, 2), room("Break room", "kitchen", 340, { table: 4, chair: 14, sink: 1, bin: 2 })], 1.02, { price_cents: 255000, customer: "Linden Street Partners", hours_window: 4 }],
    ["Northgate Training Center", [room("Classrooms", "classroom", 780, { desk: 24, table: 1, bin: 2, door: 1 }, { count: 6, more: [strip] }), room("Corridors", "corridor", 1500, { door: 14, fountain: 2, bin: 3 }, { floor: "hard", more: [buff] }), wc("Restrooms", 4, 0, 3, 2), room("Entrance", "lobby", 500, { glassdoor: 4, bin: 1 }), room("Office", "office", 220, { desk: 3, bin: 2, door: 1 })], 0.95, { price_cents: 339000, customer: "Northgate Adult Learning", hours_window: 5 }],
    ["Fulton Insurance", [room("Open office", "open", 2600, { desk: 24, bin: 24 }), room("Offices", "office", 150, { desk: 1, bin: 1, door: 1 }, { count: 4 }), wc("Restrooms", 1, 0, 1, 2), room("Kitchen", "kitchen", 160, { table: 2, chair: 6, sink: 1, bin: 1 }), room("Front desk", "lobby", 240, { glassdoor: 1, table: 1, bin: 1 }, { floor: "carpet" })], 1.06, { price_cents: 68000, customer: "Fulton Insurance", days: "[1,4]", hours_window: 3 }],
    ["Mill Pond Realty", [room("Office floor", "open", 1500, { desk: 12, bin: 12 }), room("Showroom", "shop", 700, { glassdoor: 2, table: 3, bin: 1 }), wc("Restroom", 1, 0, 1), room("Kitchenette", "kitchen", 90, { table: 1, sink: 1, bin: 1 })], 0.97, { price_cents: 59500, customer: "Mill Pond Realty", days: "[0,2,4]", hours_window: 2 }],
    ["Corner Credit Union", [room("Banking hall", "lobby", 1400, { glassdoor: 2, table: 4, bin: 3 }), room("Offices", "office", 130, { desk: 1, bin: 1, door: 1 }, { count: 5 }), wc("Restrooms", 1, 0, 1, 2), room("Staff room", "kitchen", 200, { table: 2, chair: 8, sink: 1, bin: 1 }), room("File room", "storage", 180, { bin: 1 })], 1.0, { price_cents: 146000, customer: "Corner Credit Union", days: "[0,1,2,3,4]", hours_window: 3 }],
  ];
  for (const [i, [name, rooms, f, given]] of jobs.entries()) hours(add(name, rooms, { ...given, stage: "job" }, 200 - 9 * i), rooms, f, 10);
  for (const [task, amount, crowd, seconds, note] of [["toilet", 6, 0, 1490, "Linden, second floor"], ["sink", 6, 0, 1010, "Linden, second floor"], ["vacuum", 2600, 2, 2440, "Fulton open office"], ["glassdoor", 4, 0, 690, "Northgate entrance"]] as const) data.insert("timing", { task, amount, crowd, seconds, note, by_name: "Luis Ortega" });
  ws.record("shop.changed", null, undefined, { wage: 18.5, margin: 18 });

  // won three months ago, and it runs over
  atMoment(new Date(Date.now() - 80 * 86400_000).toISOString(), () => {
    const rooms = [room("Studio", "open", 3800, { desk: 30, bin: 14 }, { floor: "hard" }), wc("Restrooms", 2, 1, 2, 2), room("Model shop", "storage", 600, { bin: 2 }), room("Kitchen", "kitchen", 260, { table: 3, chair: 10, sink: 2, bin: 2 }), room("Entrance", "lobby", 300, { glassdoor: 2, bin: 1 })], b = add("Tideline Architects", rooms, { customer: "Tideline Architects", hours_window: 3 }, 84);
    const p = makeProposal(ws, b.id, { note: "", valid: 30 }); answerProposal(id, p, { answer: "yes", name: "Morgan Hale", note: "" }, zone); hours({ ...b, stage: "job" }, rooms, 1.12, 9, 0.022);
  });
  const lost = add("Orchard Medical Billing", [room("Office floor", "open", 4200, { desk: 40, bin: 40 }), wc("Restrooms", 2, 0, 2, 2), room("Break room", "kitchen", 300, { table: 3, chair: 12, sink: 1, bin: 2 })], { customer: "Orchard Medical Billing" }, 40); makeProposal(ws, lost.id, { note: "", valid: 30 }); data.update("building", lost.id, { stage: "lost", note: "Went to a lower price." }); db().prepare("update proposal set state = 'closed' where workspace_id = ? and building_id = ?").run(id, lost.id);

  const law = add("Ash and Alder Law", [room("Library", "open", 900, { desk: 4, bin: 2 }), room("Lawyers' offices", "office", 180, { desk: 1, bin: 1, door: 1 }, { count: 12 }), room("Meeting rooms", "meeting", 320, { table: 1, chair: 10, bin: 1, glassdoor: 1 }, { count: 2 }), room("Reception", "lobby", 420, { glassdoor: 2, table: 2, bin: 1 }), wc("Restrooms", 2, 0, 2, 2), room("Hall", "corridor", 700, { door: 4 }), room("Kitchen", "kitchen", 180, { table: 2, chair: 6, sink: 1, bin: 2 })], { customer: "Robin Alder", email: "robin@example.com", address: "210 Court Square, Springfield", hours_window: 3 }, 6); makeProposal(ws, law.id, { note: "Client files on desks are not moved.", valid: 30 });
  const pier = add("Pier 9 Showroom", [room("Showroom", "shop", 3600, { glassdoor: 4, table: 10, bin: 4 }), wc("Restrooms", 1, 0, 1, 2), room("Office", "office", 260, { desk: 3, bin: 3, door: 1 }), room("Stock room", "storage", 900, { bin: 2 })], { customer: "Pier 9 Furniture", address: "9 Pier Road, Springfield", days: "[0,2,4]", hours_window: 3 }, 9), q = makeProposal(ws, pier.id, { note: "", valid: 30 });
  answerProposal(id, q, { answer: "question", name: "Casey Lin", note: "Could you do Monday, Wednesday and Saturday instead?" }, zone); record({ workspaceId: id, userId: null, userName: "Casey Lin (by link)" }, "proposal.question", `Pier 9 Showroom, proposal ${q.number}`, undefined, "Could you do Monday, Wednesday and Saturday instead?");
  add("Kessler Building, third floor", [room("Open office, east", "open", 4400, { desk: 46, bin: 16 }), room("Open office, west", "open", 3100, { desk: 30, bin: 12 }), room("Private offices", "office", 150, { desk: 1, bin: 1, door: 1 }, { count: 8 }), room("Conference rooms", "meeting", 300, { table: 1, chair: 10, bin: 1, glassdoor: 1 }, { count: 3 }), wc("Women's restroom", 5, 0, 4), wc("Men's restroom", 3, 2, 4), room("Break room", "kitchen", 420, { table: 5, chair: 20, sink: 2, bin: 3 }), room("Elevator lobby", "lobby", 380, { glassdoor: 2, bin: 1 }, { more: [strip] }), room("Corridor", "corridor", 1100, { door: 10, fountain: 2 })], { customer: "Kessler Property Management", address: "88 Main Street, Springfield", hours_window: 4 }, 1);
}
