import { expect, test } from "vitest";
import { answer, KINDS, kinds, lines, load, type Room, toCount, total, usual } from "@/engine/work";
import { readRooms } from "@/product/lists";

const week = (rooms: Room[]) => total(load(lines({ nights: 5, setup: 15, rooms })));
const bare = (kind: Room["kind"]): Room => ({ id: kind, name: kind, kind, count: 1, sqft: 300, floor: KINDS[kind].floor, crowd: KINDS[kind].crowd, items: {}, tasks: usual(kind, KINDS[kind].floor, {}) });

test("every kind of room without counts has a question, and the answer gives the same work as counts from the start", () => {
  for (const k of kinds) for (const floor of ["carpet", "hard", "none"] as const) {
    const ask = [...KINDS[k].ask], r = { ...bare(k), floor, tasks: usual(k, floor, {}) }, items = Object.fromEntries(ask.map((d, i) => [d, i + 1])); expect(toCount(r), k).toEqual(ask);
    const done = answer(r, items); expect(toCount(done)).toEqual([]); expect(done.items).toEqual(items); expect(done.tasks).toEqual(usual(k, floor, items)); expect(week([done])).toBeGreaterThan(week([r]));
  }
});
test("half an answer leaves the rest open, none is an answer, and changed tasks stay as they are", () => {
  const r: Room = { ...bare("restroom"), open: [...KINDS.restroom.ask] }; r.tasks = r.tasks.map(t => ({ ...t, often: { per: "week", n: 3 } }));
  const half = answer(r, { toilet: 4, urinal: 0 }); expect(toCount(half)).toEqual(["sink", "mirror", "towel", "bin"]); expect(half.items).toEqual({ toilet: 4 }); expect(half.tasks.map(t => [t.do, t.often.per])).toEqual([["toilet", "visit"], ["sweep", "week"], ["wetmop", "week"]]);
  expect(toCount(answer(half, { sink: 0, mirror: 0, towel: 0, bin: 0 }))).toEqual([]); expect(toCount({ ...bare("office"), open: [] })).toEqual([]);
});
test("a room saved before there were questions: asked when nothing was counted, left alone when something was", () => { expect(toCount(bare("office"))).toEqual(["desk", "bin", "door"]); expect(toCount({ ...bare("office"), items: { bin: 1 } })).toEqual([]); });
test("a pasted list gives the hours of the same list with counts once the questions are answered", () => {
  const withCounts = readRooms("Room,Type,Size,Floor,Toilets,Urinals,Sinks,Mirrors,Towel dispensers,Trash cans,Desks,Doors\nWomen,Restroom,200,Tile,4,0,3,3,2,2,,\nOffice,Office,1200,Carpet,,,,,,6,6,1").rows, without = readRooms("Room,Type,Size,Floor\nWomen,Restroom,200,Tile\nOffice,Office,1200,Carpet").rows, id = (rs: Omit<Room, "id">[]) => rs.map((r, i) => ({ ...r, id: String(i) })) as Room[];
  expect(id(withCounts).every(r => !toCount(r).length)).toBe(true); const a = id(without); expect(a.map(r => toCount(r).length)).toEqual([6, 3]); expect(week(a)).toBeLessThan(week(id(withCounts)) * 0.6);
  expect(week([answer(a[0], { toilet: 4, urinal: 0, sink: 3, mirror: 3, towel: 2, bin: 2 }), answer(a[1], { desk: 6, bin: 6, door: 1 })])).toBeCloseTo(week(id(withCounts)));
});
