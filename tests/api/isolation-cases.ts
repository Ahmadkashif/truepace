import { pdf, type Person, upload } from "./helpers";
import { building, proposal, room } from "./shop";

/**
 * One line for each address with an id in it. `make` creates the thing as its owner and returns its address.
 * The isolation test tries every method on it from another workspace. A route that is missing here fails the test.
 */
export const cases: Record<string, { make: (p: Person) => Promise<string>; change?: unknown }> = {
  "/api/files/[id]": { make: async (p) => `/api/files/${(await p.ok("POST", "/api/files", upload("secret.pdf", pdf))).file.id}` },
  "/api/buildings/[id]": { make: async (p) => `/api/buildings/${await building(p, "SECRET-A tower")}`, change: { name: "stolen" } },
  "/api/buildings/[id]/rooms": { make: async (p) => `/api/buildings/${await building(p, "SECRET-A tower")}/rooms`, change: { save: [room("stolen")], text: "Room,Sq ft\nOffice,100", remove: [] } },
  "/api/buildings/[id]/hours": { make: async (p) => { const id = await building(p, "SECRET-A tower"); await p.ok("PUT", `/api/buildings/${id}/hours`, { week: "2026-11-02", hours: 9 }); return `/api/buildings/${id}/hours?week=2026-11-02`; }, change: { week: "2026-11-02", hours: 1 } },
  "/api/buildings/[id]/proposal": { make: async (p) => `/api/buildings/${(await proposal(p, "SECRET-A tower")).building}/proposal`, change: {} },
  "/api/timings/[id]": { make: async (p) => `/api/timings/${(await p.ok("POST", "/api/timings", { task: "toilet", amount: 2, seconds: 400, note: "SECRET-A" })).timing.id}` },
  "/api/proposals/[id]": { make: async (p) => `/api/proposals/${(await proposal(p, "SECRET-A tower")).proposal.id}`, change: { do: "won" } },
  "/api/proposals/[id]/file": { make: async (p) => `/api/proposals/${(await proposal(p, "SECRET-A tower")).proposal.id}/file` },
};

/** Routes that do not need a workspace. Everything else must answer 401 to a stranger. */
export const open = ["/api/auth/[...all]", "/api/health", "/api/sample", "/api/billing/webhook", "/api/shared/[token]", "/api/contact"];
