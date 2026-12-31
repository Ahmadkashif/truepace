import type { Metadata } from "next";
import { AnswerForm } from "@/client/work";
import { date, today } from "@/product/clock";
import { usd } from "@/product/estimate";
import { shownOf } from "@/product/offer";
import type { ProposalRow } from "@/product/store";
import { db } from "@/server/db";
import { pageShare } from "@/server/page";
import { Paper } from "@/ui/paper";
export const metadata: Metadata = { title: "Cleaning proposal", robots: "noindex" };
/** What the customer sees: the proposal and one answer. Nothing about hours, wages or margin is read here. */
export default async function Page({ params }: PageProps<"/s/[token]">) {
  const { token } = await params, { row: p, workspaceId } = await pageShare<ProposalRow>("proposal", token), s = shownOf(p), zone = (db().prepare("select timezone from shop where workspace_id = ?").get(workspaceId) as { timezone: string } | undefined)?.timezone ?? "America/New_York", late = s.until < today(zone), open = p.state === "open" || p.state === "question";
  return (
    <main className="customer"><Paper s={s} number={p.number} page />
      <section className="answer" aria-labelledby="an"><h2 id="an">{p.state === "accepted" ? `Accepted by ${p.answer_name}` : !open ? "This proposal is no longer open" : late ? "This price has run out" : "Your answer"}</h2>
        {p.state === "accepted" ? <p>On {date(p.answered_at!)}. {s.firm.name} will be in touch about the first day.</p> : p.state === "replaced" ? <p>There is a newer version. Ask {s.firm.name} for its link.</p> : !open || late ? <p>Ask {s.firm.name} for a new one.</p> : <>{p.state === "question" && <p role="status">Your question was sent: &quot;{p.answer_note}&quot; You can still accept, or ask something else.</p>}<AnswerForm token={token} price={usd(p.price_cents)} /></>}
        <p><a href={`/api/shared/${token}`} download>Download as a PDF</a></p>
      </section>
    </main>
  );
}
