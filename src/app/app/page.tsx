import type { Metadata } from "next";
import Link from "next/link";
import { type Estimate, estimate, firmOf, hrs, type Job, track, usd } from "@/product/estimate";
import { agreed, insideOf, proposalsOf } from "@/product/offer";
import { pageWorkspace } from "@/server/page";
import { share } from "@/engine/price";

export const metadata: Metadata = { title: "Board" };
const STATE = { open: "With the customer", question: "Has a question", accepted: "Accepted", replaced: "Replaced", closed: "Closed" };
export default async function Page() {
  const ws = await pageWorkspace(), f = firmOf(ws.data), ps = proposalsOf(ws.data), by = (s: string) => f.jobs.filter(j => j.b.stage === s).sort((a, b) => b.b.created_at.localeCompare(a.b.created_at));
  const jobs = by("job").map(j => { const p = agreed(ps, j.b.id); return { j, t: track(f, j, p ? insideOf(p).regular : null) }; }).sort((a, b) => Number(b.t?.flag ?? 0) - Number(a.t?.flag ?? 0)), bids = by("bid"), old = [...by("ended"), ...by("lost")], over = jobs.filter(x => x.t?.flag), asked = ps.filter(p => p.state === "question");
  const steps: [string, string, string, boolean][] = [["/app/costs", "Type what an hour costs you", "Your wage, payroll costs, overhead and margin. Two minutes.", !!f.shop.wage], ["/app/new?as=job", "Add a building you already clean", "Its rooms and the hours it really takes. This is what teaches us your crew.", f.jobs.some(j => j.counts)], ["/app/new", "Walk the building you want to win", "Room by room on your phone. The price grows as you walk.", bids.length + jobs.length > 1 && ps.length > 0]], todo = steps.filter(s => !s[3]);
  const max = Math.max(1, ...jobs.map(({ t }) => Math.max(t?.now ?? 0, t?.said ?? 0)));
  return (
    <>
      <div className="head"><h1>Board</h1><p className="acts"><Link className="button" href="/app/new">New bid</Link><Link className="button plain" href="/app/new?as=job">Add a job you clean</Link></p></div>
      {todo.length > 0 && !ws.sample && <section className="start" aria-labelledby="st"><h2 id="st">{todo.length === 3 ? "Three steps to your first price" : `${todo.length} ${todo.length === 1 ? "step" : "steps"} left to a price on your own pace`}</h2><ol>{steps.map(([href, t, d, done]) => <li key={t} data-done={done || undefined}>{done ? <b>{t}</b> : <Link href={href}>{t}</Link>}<p>{done ? "Done." : d}</p></li>)}</ol></section>}
      {(over.length > 0 || asked.length > 0) && <section className="look" aria-labelledby="lk"><h2 id="lk">Look at these first</h2><ul>
        {asked.map(p => { const b = f.jobs.find(j => j.b.id === p.building_id)!.b; return <li key={p.id}><Link href={`/app/b/${b.id}/proposal`}>{b.name}</Link> <span>{p.answer_name} asks: {p.answer_note}</span></li>; })}
        {over.map(({ j, t }) => <li key={j.b.id}><Link href={`/app/b/${j.b.id}/hours`}>{j.b.name}</Link> <span>takes {hrs(t!.now)} hours a week, and the bid said {hrs(t!.said)}. The extra costs you {usd(Math.round(t!.extra / 100) * 100)} a month{t!.left && t!.left.profit < 0 ? ", and the job now loses money" : ""}.</span></li>)}
      </ul></section>}
      <section aria-labelledby="bi"><h2 id="bi">Bids</h2>
        {bids.length ? <ul className="bids">{bids.map(j => { const e: Estimate = estimate(f, j.b.id), p = ps.find(x => x.building_id === j.b.id && (x.state === "open" || x.state === "question")); return <li key={j.b.id}><Link href={`/app/b/${j.b.id}`}><b>{j.b.name}</b></Link><span className="who">{j.b.customer}</span><span>{j.sqft ? `${j.sqft.toLocaleString("en-US")} sq ft` : "Not walked yet"}</span><span>{e.week.minutes > 0 && `${hrs(e.week.minutes)} hours a week`}</span><strong>{p ? usd(p.price_cents) : e.money ? usd(e.money.price) : e.open.length ? <Link href={`/app/b/${j.b.id}#count`}>Needs counts</Link> : e.week.minutes ? <Link href="/app/costs">Needs your wage</Link> : ""}</strong><em data-state={p?.state ?? "draft"}>{p ? STATE[p.state] : "Not sent yet"}</em></li>; })}</ul> : <p className="empty">No bids are open. <Link href="/app/new">Start one</Link> when a customer asks for a price.</p>}
      </section>
      <section aria-labelledby="jo"><h2 id="jo">Jobs you clean</h2>
        {jobs.length ? <><p className="key"><i className="k-said" /> hours in the bid <i className="k-now" /> hours it takes now</p><ul className="jobs">{jobs.map(({ j, t }) => <Row key={j.b.id} j={j} t={t} max={max} />)}</ul></> : <p className="empty">Add a building you clean now and the hours it takes. Two or three are enough to see how your crew compares with the starting times.</p>}
      </section>
      {old.length > 0 && <details className="old"><summary>Lost bids and ended jobs ({old.length})</summary><ul className="bids">{old.map(j => <li key={j.b.id}><Link href={`/app/b/${j.b.id}`}><b>{j.b.name}</b></Link><span className="who">{j.b.customer}</span><span>{j.sqft.toLocaleString("en-US")} sq ft</span><em>{j.b.stage === "lost" ? "Lost" : "Ended"}</em></li>)}</ul></details>}
    </>
  );
}
function Row({ j, t, max }: { j: Job; t: ReturnType<typeof track>; max: number }) {
  return <li data-flag={t?.flag || undefined}><Link href={`/app/b/${j.b.id}/hours`}><b>{j.b.name}</b></Link>
    <div className="bars" aria-hidden="true">{!!t?.said && <i className="k-said" style={{ width: `${(100 * t.said) / max}%` }} />}{t && <i className="k-now" style={{ width: `${(100 * t.now) / max}%` }} />}</div>
    <p>{t ? <>{hrs(t.now)} hours a week{t.said ? `, bid at ${hrs(t.said)}` : ", from before you used TruePace"}</> : "No hours yet"}</p>
    <p className="left">{t?.left ? <>{usd(j.b.price_cents!)} a month, <b data-bad={t.left.profit < 0 || undefined}>{t.left.profit < 0 ? `loses ${usd(Math.round(-t.left.profit / 100) * 100)}` : `keeps ${Math.round(share(t.left))}%`}</b></> : j.b.price_cents ? `${usd(j.b.price_cents)} a month` : ""}</p></li>;
}
