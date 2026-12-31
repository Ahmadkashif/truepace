import { z } from "zod";
import { api } from "@/server/api";
import { db } from "@/server/db";
import { today } from "@/product/clock";
import { readHours } from "@/product/lists";
import { type BuildingRow, shopOf } from "@/product/store";
/** A pasted time sheet. A week that is in the sheet replaces what we had for that week. */
export const POST = api(async ({ ws, body }) => {
  const { text, save } = await body(z.object({ text: z.string().max(1_500_000), save: z.boolean().default(false) })), got = readHours(text, ws.data.list<BuildingRow>("building", { limit: 100_000 }), today(shopOf(ws.data).timezone));
  if (save && got.rows.length) { db().transaction(() => { for (const r of got.rows) { db().prepare("delete from worked where workspace_id = ? and building_id = ? and week = ?").run(ws.id, r.building_id, r.week); ws.data.insert("worked", { building_id: r.building_id, week: r.week, minutes: r.minutes, by_name: ws.userName }); } })(); ws.record("hours.list_added", null, undefined, `${got.rows.length} weeks`); }
  return got;
});
