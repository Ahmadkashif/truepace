import { visitor } from "@/server/api";
import { db } from "@/server/db";
import { Answer, answerProposal, shownOf } from "@/product/offer";
import { proposalPdf } from "@/product/paper";
import type { ProposalRow } from "@/product/store";
/** The customer's copy, as a file. */
export const GET = visitor<ProposalRow>("proposal", async ({ visit: { row: p } }) => new Response(await proposalPdf(p.number, shownOf(p), p.state === "accepted" ? { name: p.answer_name!, at: p.answered_at! } : undefined), { headers: { "content-type": "application/pdf", "content-disposition": `attachment; filename="proposal-${p.number}.pdf"`, "cache-control": "no-store" } }));
/** The customer's answer: yes, or a question. */
export const POST = visitor<ProposalRow>("proposal", async ({ visit, body }) => {
  const a = await body(Answer), zone = (db().prepare("select timezone from shop where workspace_id = ?").get(visit.workspaceId) as { timezone: string } | undefined)?.timezone ?? "America/New_York";
  answerProposal(visit.workspaceId, visit.row, a, zone); visit.record(a.name, a.answer === "yes" ? "proposal.accepted" : "proposal.question", `${shownOf(visit.row).building}, proposal ${visit.row.number}`, undefined, a.note || undefined);
});
