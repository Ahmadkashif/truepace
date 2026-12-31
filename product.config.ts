/** Everything a product changes first. Safe to import anywhere: no secrets here. */
export type Limits = { members: number; storageMb: number } & Record<string, number>;
export type Plan = {
  id: string;
  name: string;
  /** Shown to buyers. The amount charged is set in Stripe under the price id. */
  monthly: number;
  currency: string;
  /** Name of the environment variable that holds the Stripe price id. */
  stripePriceEnv?: string;
  limits: Limits;
};

export const product = {
  name: "TruePace",
  /** Short, lower case. Used for cookies and file names. */
  slug: "truepace",
  port: 5239,
  trialDays: 30,
  /** What a new workspace gets during its trial, and what a sample workspace gets. */
  trial: { id: "trial", name: "Free trial", monthly: 0, currency: "USD", limits: { members: 10, storageMb: 200, bids: 100 } } as Plan,
  plans: [
    { id: "solo", name: "Solo", monthly: 39, currency: "USD", stripePriceEnv: "STRIPE_PRICE_SOLO", limits: { members: 1, storageMb: 500, bids: 15 } },
    { id: "crew", name: "Crew", monthly: 79, currency: "USD", stripePriceEnv: "STRIPE_PRICE_CREW", limits: { members: 10, storageMb: 2000, bids: 100 } },
  ] as Plan[],
  uploads: {
    maxMb: 10,
    /** Checked against the bytes of the file, not its name. */
    types: ["application/pdf", "image/png", "image/jpeg", "image/webp", "text/csv", "text/plain"],
  },
};
