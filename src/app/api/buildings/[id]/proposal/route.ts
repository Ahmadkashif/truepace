import { api } from "@/server/api";
import { makeProposal, NewProposal } from "@/product/offer";
export const POST = api(async ({ ws, params, body }) => { ws.data.get("building", params.id, "That building"); return { proposal: makeProposal(ws, params.id, await body(NewProposal)) }; });
