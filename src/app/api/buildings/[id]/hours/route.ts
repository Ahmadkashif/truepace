import { z } from "zod";
import { api } from "@/server/api";
import { notFound } from "@/server/errors";
import { monday } from "@/product/clock";
import { type BuildingRow, Hours, type WorkedRow } from "@/product/store";
const find = (ws: { data: { list: Function } }, building: string, week: string) => (ws.data.list("worked", { where: { building_id: building, week } }) as WorkedRow[])[0];
export const PUT = api(async ({ ws, params, body }) => {
  const b = ws.data.get<BuildingRow>("building", params.id, "That building"), v = await body(Hours), week = monday(v.week), minutes = Math.round(v.hours * 60), old = find(ws, b.id, week);
  const row = old ? ws.data.update("worked", old.id, { minutes, by_name: ws.userName }) : ws.data.insert("worked", { building_id: b.id, week, minutes, by_name: ws.userName });
  ws.record("hours.saved", `${b.name}, week of ${week}`, old && { hours: old.minutes / 60 }, { hours: v.hours }); return { row };
});
export const DELETE = api(({ ws, params, req }) => { const b = ws.data.get<BuildingRow>("building", params.id, "That building"), old = find(ws, b.id, z.iso.date().safeParse(new URL(req.url).searchParams.get("week")).data ?? ""); if (!old) throw notFound("That week"); ws.data.remove("worked", old.id); ws.record("hours.deleted", `${b.name}, week of ${old.week}`, { hours: old.minutes / 60 }); });
