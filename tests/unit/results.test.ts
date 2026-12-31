import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { ERRORS, FIRMS, HELD, JOBS, SPLITS, WAYS } from "@/ui/results";
test("the numbers on the website are the ones in the saved results", () => {
  const text = readFileSync("docs/results/pace-held.txt", "utf8"), part = (k: string, j: number) => text.split(`${k}, ${j} past jobs`)[1].split("\n\n")[0], of = (s: string, w: string) => Number(new RegExp(`${w}\\s+mean error\\s+([\\d.]+)%`).exec(s)![1]);
  const names = { feet: "your own square feet an hour", starting: "starting times as they are", ratio: "one ratio for everything", ours: "TruePace" };
  for (const [k] of SPLITS) for (const [i, j] of JOBS.entries()) for (const w of Object.keys(WAYS) as (keyof typeof WAYS)[]) expect(ERRORS[k][w][i], `${k} ${j} ${w}`).toBe(of(part(k, j), names[w]));
  expect(text).toContain(`${FIRMS} made-up firms`); const held = [...text.matchAll(/held the real hours\s+([\d.]+)%/g)].map(m => Number(m[1])); expect([Math.min(...held), Math.max(...held)]).toEqual([...HELD]);
});
