import type { ReactNode } from "react";
import { Nav } from "@/client/nav";
import type { BuildingRow } from "@/product/store";
import { pageWorkspace } from "@/server/page";
import { dayList } from "@/product/offer";
import { notFound } from "next/navigation";
const STAGE = { bid: "Bid", job: "Job", ended: "Ended", lost: "Lost" };
export default async function Layout({ children, params }: LayoutProps<"/app/b/[id]">) {
  const { id } = await params, ws = await pageWorkspace(), b = ws.data.find<BuildingRow>("building", id); if (!b) notFound();
  return <><header className="place"><p className="stage" data-stage={b.stage}>{STAGE[b.stage]}</p><h1>{b.name}</h1><p>{[b.customer, dayList(JSON.parse(b.days) as number[])].filter(Boolean).join(", ")}</p><Nav label={b.name} links={[[`/app/b/${id}`, "Rooms"], [`/app/b/${id}/price`, "Price"], [`/app/b/${id}/proposal`, "Proposal"], [`/app/b/${id}/hours`, "Hours"], [`/app/b/${id}/details`, "Details"]]} /></header>{children as ReactNode}</>;
}
