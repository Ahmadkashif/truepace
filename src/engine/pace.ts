/**
 * Your pace: how your crews compare with the starting times, for each kind of work, learned from jobs you already have.
 * A job only tells its total hours. We look for the paces that explain all totals at once, and hold each one near 1 until
 * the jobs say otherwise. Everything is on a log scale, so half as fast and twice as fast are the same distance away.
 */
import { GROUPS, type Group, type Load, total } from "./work.ts";

export interface Seen { /** minutes at the starting times, by kind of work */ base: Load; /** minutes it really took */ took: number; /** one try with a stopwatch, not a whole job */ timed?: boolean }
export interface Pace { x: number[]; cov: number[][]; /** how much your buildings differ among themselves */ s: Spread; jobs: number; timed: number }
export type Spread = { firm: number; group: number; own: number; building: number; whole: number; watch: number };
/**
 * How far crews, kinds of work and buildings differ. The California study gives the sum, about 0.5 on the log scale, but
 * not how it divides. So we hold four divisions, from "a firm is alike in every building" to "every building is its own
 * story", and the firm's own jobs decide how much each one counts.
 */
export const SPREADS: Spread[] = [0.2, 0.28, 0.36, 0.45].map(building => { const rest = Math.sqrt(0.25 - building ** 2); return { firm: 0.62 * rest, group: 0.78 * rest, own: 0.1, building, whole: 0.14, watch: 0.3 }; });
const n = GROUPS.length, HOUR = 1e-9;

function prior(s: Spread): number[][] {
  return GROUPS.map((g, i) => GROUPS.map((h, j) => (g === "own" || h === "own" ? (i === j ? s.own ** 2 : 0) : s.firm ** 2 + (i === j ? s.group ** 2 : 0))));
}
/** Solves A X = B for a symmetric positive A. */
function solve(A: number[][], B: number[][]): number[][] {
  const m = A.length, L = A.map(r => r.map(() => 0));
  for (let i = 0; i < m; i++) for (let j = 0; j <= i; j++) { let s = A[i][j]; for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k]; L[i][j] = i === j ? Math.sqrt(Math.max(s, 1e-12)) : s / L[j][j]; }
  const X = B.map(r => [...r]);
  for (let c = 0; c < B[0].length; c++) { for (let i = 0; i < m; i++) { let s = X[i][c]; for (let k = 0; k < i; k++) s -= L[i][k] * X[k][c]; X[i][c] = s / L[i][i]; } for (let i = m - 1; i >= 0; i--) { let s = X[i][c]; for (let k = i + 1; k < m; k++) s -= L[k][i] * X[k][c]; X[i][c] = s / L[i][i]; } }
  return X;
}
function logdet(A: number[][]): number { const M = A.map(r => [...r]); let t = 0; for (let i = 0; i < M.length; i++) { t += Math.log(Math.max(M[i][i], 1e-300)); for (let j = i + 1; j < M.length; j++) { const f = M[j][i] / M[i][i]; for (let k = i; k < M.length; k++) M[j][k] -= f * M[i][k]; } } return t; }
const shares = (base: Load, x: number[]) => { const m = GROUPS.map((g, i) => base[g] * Math.exp(x[i])), t = m.reduce((a, b) => a + b, 0); return { t, w: m.map(k => k / t) }; };
/** How much one building's hours scatter around the pace: less when many kinds of work are mixed. */
const scatter = (w: number[], timed: boolean, s: Spread) => (timed ? s.watch ** 2 : s.whole ** 2 + w.reduce((t, k, i) => t + (k * (GROUPS[i] === "own" ? s.own : s.building)) ** 2, 0));

