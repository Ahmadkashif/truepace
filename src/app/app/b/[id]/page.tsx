import type { Metadata } from "next";
import { PasteRooms } from "@/client/work";
import { Walk } from "@/client/walk";
import { hourCost } from "@/engine/price";
import { firmOf } from "@/product/estimate";
import { type BuildingRow, costsOf, daysOf } from "@/product/store";
import { pageWorkspace } from "@/server/page";
export const metadata: Metadata = { title: "Rooms" };
export default async function Page({ params }: PageProps<"/app/b/[id]">) {
  const { id } = await params, ws = await pageWorkspace(), b = ws.data.get<BuildingRow>("building", id, "That building"), f = firmOf(ws.data), c = costsOf(f.shop, b), rooms = f.jobs.find(j => j.b.id === id)!.rooms;
  return <><Walk key={id} building={id} rooms={rooms} nights={daysOf(b).length} setup={b.setup} own={f.own} pace={f.pace} hourly={c && { direct: hourCost(c), share: (c.overhead + c.margin) / 100, other: b.other_cents / 100 }} /><details className="tool"><summary>Paste a room list instead</summary><PasteRooms id={id} /></details></>;
}
