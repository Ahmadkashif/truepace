import type { Metadata } from "next";
import { Do } from "@/client/account-forms";
import { BuildingForm } from "@/client/work";
import { askOwner, canDelete } from "@/product/finished";
import { type BuildingRow, daysOf } from "@/product/store";
import { pageWorkspace } from "@/server/page";
export const metadata: Metadata = { title: "Details" };
export default async function Page({ params }: PageProps<"/app/b/[id]/details">) {
  const { id } = await params, ws = await pageWorkspace(), b = ws.data.get<BuildingRow>("building", id, "That building"), move = (stage: string, text: string) => <Do path={`/api/buildings/${id}`} method="PATCH" body={{ stage }}>{text}</Do>;
  return <div className="narrow"><h2>Details</h2><BuildingForm b={{ ...b, days: daysOf(b) }} />
    <section><h2>Where it stands</h2><p className="acts">{b.stage === "bid" ? <>{move("lost", "We lost this bid")}{move("job", "We clean it now")}</> : b.stage === "job" ? move("ended", "We stopped cleaning it") : move(b.stage === "lost" ? "bid" : "job", b.stage === "lost" ? "Open the bid again" : "We clean it again")}</p><p className="soft">You can move it back at any time. A job that ended still teaches your pace.</p></section>
    <section><h2>Delete</h2>{canDelete(ws, b) ? <><p>Its rooms, hours and proposals go with it.</p><Do path={`/api/buildings/${id}`} method="DELETE" confirm={`Delete ${b.name} with its rooms, hours and proposals? This can't be undone.`} then="/app">Delete this building</Do></> : <p>A proposal for this building was accepted. {askOwner(ws)}</p>}</section></div>;
}