export function learn(all: Seen[], spreads = SPREADS): Pace {
  const seen = all.filter(o => total(o.base) > HOUR && o.took > 0), fits = spreads.map(s => ({ s, ...fit(seen, s) })), top = Math.max(...fits.map(f => f.fits)), raw = fits.map(f => Math.exp(f.fits - top)), sum = raw.reduce((a, b) => a + b, 0), w = raw.map(r => r / sum);
  const mix = (f: (i: number) => number) => w.reduce((t, k, i) => t + k * f(i), 0), x = GROUPS.map((_, j) => mix(i => fits[i].x[j]));
  const cov = GROUPS.map((_, a) => GROUPS.map((_, b) => mix(i => fits[i].cov[a][b] + (fits[i].x[a] - x[a]) * (fits[i].x[b] - x[b])))), s = Object.fromEntries((Object.keys(spreads[0]) as (keyof Spread)[]).map(k => [k, Math.sqrt(mix(i => spreads[i][k] ** 2))])) as Spread;
  return { x, cov, s, jobs: seen.filter(o => !o.timed).length, timed: seen.filter(o => o.timed).length };
}
/** The paces for one division of the spread, and how well it explains the jobs. */
function fit(seen: Seen[], s: Spread): { x: number[]; cov: number[][]; fits: number } {
  const P = prior(s); let x = Array<number>(n).fill(0), cov = P, fits = 0;
  if (!seen.length) return { x, cov, fits };
  let doubt = seen.map(() => 1);
  for (let step = 0; step < 40; step++) {
    // straight-line fit around the present guess, seen from the totals: K = P J' (J P J' + R)^-1
    const J: number[][] = [], z: number[] = [], R: number[] = [];
    seen.forEach((o, i) => { const { t, w } = shares(o.base, x); J.push(w); z.push(Math.log(o.took / t) + w.reduce((a, k, j) => a + k * x[j], 0)); R.push(scatter(w, !!o.timed, s) * doubt[i]); });
    const JP = J.map(r => P[0].map((_, j) => r.reduce((a, k, i) => a + k * P[i][j], 0))), S = JP.map((r, i) => J.map((q, j) => r.reduce((a, k, l) => a + k * q[l], 0) + (i === j ? R[i] : 0)));
    const a = solve(S, z.map(k => [k])); fits = -0.5 * (z.reduce((t, k, i) => t + k * a[i][0], 0) + logdet(S)); const next = P[0].map((_, j) => JP.reduce((t, r, i) => t + r[j] * a[i][0], 0)), C = solve(S, JP);
    cov = P.map((r, i) => r.map((k, j) => k - JP.reduce((t, q, l) => t + q[i] * C[l][j], 0)));
    const move = Math.max(...next.map((k, i) => Math.abs(k - x[i]))); x = next.map((k, i) => x[i] + 0.8 * (k - x[i]));
    // a job that is far off the others counts for less, so one bad time sheet can't turn the pace
    doubt = seen.map(o => { const { t, w } = shares(o.base, x), r = Math.abs(Math.log(o.took / t)) / Math.sqrt(scatter(w, !!o.timed, s)); return Math.max(1, r / 1.5); });
    if (move < 1e-7) break;
  }
  return { x, cov, fits };
}
export const paceOf = (p: Pace, g: Group) => Math.exp(p.x[GROUPS.indexOf(g)]);
/** How sure we are of one pace: the 80 percent range. */
export const paceRange = (p: Pace, g: Group): [number, number] => { const i = GROUPS.indexOf(g), d = Z80 * Math.sqrt(p.cov[i][i]); return [Math.exp(p.x[i] - d), Math.exp(p.x[i] + d)]; };
export const Z80 = 1.281552;
export interface Guess { /** as likely over as under */ minutes: number; low: number; high: number; /** spread on the log scale */ sd: number }
export function guess(p: Pace, base: Load): Guess {
  if (total(base) <= HOUR) return { minutes: 0, low: 0, high: 0, sd: 0 };
  const { t, w } = shares(base, p.x), v = w.reduce((a, k, i) => a + w.reduce((b, l, j) => b + k * l * p.cov[i][j], 0), 0) + scatter(w, false, p.s), sd = Math.sqrt(v);
  return { minutes: t, low: t * Math.exp(-Z80 * sd), high: t * Math.exp(Z80 * sd), sd };
}
/** Chance that the real minutes are more than this. */
export function chanceOver(g: Guess, minutes: number): number { return g.minutes <= 0 ? 0 : minutes <= 0 ? 1 : 1 - normal(Math.log(minutes / g.minutes) / g.sd); }
export function normal(z: number): number {
  const t = 1 / (1 + 0.2316419 * Math.abs(z)), d = 0.3989422804014327 * Math.exp((-z * z) / 2), p = d * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return z > 0 ? 1 - p : p;
}
