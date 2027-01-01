import { local, ZONES } from "../product/clock.ts";
import { shopOf } from "../product/store.ts";
import { db } from "./db.ts";
import { scoped } from "./scoped.ts";

/** Used while the firm has not saved anything yet. */
export const DEFAULT_ZONE = "America/New_York";
type In = { id: string };

/** The zone that the firm chose. It is kept with the firm's other settings. */
export function zoneOf(ws: In): { zone: string; known: boolean } {
  const r = db().prepare("select timezone from shop where workspace_id = ?").get(ws.id) as { timezone: string } | undefined;
  return { zone: r?.timezone ?? DEFAULT_ZONE, known: !!r };
}
export function setZone(ws: In, zone: string) {
  const data = scoped(ws.id);
  data.update("shop", shopOf(data).id, { timezone: zone });
}

/** For a new workspace: the zone in our list whose clock is the same as the browser's, in winter and in summer. */
export function firstZone(ws: In, headers: Headers) {
  const given = headers.get("x-time-zone"), year = new Date().getUTCFullYear();
  if (!given) return;
  try {
    const clock = (zone: string) => ["01", "07"].map((m) => local(`${year}-${m}-15T12:00:00Z`, zone)).join(), same = clock(given);
    const zone = ZONES.find(([z]) => z === given)?.[0] ?? ZONES.find(([z]) => clock(z) === same)?.[0];
    if (zone) setZone(ws, zone);
  } catch { /* not a zone */ }
}

/** The day of a moment in this workspace, such as "2027-01-04". */
export const dayOf = (ws: In, moment: string | number | Date): string => local(new Date(moment), zoneOf(ws).zone).slice(0, 10);
/** Today in this workspace. */
export const today = (ws: In) => dayOf(ws, Date.now());
