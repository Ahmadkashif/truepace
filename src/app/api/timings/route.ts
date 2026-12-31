import { api } from "@/server/api";
import { TimingIn, type TimingRow, unitOf } from "@/product/store";
export const GET = api(({ ws }) => ({ timings: ws.data.list<TimingRow>("timing", { desc: true }) }));
export const POST = api(async ({ ws, body }) => { const t = ws.data.insert<TimingRow>("timing", { ...(await body(TimingIn)), by_name: ws.userName }); ws.record("timing.added", unitOf(t.task, t.amount), undefined, `${Math.round(t.seconds)} seconds`); return { timing: t }; });
