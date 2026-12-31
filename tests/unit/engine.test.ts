import { expect, test } from "vitest";
import { type Building, EACH_DO, FLOOR_DO, GROUPS, KINDS, kinds, lines, load, minutesOnce, oftenName, perWeek, type Room, times, total, usual, Wrong, zero } from "@/engine/work";
import { chanceOver, guess, learn, normal, paceOf } from "@/engine/pace";
import { at, chanceOfLoss, evenAt, monthly, priceFor, share } from "@/engine/price";
import { crew, USUAL_DAYS } from "@/engine/crew";
import { dice, firm } from "../../bench/firms";

const room = (r: Partial<Room>): Room => ({ id: "a", name: "Room", kind: "open", count: 1, sqft: 1000, floor: "carpet", crowd: 0, items: {}, tasks: [], ...r });
const costs = { wage: 18, payroll: 14, supplies: 6, overhead: 12, margin: 20 };

test("a small office by hand: vacuuming, bins and two restrooms", () => {
  // 3,000 sq ft furnished carpet: 3 x 19 = 57 min. 10 bins: 150 s = 2.5 min. Restroom: 2 toilets 6, 1 urinal 2, 2 sinks 4 = 12 min each.
  const b: Building = { nights: 5, setup: 10, rooms: [room({ sqft: 3000, crowd: 2, items: { bin: 10 }, tasks: [{ do: "vacuum", often: { per: "week", n: 2 } }, { do: "bin", often: { per: "visit", n: 1 } }] }), room({ id: "b", kind: "restroom", floor: "hard", count: 2, sqft: 100, items: { toilet: 2, urinal: 1, sink: 2 }, tasks: (["toilet", "urinal", "sink"] as const).map(d => ({ do: d, often: { per: "visit", n: 1 } })) })] };
  const l = load(lines(b)); expect(l.vacuum).toBeCloseTo(114); expect(l.bins).toBeCloseTo(12.5); expect(l.restroom).toBeCloseTo(120); expect(l.setup).toBe(50); expect(total(l)).toBeCloseTo(296.5);
  expect(monthly(296.5)).toBeCloseTo((296.5 * 52) / 12 / 60);
});
test("every floor task at every crowding level, and every thing that is counted, uses its row of the table", () => {
  for (const d of FLOOR_DO) for (const crowd of [0, 1, 2, 3] as const) expect(minutesOnce(room({ sqft: 2500, crowd }), { do: d, often: { per: "visit", n: 1 } })).toBeCloseTo(2.5 * times.floor[d].minutes[crowd]);
  for (const d of FLOOR_DO) for (let i = 1; i < 4; i++) expect(times.floor[d].minutes[i]).toBeGreaterThan(times.floor[d].minutes[i - 1]);
  for (const d of EACH_DO) expect(minutesOnce(room({ items: { [d]: 7 } }), { do: d, often: { per: "visit", n: 1 } })).toBeCloseTo((7 * times.each[d].seconds) / 60);
  expect(minutesOnce(room({ sqft: 1000, crowd: 1 }), { do: "vacuum", often: { per: "visit", n: 1 } }, { vacuum: [1, 2, 3, 4] })).toBe(2); expect(minutesOnce(room({ items: { bin: 4 } }), { do: "bin", often: { per: "visit", n: 1 } }, { bin: 30 })).toBe(2);
});
test("every kind of room starts with tasks that suit each floor", () => {
  for (const k of kinds) for (const floor of ["carpet", "hard", "none"] as const) { const items = Object.fromEntries(KINDS[k].ask.map(a => [a, 2])), t = usual(k, floor, items); expect(t.length, `${k} ${floor}`).toBeGreaterThan(0); expect(t.some(x => x.do === "vacuum")).toBe(floor === "carpet"); expect(total(load(lines({ nights: 5, setup: 0, rooms: [room({ kind: k, floor, items, tasks: t })] })))).toBeGreaterThan(0); }
});
test("how often, for each number of nights", () => {
  for (let n = 1; n <= 7; n++) { expect(perWeek({ per: "visit", n: 1 }, n)).toBe(n); expect(perWeek({ per: "week", n: 3 }, n)).toBe(Math.min(3, n)); expect(perWeek({ per: "month", n: 1 }, n) * 52).toBeCloseTo(12); expect(perWeek({ per: "year", n: 4 }, n) * 52).toBeCloseTo(4); }
  expect(oftenName({ per: "week", n: 5 }, 5)).toBe("Every visit, 5 a week"); expect(oftenName({ per: "month", n: 2 }, 5)).toBe("Twice a month"); expect(oftenName({ per: "week", n: 3 }, 5)).toBe("3 times a week");
});
test("what makes no sense is refused in plain words", () => {
  const b = (r: Partial<Room>, x: Partial<Building> = {}) => () => lines({ nights: 5, setup: 0, rooms: [room(r)], ...x });
  expect(b({ floor: "hard", tasks: [{ do: "vacuum", often: { per: "visit", n: 1 } }] })).toThrow("doesn't suit this floor"); expect(b({ count: 0 })).toThrow(Wrong); expect(b({ sqft: -4 })).toThrow("check the size"); expect(b({}, { nights: 8 })).toThrow("one to seven"); expect(b({ tasks: [{ do: "own", name: "Water plants", often: { per: "week", n: 1 } }] })).toThrow("Water plants");
});
test("with no jobs the pace is the starting times", () => {
  const p = learn([]); for (const g of GROUPS) expect(paceOf(p, g)).toBe(1); const base = { ...zero(), vacuum: 300, restroom: 200 }, g = guess(p, base); expect(g.minutes).toBeCloseTo(500); expect(g.low).toBeLessThan(400); expect(g.high).toBeGreaterThan(620); expect(guess(p, zero()).minutes).toBe(0);
});
test("jobs that are all a third slower make the next one about a third slower, and the range closes in", () => {
  const d = dice(4), jobs = Array.from({ length: 12 }, () => { const base = { ...zero(), vacuum: 100 + 400 * d.u(), restroom: 100 + 400 * d.u(), bins: 30 + 50 * d.u(), hard: 100 * d.u() }; return { base, took: total(base) * 1.33 }; });
  const base = { ...zero(), vacuum: 300, restroom: 300, bins: 40 }, few = guess(learn(jobs.slice(0, 1)), base), many = guess(learn(jobs), base);
  expect(few.minutes / 640).toBeGreaterThan(1.1); expect(few.minutes).toBeLessThan(many.minutes); expect(many.minutes / 640).toBeGreaterThan(1.27); expect(many.minutes / 640).toBeLessThan(1.36); expect(many.sd).toBeLessThan(few.sd);
});
test("it finds which kind of work is slow from totals alone", () => {
  const d = dice(9), jobs = Array.from({ length: 25 }, () => { const base = { ...zero(), vacuum: 600 * d.u(), restroom: 600 * d.u(), hard: 200 * d.u(), bins: 60 }; return { base, took: total(base) + 0.7 * base.restroom - 0.2 * base.vacuum }; }), p = learn(jobs);
  expect(paceOf(p, "restroom")).toBeGreaterThan(1.45); expect(paceOf(p, "vacuum")).toBeLessThan(0.95);
});
test("one bad time sheet doesn't turn the pace, and a stopwatch only moves its own kind of work much", () => {
  const base = { ...zero(), vacuum: 300, restroom: 300 }, good = Array.from({ length: 6 }, (_, i) => ({ base: { ...base, vacuum: 200 + 50 * i }, took: 500 + 50 * i })), was = guess(learn(good), base).minutes;
  expect(guess(learn([...good, { base, took: 6000 }]), base).minutes / was).toBeLessThan(1.35); expect(guess(learn([{ base, took: 60_000 }]), base).minutes).toBeLessThan(60_000 / 3);
  const p = learn(Array.from({ length: 5 }, () => ({ base: { ...zero(), restroom: 12 }, took: 20, timed: true }))); expect(paceOf(p, "restroom")).toBeGreaterThan(1.35); expect(paceOf(p, "vacuum")).toBeLessThan(paceOf(p, "restroom") - 0.15);
});
test("odd jobs never break the sums", () => {
  for (let s = 0; s < 200; s++) { const f = firm(s, "even", s % 25), p = learn(f.jobs), g = guess(p, f.next.base); expect(Number.isFinite(g.minutes) && g.low < g.minutes && g.minutes < g.high && g.sd > 0.1 && g.sd < 0.7, `${s}`).toBe(true); for (let i = 0; i < p.x.length; i++) expect(p.cov[i][i]).toBeGreaterThan(0); }
});
test("on firms it hasn't seen it beats the floor-area rule and the starting times", () => {
  let ours = 0, floor = 0, start = 0; for (let i = 0; i < 300; i++) { const f = firm(5_000_000 + i, "even", 8), err = (m: number) => Math.abs(m / f.next.took - 1), h = Math.exp(f.jobs.reduce((t, j) => t + Math.log((j.sqft * j.nights) / j.took), 0) / 8); ours += err(guess(learn(f.jobs), f.next.base).minutes); floor += err((f.next.sqft * f.next.nights) / h); start += err(total(f.next.base)); }
  expect(ours).toBeLessThan(floor * 0.65); expect(ours).toBeLessThan(start * 0.85);
});
test("the price adds up to the cent and margin is a share of the price", () => {
  // 100 h x 18 x 1.14 = 2052; supplies 6% = 123.12; other 75; direct 2250.12; / 0.68 = 3309.00
  const m = priceFor(100, costs, 75); expect(m.labor).toBe(205200); expect(m.supplies).toBe(12312); expect(m.price).toBe(330900);
  const d = dice(3); for (let i = 0; i < 500; i++) { const c = { wage: 12 + 20 * d.u(), payroll: 30 * d.u(), supplies: 15 * d.u(), overhead: 25 * d.u(), margin: 40 * d.u() }, x = priceFor(500 * d.u(), c, 300 * d.u()); expect(x.labor + x.supplies + x.other + x.overhead + x.profit).toBe(x.price); if (x.price > 5000) expect(share(x)).toBeCloseTo(c.margin, 1); }
  const low = at(200000, 100, costs, 75); expect(low.profit).toBeLessThan(0); expect(() => priceFor(10, { ...costs, wage: 0 })).toThrow("wage"); expect(() => priceFor(10, { ...costs, overhead: 60, margin: 40 })).toThrow("under 90");
});
test("the hours where nothing is left, and the chance of getting there", () => {
  const m = priceFor(100, costs, 75), h = evenAt(m.price, costs, 75); expect(Math.abs(at(m.price, h, costs, 75).profit)).toBeLessThan(3); expect(h).toBeGreaterThan(100);
  const g = guess(learn([]), { ...zero(), vacuum: (100 * 60 * 12) / 52 }); expect(chanceOfLoss(g, m.price, costs, 75)).toBeGreaterThan(0.1); expect(chanceOfLoss(g, m.price * 2, costs, 75)).toBeLessThan(0.05); expect(chanceOver(g, g.minutes)).toBeCloseTo(0.5, 5); expect(chanceOver(g, g.high)).toBeCloseTo(0.1, 3);
  for (const [z, p] of [[0, 0.5], [1, 0.841345], [-1.96, 0.024998], [3, 0.99865]]) expect(normal(z)).toBeCloseTo(p, 5);
});
test("the crew fits the window, and weekly tasks are spread over the nights", () => {
  const big = (m: number, n: number): Room["tasks"][number] => ({ do: "own", name: `T${m}`, minutes: m, often: { per: "week", n } });
  const ls = lines({ nights: 5, setup: 0, rooms: [room({ tasks: [{ do: "own", name: "Nightly", minutes: 400, often: { per: "visit", n: 1 } }, big(100, 1), big(90, 1), big(80, 1), big(70, 1), big(60, 1), { do: "own", name: "Strip", minutes: 500, often: { per: "year", n: 1 } }] })] }), c = crew(ls, USUAL_DAYS[5], 4);
  expect(c.most).toBe(500); expect(c.nights.map(n => n.minutes).sort()).toEqual([460, 470, 480, 490, 500]); expect(c.people).toBe(3); expect(c.shift).toBe(3); expect(c.now).toHaveLength(1);
  const three = crew(lines({ nights: 5, setup: 0, rooms: [room({ tasks: [big(30, 3)] })] }), USUAL_DAYS[5], 4); expect(three.nights.filter(n => n.minutes).map(n => n.day)).toEqual([0, 2, 4]);
  for (let n = 1; n <= 7; n++) { const w = crew(lines({ nights: n, setup: 0, rooms: [room({ tasks: [big(30, 2), big(45, 3)] })] }), USUAL_DAYS[n], 2); expect(w.nights.reduce((t, x) => t + x.minutes, 0)).toBe(30 * Math.min(2, n) + 45 * Math.min(3, n)); expect(w.people * w.shift * 60).toBeGreaterThanOrEqual(w.most); expect(w.shift).toBeLessThanOrEqual(2); }
  expect(crew([], [0], 4).people).toBe(0);
});
