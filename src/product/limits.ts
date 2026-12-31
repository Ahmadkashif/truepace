import { db } from "../server/db.ts";

/** How to count each limit of your own in product.config.ts. "members" and "storageMb" are counted by the kit. */
export const counters: Record<string, (workspaceId: string) => number> = {
  /** Bids started in the last 30 days. Jobs that you already clean are free to add. */
  bids: (id) => (db().prepare("select count(*) n from audit where workspace_id = ? and action = 'bid.started' and at > strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-30 days')").get(id) as { n: number }).n,
};
