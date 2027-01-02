/** Proposals: frozen when they are made, answered by the customer, and turned into a job when the answer is yes. */
import { z } from "zod";
import { DAYS } from "../engine/crew.ts";
import { doName, oftenName, perWeek } from "../engine/work.ts";
import { db } from "../server/db.ts";
import { Oops } from "../server/errors.ts";
import type { Scoped } from "../server/scoped.ts";
import { addDays, nowIso, today } from "./clock.ts";
import { estimate, firmOf } from "./estimate.ts";
import { type Actor, type BuildingRow, daysOf, type ProposalRow } from "./store.ts";

export interface Shown { firm: { name: string; address: string; phone: string; email: string }; customer: string; building: string; address: string; when: string; date: string; until: string; sqft: number; rooms: { name: string; count: number; sqft: number; floor: string; tasks: { often: string; names: string[] }[] }[]; price: number; tax: boolean; note: string; terms: string }
/** Never sent to the customer. */
export interface Inside { regular: number; low: number; high: number; hours: number; wage: number; profit: number; people: number; shift: number }
export const shownOf = (p: ProposalRow) => JSON.parse(p.shown) as Shown;
export const insideOf = (p: ProposalRow) => JSON.parse(p.inside) as Inside;
export const NewProposal = z.object({ note: z.string().trim().max(2000).default(""), valid: z.coerce.number().int().min(1, "Use 1 or more days").max(365, "Use at most 365 days").default(30) });
export const dayList = (days: number[]) => (days.length === 7 ? "Every day" : days.join() === "0,1,2,3,4" ? "Monday to Friday" : days.map(d => DAYS[d]).join(", ").replace(/, (\w+)$/, " and $1"));

export function makeProposal(ws: Actor & { name: string }, id: string, given: z.infer<typeof NewProposal>): ProposalRow {
  const b = ws.data.get<BuildingRow>("building", id, "That building"), f = firmOf(ws.data), e = estimate(f, id); if (!e.costs) throw new Oops(400, "Type the wage you pay first, so the price can be worked out."); if (e.open.length) throw new Oops(400, `Count what is in these rooms first: ${e.open.slice(0, 5).map(o => o.room.name).join(", ")}${e.open.length > 5 ? ` and ${e.open.length - 5} more` : ""}.`); if (!e.money) throw new Oops(400, "Add at least one room with work in it first.");
  const nights = daysOf(b).length, now = today(f.shop.timezone);
  const shown: Shown = { firm: { name: ws.name, address: f.shop.address, phone: f.shop.phone, email: f.shop.email }, customer: b.customer, building: b.name, address: b.address, when: dayList(daysOf(b)), date: now, until: addDays(now, given.valid), sqft: e.job.sqft, price: e.money.price, tax: /sales tax/i.test(f.shop.terms), note: given.note, terms: f.shop.terms,
    rooms: e.job.rooms.filter(r => r.tasks.length).map(r => { const by = new Map<string, { week: number; names: string[] }>(); for (const t of r.tasks) { if (!e.job.lines.some(l => l.room === r.id && l.do === t.do && l.name === doName(t.do, t.name))) continue; const o = oftenName(t.often, nights), g = by.get(o) ?? { week: perWeek(t.often, nights), names: [] }; g.names.push(doName(t.do, t.name)); by.set(o, g); } return { name: r.name, count: r.count, sqft: r.sqft, floor: r.floor === "none" ? "" : `, ${r.floor === "hard" ? "hard floor" : "carpet"}`, tasks: [...by].sort((x, y) => y[1].week - x[1].week).map(([often, g]) => ({ often, names: g.names.map((n, i) => (i ? n.charAt(0).toLowerCase() + n.slice(1) : n)) })) }; }).filter(r => r.tasks.length) };
  const inside: Inside = { regular: e.plain.minutes, low: e.plain.low, high: e.plain.high, hours: e.hours, wage: e.costs.wage, profit: e.money.profit, people: e.crew.people, shift: e.crew.shift };
  return db().transaction(() => {
    db().prepare("update proposal set state = 'replaced' where workspace_id = ? and building_id = ? and state in ('open', 'question')").run(ws.id, id);
    const number = ((db().prepare("select max(number) n from proposal where workspace_id = ?").get(ws.id) as { n: number | null }).n ?? 1000) + 1;
    const p = ws.data.insert<ProposalRow>("proposal", { building_id: id, number, shown, inside, price_cents: e.money!.price, made_by: ws.userName }); ws.record("proposal.made", `${b.name}, proposal ${number}`, undefined, { price: e.money!.price / 100 }); return p;
  })();
}
export const proposalsOf = (data: Scoped, building?: string) => data.list<ProposalRow>("proposal", { where: building ? { building_id: building } : {}, order: "number", desc: true, limit: 100_000 });
/** The one that a job runs on: the last one that was accepted. */
export const agreed = (ps: ProposalRow[], building: string) => ps.find(p => p.building_id === building && p.state === "accepted");
const zoneOf = (workspace: string) => (db().prepare("select timezone from shop where workspace_id = ?").get(workspace) as { timezone: string } | undefined)?.timezone ?? "America/New_York";
/** A yes makes the building a job at that price. */
export function win(workspace: string, p: ProposalRow, by: string, note = "") {
  db().transaction(() => {
    db().prepare("update proposal set state = 'closed' where workspace_id = ? and building_id = ? and id <> ? and state in ('open', 'question')").run(workspace, p.building_id, p.id);
    db().prepare("update proposal set state = 'accepted', answer_name = ?, answer_note = ?, answered_at = ?, answered_on = ? where id = ? and workspace_id = ?").run(by, note, nowIso(), today(zoneOf(workspace)), p.id, workspace);
    db().prepare("update building set stage = 'job', price_cents = ? where id = ? and workspace_id = ?").run(p.price_cents, p.building_id, workspace);
  })();
}
export const Answer = z.object({ answer: z.enum(["yes", "question"]), name: z.string().trim().min(1, "Write your name").max(100), note: z.string().trim().max(2000).default("") }).refine(a => a.answer === "yes" || a.note, "Write what you would like to change or ask");
export function answerProposal(workspace: string, p: ProposalRow, a: z.infer<typeof Answer>, zone: string) {
  if (p.state === "accepted") throw new Oops(409, "This proposal has been accepted already."); if (p.state === "replaced") throw new Oops(409, "There is a newer version of this proposal. Ask for its link."); if (p.state === "closed") throw new Oops(409, "This proposal is closed. Ask for a new one.");
  if (a.answer === "yes") { if (shownOf(p).until < today(zone)) throw new Oops(409, "This price has run out. Ask for a new one."); win(workspace, p, a.name, a.note); }
  else db().prepare("update proposal set state = 'question', answer_name = ?, answer_note = ?, answered_at = ?, answered_on = ? where id = ? and workspace_id = ?").run(a.name, a.note, nowIso(), today(zone), p.id, workspace);
}
