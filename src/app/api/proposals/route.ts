import { api } from "@/server/api";
import { proposalsOf } from "@/product/offer";
export const GET = api(({ ws }) => ({ proposals: proposalsOf(ws.data) }));
