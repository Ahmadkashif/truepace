import { randomUUID } from "node:crypto";
import { z } from "zod";
import { api } from "@/server/api";
import { check } from "@/engine/work";
import { Oops } from "@/server/errors";
import { readRooms } from "@/product/lists";
import { type BuildingRow, daysOf, RoomIn, RoomsIn, roomsOf, saveRooms } from "@/product/store";
type R = Parameters<typeof check>[0]["rooms"];
const sound = (b: BuildingRow, rooms: z.infer<typeof RoomIn>[]) => { try { check({ nights: daysOf(b).length, setup: b.setup, rooms: rooms as R }); } catch (e) { throw new Oops(400, (e as Error).message); } };
/** Saves rooms by the ids the phone gave them, so sending the same rooms twice changes nothing. */
export const PUT = api(async ({ ws, params, body }) => {
  const b = ws.data.get<BuildingRow>("building", params.id, "That building"), v = await body(RoomsIn); sound(b, v.save); saveRooms(ws, b.id, v);
  ws.record("rooms.changed", b.name, undefined, [v.save.length && `${v.save.slice(0, 5).map(r => r.name).join(", ")}${v.save.length > 5 ? ` and ${v.save.length - 5} more` : ""} saved`, v.remove.length && `${v.remove.length} removed`].filter(Boolean).join("; ")); return { rooms: roomsOf(ws.data, b.id) };
});
/** A pasted room list: looked at first, then added. */
export const POST = api(async ({ ws, params, body }) => {
  const b = ws.data.get<BuildingRow>("building", params.id, "That building"), { text, save } = await body(z.object({ text: z.string().max(1_500_000), save: z.boolean().default(false) })), got = readRooms(text);
  if (save) { if (got.rows.length > 500) throw new Oops(400, "That is more than 500 rows. Split the list."); const rooms = got.rows.map(r => ({ ...r, id: randomUUID().slice(0, 12) })); sound(b, rooms); if (rooms.length) { saveRooms(ws, b.id, { save: rooms, remove: [] }); ws.record("rooms.list_added", b.name, undefined, `${rooms.length} rows`); } }
  return got;
});
