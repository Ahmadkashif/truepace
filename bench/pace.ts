/** node bench/pace.ts dev|held. Development firms are for choosing the settings; the held firms are scored once. */
import { firm, type Firm, total, type World, WORLDS } from "./firms.ts";
import { chanceOver, guess, learn } from "../src/engine/pace.ts";
const part = process.argv[2] === "held" ? "held" : "dev", N = part === "held" ? 2000 : 600, FIRST = part === "held" ? 9_000_000 : 1_000_000;
const med = (l: number[]) => { const s = [...l].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; }, mean = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length, pc = (x: number) => `${(100 * x).toFixed(1)}%`.padStart(7);
type Way = (f: Firm) => number;
const base = (f: Firm) => total(f.next.base), hour = (j: Firm["next"]) => (j.sqft * j.nights) / j.took;
export const ways: Record<string, Way> = {
  "starting times as they are": f => base(f),
  "your own square feet an hour": f => (f.jobs.length ? (f.next.sqft * f.next.nights) / Math.exp(mean(f.jobs.map(j => Math.log(hour(j))))) : NaN),
  "your job nearest in size": f => { if (!f.jobs.length) return NaN; const j = [...f.jobs].sort((a, b) => Math.abs(Math.log(a.sqft / f.next.sqft)) - Math.abs(Math.log(b.sqft / f.next.sqft)))[0]; return (f.next.sqft * f.next.nights) / hour(j); },
  "one ratio for everything": f => base(f) * Math.exp(f.jobs.length ? mean(f.jobs.map(j => Math.log(j.took / total(j.base)))) : 0),
  "TruePace": f => guess(learn(f.jobs), f.next.base).minutes,
};
console.log(`${part}: ${N} made-up firms for each row, one building each that the program hasn't seen. Error is the distance from the real hours.`);
for (const w of Object.keys(WORLDS) as World[]) for (const k of [0, 1, 3, 5, 10, 20]) {
  const fs = Array.from({ length: N }, (_, i) => firm(FIRST + i * 7 + k * 100_003, w, k)); console.log(`\nSpread ${w}, ${k} past jobs`);
  for (const [name, way] of Object.entries(ways)) { const r = fs.map(f => way(f) / f.next.took); if (r.some(Number.isNaN)) continue; const e = r.map(x => Math.abs(x - 1)); console.log(`  ${name.padEnd(30)} mean error ${pc(mean(e))}  middle ${pc(med(e))}  short by over 20%: ${pc(mean(r.map(x => (x < 0.8 ? 1 : 0))))}`); }
  const g = fs.map(f => ({ g: guess(learn(f.jobs), f.next.base), took: f.next.took })); console.log(`  80% range held the real hours ${pc(mean(g.map(x => (x.took >= x.g.low && x.took <= x.g.high ? 1 : 0))))}, half of its width ${pc(mean(g.map(x => (x.g.high - x.g.low) / 2 / x.g.minutes)))}; over the 1-in-5 line ${pc(mean(g.map(x => (chanceOver(x.g, x.took) < 0.2 ? 1 : 0))))}`);
}
