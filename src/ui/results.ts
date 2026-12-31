/** Mean distance from the real hours, percent, from docs/results/pace-held.txt. A unit test compares them with that file. */
export const FIRMS = 2000;
export type Split = "Spread mostly the firm" | "Spread even" | "Spread mostly the building";
export const SPLITS: [Split, string][] = [["Spread mostly the firm", "Crews differ, buildings hardly"], ["Spread even", "Both differ"], ["Spread mostly the building", "Buildings differ, crews hardly"]];
export const JOBS = [1, 3, 10] as const;
/** For 1, 3 and 10 past jobs. */
export const ERRORS: Record<Split, Record<"starting" | "feet" | "ratio" | "ours", [number, number, number]>> = {
  "Spread mostly the firm": { starting: [32.8, 28.9, 29.2], feet: [50.1, 40.5, 35.1], ratio: [18.6, 15.2, 13.0], ours: [21.7, 14.6, 12.3] },
  "Spread even": { starting: [27.6, 25.5, 25.7], feet: [56.1, 44.5, 38.6], ratio: [28.0, 23.0, 19.4], ours: [23.6, 20.9, 18.9] },
  "Spread mostly the building": { starting: [23.7, 22.9, 22.8], feet: [60.3, 47.3, 41.0], ratio: [33.1, 27.2, 22.9], ours: [24.6, 23.9, 22.2] },
};
export const WAYS = { feet: "Your own square feet an hour", starting: "The starting times alone", ratio: "One ratio for the whole firm", ours: "TruePace" } as const;
/** How often the real hours were inside the 80% range: lowest and highest over all rows. */
export const HELD = [75.0, 94.8] as const;
