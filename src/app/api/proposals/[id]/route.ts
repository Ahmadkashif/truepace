import { z } from "zod";
import { api } from "@/server/api";
import { Oops } from "@/server/errors";
import { shownOf, win } from "@/product/offer";
import type { ProposalRow } from "@/product/store";
export const PATCH = api(async ({ ws, params, body }) => {
  const p = ws.data.get<ProposalRow>("proposal", params.id, "That proposal"), { do: what } = await body(z.object({ do: z.enum(["won", "withdraw"]) })), name = `${shownOf(p).building}, proposal ${p.number}`;
  if (p.state !== "open" && p.state !== "question") throw new Oops(409, "This proposal is not open any more.");
  if (what === "won") { win(ws.id, p, ws.userName, "Marked as accepted by us."); ws.record("proposal.won", name); } else { ws.data.update("proposal", p.id, { state: "closed" }); ws.record("proposal.withdrawn", name); }
  return { proposal: ws.data.get<ProposalRow>("proposal", p.id) };
});
