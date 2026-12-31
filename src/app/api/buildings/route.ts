import { randomUUID } from "node:crypto";
import { api } from "@/server/api";
import { Oops } from "@/server/errors";
import { standing, usage } from "@/server/plans";
import { monday, today } from "@/product/clock";
import { type BuildingRow, columns, NewBuilding, roomsOf, saveRooms, shopOf } from "@/product/store";
export const GET = api(({ ws }) => ({ buildings: ws.data.list<BuildingRow>("building", { desc: true, limit: 5000 }) }));
export const POST = api(async ({ ws, body }) => {
  const { from, hours, ...v } = await body(NewBuilding), shop = shopOf(ws.data);
  if (v.stage === "bid") { const u = usage(ws.id).find(x => x.name === "bids")!; if (u.used >= u.max) throw new Oops(402, `The ${standing(ws.id).plan.name} plan has room for ${u.max} new bids in 30 days. Choose a bigger plan, or wait until an older one drops out.`, "plan_limit"); }
  const copy = from ? ws.data.get<BuildingRow>("building", from, "The building to copy") : null, rooms = copy ? roomsOf(ws.data, copy.id) : [];
  const b = ws.data.insert<BuildingRow>("building", { setup: shop.setup, ...(copy && { days: copy.days, setup: copy.setup, hours_window: copy.hours_window }), ...columns(v) });
  if (rooms.length) saveRooms(ws, b.id, { save: rooms.map(r => ({ ...r, id: randomUUID().slice(0, 8) })), remove: [] });
  if (hours) ws.data.insert("worked", { building_id: b.id, week: monday(today(shop.timezone)), minutes: Math.round(hours * 60), by_name: ws.userName });
  ws.record(v.stage === "bid" ? "bid.started" : "job.added", b.name); return { building: b };
});
