import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { db } from "@/server/db";
import { join, type Person, signUp } from "./helpers";
import { building, proposal } from "./shop";

const mark = (id: string) => (db().prepare("select finished_at v from building where id = ?").get(id) as { v: string | null }).v;
const remove = async (p: Person, id: string) => { const r = await p.call("DELETE", `/api/buildings/${id}`); return [r.status, r.status === 200 ? "" : (await r.json()).error]; };
const refused = (o: Person) => [403, `A proposal for this building was accepted. Only an owner can delete it. Ask ${o.email.split("@")[0]}.`];

test("a member deletes a building until a proposal is accepted, then only an owner does", async () => {
  const o = await signUp(), m = await join(o), { building: id, proposal: p } = await proposal(o);
  expect(mark(id)).toBeNull(); expect(await remove(m, await building(m, "Typed twice"))).toEqual([200, ""]);
  const other = await proposal(o, "Dock Street"); expect(await remove(m, other.building)).toEqual([200, ""]); // sent, and nobody accepted it
  await m.ok("PATCH", `/api/proposals/${p.id}`, { do: "won" }); const at = mark(id); expect(at).not.toBeNull(); expect(await remove(m, id)).toEqual(refused(o));
  // the mark stays when the job ends or a new bid starts
  for (const stage of ["ended", "job", "lost", "bid"]) { await m.ok("PATCH", `/api/buildings/${id}`, { stage }); expect(await remove(m, id)).toEqual(refused(o)); }
  await m.ok("POST", `/api/buildings/${id}/proposal`, {}); expect(await remove(m, id)).toEqual(refused(o)); expect(mark(id)).toBe(at);
  expect(db().prepare("select count(*) n from audit where workspace_id = ? and action = 'building.deleted'").get(o.ws)).toEqual({ n: 2 });
  const stranger = await signUp(); expect((await remove(stranger, id))[0]).toBe(404);
  expect(await remove(o, id)).toEqual([200, ""]); expect(db().prepare("select count(*) n from proposal where building_id = ?").get(id)).toEqual({ n: 0 });
});

test("the upgrade marks buildings whose proposal was accepted before it", async () => {
  const o = await signUp(), won = await proposal(o, "Won"), open = await proposal(o, "Open"), shut = await proposal(o, "Withdrawn");
  await o.ok("PATCH", `/api/proposals/${won.proposal.id}`, { do: "won" }); await o.ok("PATCH", `/api/proposals/${shut.proposal.id}`, { do: "withdraw" });
  db().exec("drop trigger building_finished; drop trigger building_finished_new; alter table building drop column finished_at"); db().exec(readFileSync("migrations/0102_finished.sql", "utf8"));
  const { answered_at } = db().prepare("select answered_at from proposal where id = ?").get(won.proposal.id) as { answered_at: string };
  expect([won, open, shut].map((x) => mark(x.building))).toEqual([answered_at, null, null]);
});
