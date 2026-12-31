import { api } from "@/server/api";
import { shownOf } from "@/product/offer";
import { proposalPdf } from "@/product/paper";
import type { ProposalRow } from "@/product/store";
export const GET = api(async ({ ws, params }) => { const p = ws.data.get<ProposalRow>("proposal", params.id, "That proposal"); return pdfFile(await proposalPdf(p.number, shownOf(p), p.state === "accepted" ? { name: p.answer_name!, at: p.answered_at! } : undefined), p.number); });
const pdfFile = (b: Uint8Array<ArrayBuffer>, n: number) => new Response(b, { headers: { "content-type": "application/pdf", "content-disposition": `attachment; filename="proposal-${n}.pdf"`, "cache-control": "no-store" } });
