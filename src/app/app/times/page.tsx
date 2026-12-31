import type { Metadata } from "next";
import { TimesForm } from "@/client/work";
import { changedOf, shopOf } from "@/product/store";
import { pageWorkspace } from "@/server/page";
import { Source } from "@/ui/source";
export const metadata: Metadata = { title: "Starting times" };
export default async function Page() {
  const ws = await pageWorkspace(); return <><h1>Starting times</h1><p className="lead">What every bid begins with. Your pace then moves these up or down, so you rarely need to touch them.</p><Source /><TimesForm own={changedOf(shopOf(ws.data)) as Record<string, number | number[]>} edit={ws.role === "owner"} /></>;
}
