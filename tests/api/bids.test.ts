import { expect, test } from "vitest";
import { db } from "@/server/db";
import { estimate, firmOf, track } from "@/product/estimate";
import { scoped } from "@/server/scoped";
import { agreed, insideOf, proposalsOf } from "@/product/offer";
import { answer, EACH_DO, FLOOR_DO, KINDS, kinds, type Room, toCount, usual } from "@/engine/work";
import { ZONES } from "@/product/clock";
import { pdfText } from "../pdf";
import { Browser, join, signUp } from "./helpers";
import { building, link, proposal, room, wage, wc } from "./shop";

const at = (ws: string, id: string) => estimate(firmOf(scoped(ws)), id);
const paper = async (r: Response) => (await pdfText(new Uint8Array(await r.arrayBuffer()))).join(" ").replace(/\s+/g, " ");

test("a bid by hand: the hours, the price and what a customer may see", async () => {
  const p = await signUp("Harbor"); await wage(p); const id = await building(p, "Mill House"), e = at(p.ws, id);
  // 296.5 minutes a week (see the engine test) x 52 / 12 / 60 = 21.414 h; x 18 x 1.14 x 1.06 = 465.78; / 0.68 = 684.97, up to the dollar
  expect(e.week.minutes).toBeCloseTo(296.5); expect(e.hours).toBeCloseTo(21.414, 2); expect(e.money!.price).toBe(68500); expect(e.crew.people).toBe(1);
  const { proposal: q } = await p.ok("POST", `/api/buildings/${id}/proposal`, { note: "Desks are not moved." }), text = await paper(await p.get(`/api/proposals/${q.id}/file`));
  for (const w of ["Cleaning for Mill House", "$685", "Office", "Restrooms, 2 of these", "Vacuum", "Twice a week", "Every visit, 5 a week", "Desks are not moved", "Monday to Friday", "Harbor"]) expect(text).toContain(w);
  for (const w of ["21.4", "margin", "wage", "18", "hours"]) expect(text.toLowerCase().replace("$685", "")).not.toContain(` ${w} `);
});
test("the owner's price holds until it is cleared, and a job's own wage and margin count", async () => {
  const p = await signUp(); await wage(p); const id = await building(p, "One"); await p.ok("PATCH", `/api/buildings/${id}`, { own_price: 600 });
  let e = at(p.ws, id); expect(e.money!.price).toBe(60000); expect(e.suggested!.price).toBe(68500); expect(e.money!.profit).toBeLessThan(e.suggested!.profit);
  await p.ok("PATCH", `/api/buildings/${id}`, { own_price: "", wage: 25, margin: 30, other: 40, other_name: "Parking" }); e = at(p.ws, id); expect(e.own).toBe(false); expect(e.costs).toMatchObject({ wage: 25, margin: 30 }); expect(e.money!.other).toBe(4000);
});
test("a pace learned from jobs moves the next bid, and leaving a job out takes it back", async () => {
  const p = await signUp(); await wage(p); const bid = await building(p, "Bid"), first = at(p.ws, bid).week.minutes; const ids: string[] = [];
  for (let i = 0; i < 4; i++) ids.push(await building(p, `Job ${i}`, { stage: "job", hours: 7 }));
  const slow = at(p.ws, bid).week.minutes; expect(slow).toBeGreaterThan(first * 1.2); expect(slow).toBeLessThan(first * 1.45);
  for (const id of ids) await p.ok("PATCH", `/api/buildings/${id}`, { teaches: false }); expect(at(p.ws, bid).week.minutes).toBeCloseTo(first);
  await p.ok("POST", "/api/timings", { task: "toilet", amount: 10, seconds: 3600 }); expect(at(p.ws, bid).week.minutes).toBeGreaterThan(first);
});
test("yes by the link makes a job, hours over the bid are flagged with the money, and a yes can't be given twice", async () => {
  const p = await signUp(), { building: id, proposal: q } = await proposal(p), t = await link(p, q.id), c = new Browser();
  expect(await paper(await c.get(`/api/shared/${t}`))).toContain("Name, signature and date"); expect((await c.post(`/api/shared/${t}`, { answer: "question", name: "Robin", note: "" })).status).toBe(400);
  await c.ok("POST", `/api/shared/${t}`, { answer: "yes", name: "Robin Alder" }); expect((await c.post(`/api/shared/${t}`, { answer: "yes", name: "Again" })).status).toBe(409); expect(await paper(await c.get(`/api/shared/${t}`))).toContain("Accepted by Robin Alder");
  expect((await p.ok("GET", `/api/buildings/${id}`)).building).toMatchObject({ stage: "job", price_cents: 68500 });
  for (const w of ["2026-11-02", "2026-11-11", "2026-11-16"]) await p.ok("PUT", `/api/buildings/${id}/hours`, { week: w, hours: 6.5 });
  const f = firmOf(scoped(p.ws)), j = f.jobs.find(x => x.b.id === id)!, said = insideOf(agreed(proposalsOf(scoped(p.ws)), id)!).regular, k = track(f, j, said)!; expect(said).toBeCloseTo(296.5); expect(k.flag).toBe(true); expect(k.over).toBeCloseTo(390 / 296.5 - 1);
  // 93.5 more minutes a week = 6.753 h a month x 21.7512
  expect(k.extra / 100).toBeCloseTo(146.88, 0); expect(k.left!.profit).toBeLessThan(insideOf(agreed(proposalsOf(scoped(p.ws)), id)!).profit); expect(k.fair!.price).toBeGreaterThan(68500);
  await p.ok("PUT", `/api/buildings/${id}/hours`, { week: "2026-11-04", hours: 5 }); expect(db().prepare("select minutes from worked where building_id = ? and week = '2026-11-02'").get(id)).toEqual({ minutes: 300 });
  await p.ok("DELETE", `/api/buildings/${id}/hours?week=2026-11-02`); expect((await p.call("DELETE", `/api/buildings/${id}/hours?week=2026-11-02`)).status).toBe(404);
});
test("a newer proposal replaces the old one, whose link says so; withdrawn and lost ones can't be accepted; a price that ran out neither", async () => {
  const p = await signUp(), { building: id, proposal: a } = await proposal(p), ta = await link(p, a.id), b = (await p.ok("POST", `/api/buildings/${id}/proposal`, {})).proposal, tb = await link(p, b.id), say = async (t: string) => (await (await new Browser().post(`/api/shared/${t}`, { answer: "yes", name: "R" })).json()).error;
  expect(b.number).toBe(a.number + 1); expect(await say(ta)).toContain("newer version"); await p.ok("PATCH", `/api/proposals/${b.id}`, { do: "withdraw" }); expect(await say(tb)).toContain("closed"); expect((await p.call("PATCH", `/api/proposals/${b.id}`, { do: "won" })).status).toBe(409);
  const c = (await p.ok("POST", `/api/buildings/${id}/proposal`, {})).proposal, tc = await link(p, c.id); db().prepare("update proposal set shown = json_set(shown, '$.until', '2020-01-01') where id = ?").run(c.id); expect(await say(tc)).toContain("run out");
  const d = (await p.ok("POST", `/api/buildings/${id}/proposal`, {})).proposal; await p.ok("PATCH", `/api/buildings/${id}`, { stage: "lost" }); expect(await say(await link(p, d.id))).toContain("closed");
});
test("the same rooms sent twice change nothing, a room can be removed and put back, and a building copied", async () => {
  const p = await signUp(), id = await building(p, "A", {}, []), rooms = [room("One"), room("Two"), wc()]; for (let i = 0; i < 2; i++) await p.ok("PUT", `/api/buildings/${id}/rooms`, { save: rooms });
  const names = async (b = id) => (await p.ok("GET", `/api/buildings/${b}`)).rooms.map((r: { name: string }) => r.name); expect(await names()).toEqual(["One", "Two", "Restrooms"]);
  await p.ok("PUT", `/api/buildings/${id}/rooms`, { remove: [rooms[1].id] }); expect(await names()).toEqual(["One", "Restrooms"]); await p.ok("PUT", `/api/buildings/${id}/rooms`, { save: [rooms[1]] }); expect((await names()).sort()).toEqual(["One", "Restrooms", "Two"]);
  const copy = (await p.ok("POST", "/api/buildings", { name: "B", from: id })).building; expect((await names(copy.id)).sort()).toEqual(["One", "Restrooms", "Two"]); expect((await p.call("PUT", `/api/buildings/${id}/rooms`, { save: [room("Bad", { floor: "hard" })] })).status).toBe(400);
  const q = await signUp(); expect((await q.post("/api/buildings", { name: "Theft", from: id })).status).toBe(404);
});
test("every kind of room, floor, task, crowding, frequency and number of days gives hours, a price and a line on the paper", async () => {
  const p = await signUp("All"); await wage(p);
  for (const floor of ["carpet", "hard", "none"] as const) { const id = await building(p, `Kinds ${floor}`, {}, kinds.map(k => { const items = Object.fromEntries(KINDS[k].ask.map(a => [a, 2])); return room(KINDS[k].name, { kind: k, floor, items, sqft: 400, tasks: usual(k, floor, items) }); })); expect(at(p.ws, id).money!.price).toBeGreaterThan(10000); const { proposal: q } = await p.ok("POST", `/api/buildings/${id}/proposal`, {}), text = await paper(await p.get(`/api/proposals/${q.id}/file`)); for (const k of kinds) expect(text, `${k} ${floor}`).toContain(KINDS[k].name); }
  const often = [{ per: "visit", n: 1 }, { per: "week", n: 1 }, { per: "week", n: 3 }, { per: "month", n: 1 }, { per: "month", n: 2 }, { per: "year", n: 1 }, { per: "year", n: 4 }], tasks = [...FLOOR_DO, ...EACH_DO];
  const id = await building(p, "Tasks", {}, tasks.map((d, i) => room(`Room ${d}`, { floor: d === "vacuum" ? "carpet" : "hard", crowd: i % 4, items: (EACH_DO as readonly string[]).includes(d) ? { [d]: 3 } : {}, tasks: [{ do: d, often: often[i % often.length] }], open: [] })).concat([room("Own", { tasks: [{ do: "own", name: "Water the plants", minutes: 12, often: often[1] }], open: [] })])), { proposal: q } = await p.ok("POST", `/api/buildings/${id}/proposal`, {}), text = await paper(await p.get(`/api/proposals/${q.id}/file`)); for (const d of tasks) expect(text).toContain(`Room ${d}`); expect(text).toContain("Water the plants");
  for (let n = 1; n <= 7; n++) { await p.ok("PATCH", `/api/buildings/${id}`, { days: Array.from({ length: n }, (_, i) => i) }); expect(at(p.ws, id).crew.nights).toHaveLength(n); }
  for (const [z] of ZONES) await p.ok("PATCH", "/api/shop", { timezone: z });
}, 60_000);
test("rooms with things still to count: no price, no proposal and no teaching until they are answered", async () => {
  const p = await signUp(); await wage(p); const b = await building(p, "Pasted", {}, []), text = "Room,Type,Size,Floor\nWomen's restroom,Restroom,200,Tile\nOffice,Office,1200,Carpet"; await p.ok("POST", `/api/buildings/${b}/rooms`, { text, save: true });
  const e = at(p.ws, b); expect(e.week.minutes).toBeGreaterThan(0); expect([e.money, e.suggested, e.bookPrice]).toEqual([null, null, null]); expect(e.open.map(o => o.room.name)).toEqual(["Women's restroom", "Office"]);
  await p.ok("PATCH", `/api/buildings/${b}`, { own_price: 900 }); expect(at(p.ws, b).money).toBeNull(); await p.ok("PATCH", `/api/buildings/${b}`, { own_price: "" });
  const no = await p.post(`/api/buildings/${b}/proposal`, {}); expect(no.status).toBe(400); expect((await no.json()).error).toMatch(/Women's restroom.*Office/);
  await p.ok("PATCH", `/api/buildings/${b}`, { stage: "job" }); await p.ok("PUT", `/api/buildings/${b}/hours`, { week: "2026-11-02", hours: 20 }); expect(firmOf(scoped(p.ws)).pace.jobs).toBe(0);
  const { rooms } = await p.ok("GET", `/api/buildings/${b}`), save = rooms.map((r: Room) => answer(r, Object.fromEntries(toCount(r).map(d => [d, 2])))); await p.ok("PUT", `/api/buildings/${b}/rooms`, { save });
  expect(firmOf(scoped(p.ws)).pace.jobs).toBe(1); expect(at(p.ws, b).money!.price).toBeGreaterThan(0); await p.ok("POST", `/api/buildings/${b}/proposal`, {});
});
test("without a wage there is no price, and it says why", async () => { const p = await signUp(), id = await building(p, "A"), r = await p.post(`/api/buildings/${id}/proposal`, {}); expect([r.status, (await r.json()).error]).toEqual([400, expect.stringContaining("wage")]); expect(at(p.ws, id).money).toBeNull(); await wage(p); const e = await building(p, "Empty", {}, []); expect((await (await p.post(`/api/buildings/${e}/proposal`, {})).json()).error).toContain("room"); });
test("your own starting times change the sums and can be put back; members can bid but not change the firm's figures", async () => {
  const p = await signUp(); await wage(p, { times: { vacuum: [10, 10, 10, 10], toilet: 60 } }); const id = await building(p, "A"); expect(at(p.ws, id).week.minutes).toBeCloseTo(296.5 - 54 - 40); await wage(p, { times: { vacuum: null, toilet: null } }); expect(at(p.ws, id).week.minutes).toBeCloseTo(296.5);
  const m = await join(p); expect((await m.call("PATCH", "/api/shop", { wage: 1 })).status).toBe(403); await building(m, "By a member"); expect((await p.call("PATCH", "/api/shop", { overhead: 60, margin: 40 })).status).toBe(400);
});
test("the sample is full: jobs with hours, one that runs over, bids in every state", async () => {
  const s = new Browser(); await s.ok("POST", "/api/sample"); const { buildings } = await s.ok("GET", "/api/buildings"), { proposals } = await s.ok("GET", "/api/proposals"), f = firmOf(scoped(buildings[0].workspace_id));
  expect(new Set(proposals.map((q: { state: string }) => q.state))).toEqual(new Set(["accepted", "open", "question", "closed"])); expect(f.pace.jobs).toBe(6); expect(f.jobs.filter(j => { const q = agreed(proposals, j.b.id); return q && track(f, j, insideOf(q).regular)?.flag; }).map(j => j.b.name)).toEqual(["Tideline Architects"]);
});
