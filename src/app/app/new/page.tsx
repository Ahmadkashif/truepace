import type { Metadata } from "next";
import { NewBuilding } from "@/client/work";
import type { BuildingRow } from "@/product/store";
import { usage } from "@/server/plans";
import { pageWorkspace } from "@/server/page";
export const metadata: Metadata = { title: "New building" };
export default async function Page({ searchParams }: PageProps<"/app/new">) {
  const ws = await pageWorkspace(), { as } = await searchParams, job = as === "job", list = ws.data.list<BuildingRow>("building", { order: "name", limit: 1000 }), bids = usage(ws.id).find(u => u.name === "bids");
  return <div className="narrow"><h1>{job ? "Add a job you clean" : "New bid"}</h1><p>{job ? "Use one whose hours you trust. After this you add its rooms." : "The name is enough to start. The rest can wait until after the walk."}</p><NewBuilding stage={job ? "job" : "bid"} copies={list.map(b => [b.id, b.name])} />{bids && <p className="soft">{bids.used} of {bids.max} bids used in the last 30 days. Jobs you already clean don&apos;t count.</p>}</div>;
}
