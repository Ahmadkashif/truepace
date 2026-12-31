import { api } from "@/server/api";
import { type TimingRow, unitOf } from "@/product/store";
export const DELETE = api(({ ws, params }) => { const t = ws.data.remove<TimingRow>("timing", params.id, "That timing"); ws.record("timing.deleted", unitOf(t.task, t.amount)); });
