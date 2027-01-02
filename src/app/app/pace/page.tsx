import type { Metadata } from "next";
import Link from "next/link";
import { Do } from "@/client/account-forms";
import { PasteHours, Stopwatch } from "@/client/work";
import { guess, paceOf, paceRange } from "@/engine/pace";
import { doName, GROUP_NAME, GROUPS, total } from "@/engine/work";
import { day } from "@/product/clock";
import { firmOf, hrs, timedLoad } from "@/product/estimate";
import { unitOf } from "@/product/store";
import { pageWorkspace } from "@/server/page";
export const metadata: Metadata = { title: "Your pace" };
const words = (x: number) => (Math.abs(x - 1) < 0.03 ? "about the same" : x > 1 ? `${Math.round(100 * (x - 1))}% slower` : `${Math.round(100 * (1 - x))}% faster`);
export default async function Page() {
  const ws = await pageWorkspace(), f = firmOf(ws.data), taught = f.jobs.filter(j => j.counts).sort((a, b) => b.week / b.book - a.week / a.book), out = f.jobs.filter(j => !j.counts && (j.b.stage === "job" || j.b.stage === "ended")), n = f.pace.jobs + f.pace.timed, x = (r: number) => `${Math.max(0, Math.min(100, 50 + (50 * Math.log(r)) / Math.log(3)))}%`;
  return (
    <>
      <h1>Your pace</h1><p className="lead">{n ? <>Learned from {f.pace.jobs} {f.pace.jobs === 1 ? "job" : "jobs"} and {f.pace.timed} timed {f.pace.timed === 1 ? "task" : "tasks"}. Every bid uses it.</> : <>Until you add a job or time a task, bids use the public starting times as they are. <Link href="/app/new?as=job">Add a job you clean</Link></>}</p>
      <section className="pace"><h2>Against the starting times</h2><div className="pacehead" aria-hidden="true"><span>Three times faster</span><span>The same</span><span>Three times slower</span></div>
        <ul>{GROUPS.map(g => { const p = paceOf(f.pace, g), [lo, hi] = paceRange(f.pace, g); return <li key={g}><b>{GROUP_NAME[g]}</b><span className="line" aria-hidden="true"><i className="band" style={{ left: x(lo), width: `calc(${x(hi)} - ${x(lo)})` }} /><i className="mid" style={{ left: x(p) }} /></span><span>{words(p)}<small>between {words(lo)} and {words(hi)}</small></span></li>; })}</ul><p className="soft">A wide bar means we are not sure yet. Time that task a few times, or add a job with a lot of it.</p></section>
      <section className="timing"><h2>Time a task</h2><p>Start the clock when they start, stop it when they are done. Three or four timings of the same task say more than one.</p><Stopwatch />
        {f.timings.length > 0 && <div className="scroll" tabIndex={0} role="region" aria-label="Your timings"><table><caption>Your timings</caption><thead><tr><th scope="col">Task</th><th scope="col">Took</th><th scope="col">Starting time</th><th scope="col">Where</th><th scope="col"><span className="vh">Delete</span></th></tr></thead><tbody>{f.timings.slice(0, 100).map(t => <tr key={t.id}><th scope="row">{doName(t.task)}, {unitOf(t.task, t.amount)}</th><td>{clock(t.seconds)}</td><td>{clock(60 * total(timedLoad(t, f.own)))}</td><td>{[t.note, day(t.created_at)].filter(Boolean).join(", ")}</td><td><Do path={`/api/timings/${t.id}`} method="DELETE" confirm={`Delete this timing of ${doName(t.task).toLowerCase()}?`}>Delete</Do></td></tr>)}</tbody></table></div>}</section>
      <section><h2>Jobs that teach us</h2>{taught.length ? <div className="scroll" tabIndex={0} role="region" aria-label="Jobs that teach us"><table><thead><tr><th scope="col">Job</th><th scope="col">Takes</th><th scope="col">Starting times</th><th scope="col">Our pace says</th></tr></thead><tbody>{taught.map(j => <tr key={j.b.id}><th scope="row"><Link href={`/app/b/${j.b.id}/hours`}>{j.b.name}</Link></th><td>{hrs(j.week)} h a week</td><td>{hrs(j.book)} h</td><td>{hrs(guess(f.pace, j.base).minutes)} h</td></tr>)}</tbody></table></div> : <p className="empty">None yet. A job counts when it has rooms and at least one week of hours.</p>}{out.length > 0 && <p className="soft">Not used: {out.map((j, i) => <span key={j.b.id}>{i > 0 && ", "}<Link href={`/app/b/${j.b.id}/${j.rooms.length && !j.open.length ? "hours" : ""}`}>{j.b.name}</Link> ({!j.rooms.length ? "no rooms" : !j.worked.length ? "no hours" : j.open.length ? "rooms still to count" : "left out"})</span>)}.</p>}</section>
      <details className="tool" id="sheet"><summary>Paste a time sheet for all your jobs</summary><PasteHours /></details>
    </>
  );
}
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;
