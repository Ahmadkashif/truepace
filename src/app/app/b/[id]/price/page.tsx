import type { Metadata } from "next";
import Link from "next/link";
import { PriceForm } from "@/client/work";
import { DAYS } from "@/engine/crew";
import { paceOf } from "@/engine/pace";
import { monthly, share } from "@/engine/price";
import { GROUP_NAME, GROUPS, load, total } from "@/engine/work";
import { span } from "@/product/clock";
import { estimate, firmOf, hrs, usd } from "@/product/estimate";
import type { BuildingRow } from "@/product/store";
import { ToCountFirst } from "@/ui/to-count";
import { pageWorkspace } from "@/server/page";
export const metadata: Metadata = { title: "Price" };
export default async function Page({ params }: PageProps<"/app/b/[id]/price">) {
  const { id } = await params, ws = await pageWorkspace(); ws.data.get<BuildingRow>("building", id, "That building"); const f = firmOf(ws.data), e = estimate(f, id), b = e.job.b, m = e.money, named = (r: string) => e.job.rooms.find(x => x.id === r)?.name ?? "";
  if (!e.week.minutes) return <p className="empty">There is nothing to price yet. <Link href={`/app/b/${id}`}>Add a room</Link> with some work in it.</p>;
  if (e.open.length) return <ToCountFirst id={id} open={e.open} />;
  const base = load(e.job.lines), book = total(base), taught = f.pace.jobs + f.pace.timed, H = (w: number) => Math.round(monthly(w)), lo = H(e.week.low), hi = H(e.week.high), top = Math.max(hi, e.even, monthly(book)) * 1.12, x = (h: number) => `${Math.min(100, (100 * h) / top)}%`;
  const parts: [string, number, string][] = m ? [["Wages and payroll costs", m.labor, "labor"], ["Supplies", m.supplies, "supplies"], ...(m.other ? [[b.other_name || "Other costs", m.other, "other"] as [string, number, string]] : []), ["Overhead", m.overhead, "over"], [m.profit < 0 ? "Loss" : "Yours", m.profit, "profit"]] : [];
  return (
    <div className="price">
      <section className="figure"><h2>{m ? <>{usd(m.price)} <span>a month</span></> : "The hours are ready"}</h2>
        {m ? <p>{e.own ? <>Your own price. Worked out, it would be {usd(e.suggested!.price)}.</> : <>For {Math.round(e.hours)} hours a month at your costs, with {e.costs!.margin}% left for you.</>} {e.job.sqft > 0 && <>That is ${((m.price / 100) * 12 / e.job.sqft).toFixed(2)} a square foot a year.</>}</p> : <p><Link href="/app/costs">Type the wage you pay</Link> and the price appears here.</p>}
        {m && <><div className="stack" aria-hidden="true">{parts.filter(p => p[1] > 0).map(([n, c, k]) => <i key={n} data-k={k} style={{ flexGrow: c }} />)}</div><dl className="parts">{parts.map(([n, c, k]) => <div key={n}><dt><i data-k={k} />{n}</dt><dd>{usd(Math.round(c / 100) * 100)}{k === "profit" && `, ${Math.round(share(m))}%`}</dd></div>)}</dl></>}
      </section>
      <div className="half">
      <section className="hours-range"><h2>{Math.round(e.hours)} hours a month, probably {lo} to {hi}</h2>
        <div className="ruler" role="img" aria-label={`Between ${lo} and ${hi} hours a month, most likely ${Math.round(e.hours)}. The starting times alone say ${H(book)}.${m ? ` Above ${Math.round(e.even)} hours this price loses money.` : ""}`}><i className="band" style={{ left: x(lo), width: `calc(${x(hi)} - ${x(lo)})` }} /><i className="mid" style={{ left: x(e.hours) }} />{m && <i className="lose" style={{ left: x(e.even) }} />}{m && e.even < top && <i className="red" style={{ left: x(e.even) }} />}</div>
        <ul className="plainlist"><li>The starting times alone say {H(book)} hours{e.bookPrice && `, a price of ${usd(e.bookPrice.price)}`}.</li>{m && <li>At this price you earn nothing once it takes {Math.round(e.even)} hours a month. The chance of that is <b data-bad={e.loss > 0.25 || undefined}>{e.loss < 0.01 ? "under 1" : Math.round(100 * e.loss)} in 100</b>.</li>}<li>{taught ? <>Learned from {f.pace.jobs} of your jobs{f.pace.timed > 0 && ` and ${f.pace.timed} timed ${f.pace.timed === 1 ? "task" : "tasks"}`}. <Link href="/app/pace">See your pace</Link></> : <>Nothing of yours is in this yet. <Link href="/app/new?as=job">Add a job you clean</Link> and the range gets narrower.</>}</li></ul>
      </section>
      <section className="where"><h2>Where the time goes</h2><div className="scroll" tabIndex={0} role="region" aria-label="Where the time goes"><table><thead><tr><th scope="col">Work</th><th scope="col">Starting times</th><th scope="col">Your pace</th></tr></thead><tbody>{GROUPS.filter(g => base[g] > 0).map(g => <tr key={g}><th scope="row">{GROUP_NAME[g]}</th><td>{span(base[g])}</td><td>{span(base[g] * paceOf(f.pace, g))}</td></tr>)}<tr className="sum"><th scope="row">A week</th><td>{span(book)}</td><td>{span(e.week.minutes)}</td></tr></tbody></table></div></section>
      </div>
      <div className="half">
      <section className="crew"><h2>Send {e.crew.people} {e.crew.people === 1 ? "person" : "people"}, up to {e.crew.shift} hours each</h2><p>To be out within {b.hours_window} hours on the longest day.</p><ul className="nights">{e.crew.nights.map(n => <li key={n.day}><b>{DAYS[n.day]}</b><span className="nb" aria-hidden="true"><i style={{ width: `${(100 * n.minutes) / Math.max(1, e.crew.most)}%` }} /></span><span>{span(n.minutes)}</span>{n.extra.length > 0 && <small>{n.extra.map(t => `${t.name}, ${named(t.room)}`).join("; ")}</small>}</li>)}</ul>{e.crew.now.length > 0 && <><h3>Now and then, on a day you choose</h3><ul className="plainlist">{e.crew.now.map((t, i) => <li key={i}>{t.name}, {named(t.room)}: {span(t.minutes)}</li>)}</ul></>}</section>
      <section className="change"><h2>Change the price</h2><PriceForm id={id} wage={b.wage} margin={b.margin} other={b.other_cents / 100} other_name={b.other_name} own={b.own_cents === null ? null : b.own_cents / 100} suggested={e.suggested ? String(e.suggested.price / 100) : ""} firm={{ wage: f.shop.wage, margin: f.shop.margin }} /></section>
      </div>
      <p className="next"><Link className="button" href={`/app/b/${id}/proposal`}>On to the proposal</Link></p>
    </div>
  );
}
