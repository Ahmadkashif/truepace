import type { Person } from "./helpers";
let n = 0;
type R = Record<string, unknown>;
export const room = (name: string, extra: R = {}) => ({ id: `t${++n}`, name, kind: "open", count: 1, sqft: 3000, floor: "carpet", crowd: 2, items: { bin: 10 }, tasks: [{ do: "vacuum", often: { per: "week", n: 2 } }, { do: "bin", often: { per: "visit", n: 1 } }], ...extra });
export const wc = (name = "Restrooms") => room(name, { kind: "restroom", floor: "hard", count: 2, sqft: 100, items: { toilet: 2, urinal: 1, sink: 2 }, tasks: ["toilet", "urinal", "sink"].map(d => ({ do: d, often: { per: "visit", n: 1 } })) });
export const wage = (p: Person, extra: R = {}) => p.ok("PATCH", "/api/shop", { wage: 18, payroll: 14, supplies: 6, overhead: 12, margin: 20, ...extra });
export async function building(p: Person, name: string, extra: R = {}, rooms = [room("Office"), wc()]): Promise<string> { const { building: b } = await p.ok("POST", "/api/buildings", { name, setup: 10, ...extra }); if (rooms.length) await p.ok("PUT", `/api/buildings/${b.id}/rooms`, { save: rooms }); return b.id; }
export async function proposal(p: Person, name = "Mill House", extra: R = {}) { await wage(p); const id = await building(p, name, extra); return { building: id, proposal: (await p.ok("POST", `/api/buildings/${id}/proposal`, {})).proposal }; }
export const link = async (p: Person, id: string): Promise<string> => (await p.ok("POST", "/api/shares", { kind: "proposal", id, do: "make" })).link.url.split("/s/")[1];
