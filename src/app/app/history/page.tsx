import type { Metadata } from "next";
import { day, local, time } from "@/product/clock";
import { detail, said } from "@/product/history";
import { shopOf } from "@/product/store";
import { history } from "@/server/audit";
import { pageWorkspace } from "@/server/page";
export const metadata: Metadata = { title: "History" };
export default async function Page() {
  const ws = await pageWorkspace(), zone = shopOf(ws.data).timezone, days = new Map<string, { h: ReturnType<typeof history>[number]; at: string }[]>(); for (const h of history(ws.id, { count: 300 })) { const at = local(h.at, zone), k = at.slice(0, 10); days.set(k, [...(days.get(k) ?? []), { h, at }]); }
  return <><h1>History</h1><p className="lead">The last 300 changes, in your firm&apos;s time. The export in <a href="/app/settings">Workspace and people</a> has all of them.</p>{!days.size && <p className="empty">Nothing has happened yet.</p>}{[...days].map(([d, rows]) => <section key={d} aria-label={day(d)} className="history"><h2>{day(d)}</h2><ul>{rows.map(({ h, at }) => { const more = detail(h.after, h.before); return <li key={h.id}><time dateTime={h.at}>{time(at)}</time><p><b>{h.user_name}</b> {said(h.action)}{h.subject && `: ${h.subject}`}{more && <small>{more}</small>}</p></li>; })}</ul></section>)}</>;
}
