import type { Metadata } from "next";
import Link from "next/link";
import { Do, ShareLink } from "@/client/account-forms";
import { ProposalForm } from "@/client/work";
import { date } from "@/product/clock";
import { estimate, firmOf, usd } from "@/product/estimate";
import { proposalsOf, shownOf } from "@/product/offer";
import type { BuildingRow } from "@/product/store";
import { pageWorkspace } from "@/server/page";
import { getShare } from "@/server/share";
import { Paper } from "@/ui/paper";
import { ToCountFirst } from "@/ui/to-count";
export const metadata: Metadata = { title: "Proposal" };
const WORD = { open: "With the customer", question: "They asked something", accepted: "Accepted", replaced: "Replaced by a newer one", closed: "Closed" };
export default async function Page({ params }: PageProps<"/app/b/[id]/proposal">) {
  const { id } = await params, ws = await pageWorkspace(), b = ws.data.get<BuildingRow>("building", id, "That building"), ps = proposalsOf(ws.data, id), p = ps.find(x => x.state !== "replaced" && x.state !== "closed") ?? ps[0], f = firmOf(ws.data), e = estimate(f, id), live = p && (p.state === "open" || p.state === "question"), s = p && shownOf(p);
  const mail = s && `mailto:${encodeURIComponent(b.email)}?subject=${encodeURIComponent(`Cleaning proposal for ${s.building}`)}&body=${encodeURIComponent(`Hello,\n\nHere is our proposal for cleaning ${s.building}. The price is ${usd(s.price)} a month and holds until ${date(s.until)}.\n\n[Paste the link here, or attach the PDF]\n\n${ws.name}`)}`;
  return (
    <div className="offer">
      <div className="side">
        {p && s && <section aria-labelledby="cu"><h2 id="cu">Proposal {p.number}: {WORD[p.state].toLowerCase()}</h2>
          {p.state === "question" && <blockquote><p>{p.answer_note}</p><footer>{p.answer_name}</footer></blockquote>}{p.state === "accepted" && <p>Accepted by {p.answer_name} on {date(p.answered_on!)}.{p.answer_note && ` "${p.answer_note}"`}</p>}
          <p className="acts"><a className="button" href={`/api/proposals/${p.id}/file`} download>Download the PDF</a>{live && <a className="button plain" href={mail}>Write the email</a>}</p>
          {live && <><h3>A link your customer can answer</h3><p>They see the proposal below, never your hours, wage or margin. They can accept it or ask a question.</p><ShareLink kind="proposal" id={p.id} link={getShare(ws, "proposal", p.id)} />
            <h3>They told you in person?</h3><p className="acts"><Do path={`/api/proposals/${p.id}`} method="PATCH" body={{ do: "won" }} confirm={`Mark proposal ${p.number} as accepted? ${b.name} becomes a job at ${usd(p.price_cents)} a month.`}>They said yes</Do><Do path={`/api/proposals/${p.id}`} method="PATCH" body={{ do: "withdraw" }} confirm={`Withdraw proposal ${p.number}? Its link stops working for an answer.`}>Withdraw it</Do></p></>}
          {p.state === "accepted" && <p><Link href={`/app/b/${id}/hours`}>Add the hours it really takes</Link></p>}
        </section>}
        {e.money ? <section aria-labelledby="mk"><h2 id="mk">{p ? "Make a new version" : "Make the proposal"}</h2><p>It uses the rooms and the price as they stand now, {usd(e.money.price)} a month.{live && " The one that is out is replaced."}</p>{!b.customer && <p>No customer is named yet. <Link href={`/app/b/${id}/details`}>Add the customer</Link></p>}<ProposalForm id={id} again={!!p} /></section>
          : e.open.length ? <ToCountFirst id={id} open={e.open} /> : <p className="empty">{e.week.minutes ? <><Link href="/app/costs">Type the wage you pay</Link> first. Then there is a price to propose.</> : <><Link href={`/app/b/${id}`}>Add a room</Link> with work in it first.</>}</p>}
        {ps.length > 1 && <section><h2>Earlier versions</h2><ul className="plainlist">{ps.filter(x => x.id !== p.id).map(x => <li key={x.id}><a href={`/api/proposals/${x.id}/file`} download>Proposal {x.number}</a>, {usd(x.price_cents)}, {WORD[x.state].toLowerCase()}</li>)}</ul></section>}
      </div>
      {s && <Paper s={s} number={p.number} />}
    </div>
  );
}
