import { api } from "@/server/api";
import { db } from "@/server/db";
import { assertCanDelete } from "@/product/finished";
import { BuildingChange, type BuildingRow, columns, roomsOf } from "@/product/store";
export const GET = api(({ ws, params }) => ({ building: ws.data.get<BuildingRow>("building", params.id, "That building"), rooms: roomsOf(ws.data, params.id) }));
export const PATCH = api(async ({ ws, params, body }) => {
  const old = ws.data.get<BuildingRow>("building", params.id, "That building"), c = columns(await body(BuildingChange)), b = ws.data.update<BuildingRow>("building", old.id, c);
  if (b.stage !== old.stage && b.stage !== "bid") db().prepare("update proposal set state = 'closed' where workspace_id = ? and building_id = ? and state in ('open', 'question')").run(ws.id, b.id);
  const pick = (x: BuildingRow) => Object.fromEntries(Object.keys(c).map(k => [k, x[k as keyof BuildingRow]])); ws.record(b.stage !== old.stage ? "building.stage" : "building.changed", b.name, pick(old), pick(b)); return { building: b };
});
export const DELETE = api(({ ws, params }) => { const b = ws.data.get<BuildingRow>("building", params.id, "That building"); assertCanDelete(ws, b, "A proposal for this building was accepted."); ws.data.remove("building", b.id); ws.record("building.deleted", b.name); });
