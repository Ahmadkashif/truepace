import type { Metadata } from "next";
import Link from "next/link";
import { Do } from "@/client/account-forms";
import { HoursForm, Teach } from "@/client/work";
import { share } from "@/engine/price";
import { addDays, date, monday, today } from "@/product/clock";
import { firmOf, hrs, track, usd } from "@/product/estimate";
import { agreed, insideOf, proposalsOf } from "@/product/offer";
import type { BuildingRow } from "@/product/store";
import { pageWorkspace } from "@/server/page";
export const metadata: Metadata = { title: "Hours" };
export default async function Page({ params }: PageProps<"/app/b/[id]/hours">) {
  const { id } = await params, ws = await pageWorkspace(), b = ws.data.get<BuildingRow>("building", id, "That building"), f = firmOf(ws.data), j = f.jobs.find(x => x.b.id === id)!, p = agreed(proposalsOf(ws.data), id), t = track(f, j, p ? insideOf(p).regular : null), now = today(f.shop.timezone), top = Math.max(t?.said ?? 0, ...j.worked.map(w => w.minutes), 1) * 1.1, weeks = j.worked.slice(0, 16).reverse();
  if (b.stage === "bid" || b.stage === "lost") return <p className="empty">Hours start when you clean the building. If you already do, <Link href={`/app/b/${id}/details`}>say so in the details</Link>.</p>;
  return (
    <div className="hours">
      {t ? <section className="verdict" data-flag={t.flag || undefined}><h2>{t.said ? (t.flag ? `${hrs(t.now)} hours a week, and the bid said ${hrs(t.said)}` : `${hrs(t.now)} hours a week, close to the ${hrs(t.said)} in the bid`) : `${hrs(t.now)} hours a week`}</h2>
        {t.flag && <p>That is {Math.round(100 * t.over)}% over. {t.extra > 0 && <>The extra hours cost you {usd(Math.round(t.extra / 100) * 100)} a month.</>}</p>}
        {t.left && <p>At {usd(b.price_cents!)} a month {t.left.profit < 0 ? <b data-bad>you lose {usd(Math.round(-t.left.profit / 100) * 100)} a month</b> : <b>{usd(Math.round(t.left.profit / 100) * 100)} a month is left for you, {Math.round(share(t.left))}%</b>}. {t.fair && t.fair.price > b.price_cents! ? <>A price that fits these hours and your margin is <b>{usd(t.fair.price)}</b>.</> : "The price covers your margin."}</p>}
        {!b.price_cents && <p>Add what you charge and we show what is left. <Link href={`/app/b/${id}/proposal`}>Make a proposal</Link> or type the price when you add a job.</p>}
        {t.flag && <p>Before you ask for more, <Link href={`/app/b/${id}`}>look at the rooms</Link>. Has the customer added work since the walk?</p>}</section> : <p className="empty">No hours yet. Add the first full week below, or <Link href="/app/pace#sheet">paste your time sheet</Link> for every job at once.</p>}
      {weeks.length > 0 && <section><h2>Week by week</h2><div className="weeks" role="img" aria-label={`Hours by week: ${weeks.map(w => `${date(w.week)}, ${hrs(w.minutes)}`).join("; ")}${t?.said ? `. The bid said ${hrs(t.said)}` : ""}`}>{!!t?.said && <span className="saidline" style={{ bottom: `${(100 * t.said) / top}%` }}><b>Bid {hrs(t.said)}</b></span>}{weeks.map(w => <i key={w.id} data-over={(t?.said && w.minutes > t.said * 1.1) || undefined} style={{ height: `${(100 * w.minutes) / top}%` }} />)}</div>
        <details className="tool"><summary>All {j.worked.length} weeks</summary><div className="scroll" tabIndex={0} role="region" aria-label="Weeks"><table><thead><tr><th scope="col">Week of</th><th scope="col">Hours</th><th scope="col">Added by</th><th scope="col"><span className="vh">Delete</span></th></tr></thead><tbody>{j.worked.map(w => <tr key={w.id}><th scope="row">{date(w.week)}</th><td>{hrs(w.minutes)}</td><td>{w.by_name}</td><td><Do path={`/api/buildings/${id}/hours?week=${w.week}`} method="DELETE" confirm={`Delete the hours of the week of ${date(w.week)}?`}>Delete</Do></td></tr>)}</tbody></table></div></details></section>}
      <section><h2>Add a week</h2><p>A week you had already is replaced.</p><HoursForm id={id} week={addDays(monday(now), -7)} max={now} /></section>
      <section><h2>Does it teach us?</h2><p>Leave a job out if its hours are not normal, for example during building work.</p><Teach key={b.teaches} id={id} on={!!b.teaches} />{j.week > 0 && !j.rooms.length && <p className="wrong">It teaches nothing until <Link href={`/app/b/${id}`}>its rooms are in</Link>.</p>}{j.week > 0 && j.open.length > 0 && <p className="wrong">It teaches nothing until <Link href={`/app/b/${id}#count`}>its rooms are counted</Link>.</p>}</section>
    </div>
  );
}
