import { expect, test } from "vitest";
import { minutes, readDate, readHours, readRooms, size } from "@/product/lists";
test("a room list from a spreadsheet, with sizes written every which way", () => {
  const { rows, problems } = readRooms("Room\tType\tQty\tSize\tFloor\tToilets\tSinks\tTrash cans\nMain office\tOpen office\t1\t3,200 sq ft\tCarpet tile\t\t\t14\nExec offices\t\t6\t12 x 14\tcarpet\t\t\t1\nMen's restroom\t\t1\t180\tCeramic tile\t3\t2\t1\nTotal\t\t\t9999\nRoof deck\t\t1\t400\t\t\t\t\nLobby\t\t1\tbig\t\t\t\t");
  expect(rows.map(r => [r.name, r.kind, r.count, r.sqft, r.floor])).toEqual([["Main office", "open", 1, 3200, "carpet"], ["Exec offices", "office", 6, 168, "carpet"], ["Men's restroom", "restroom", 1, 180, "hard"]]); expect(rows[2].items).toEqual({ toilet: 3, sink: 2, bin: 1 }); expect(rows[2].tasks.map(t => t.do)).toContain("toilet"); expect(problems).toEqual([expect.stringContaining('Row 6: what kind of room is "Roof deck"'), expect.stringContaining('"big" is not a size')]);
  expect(readRooms("Name,Length,Width\nBreak room,10,20").rows[0]).toMatchObject({ kind: "kitchen", sqft: 200 }); expect(readRooms("a,b\n1,2").rows).toEqual([]); expect(readRooms("").problems[0]).toContain("at least one row");
  for (const [s, n] of [["1,200", 1200], ["12' x 14'", 168], ["900 SF", 900], ["12.5 X 10", 125], ["tiny", null]] as const) expect(size(s), s).toBe(n);
});
const B = [{ id: "a", name: "Mill House", days: "[0,1,2,3,4]" }, { id: "b", name: "Pier 9", days: "[0,2]" }];
test("a time sheet with a row for each shift becomes weeks; cut-off weeks and unknown buildings are named", () => {
  const rows = ["Employee,Date,Site,Hours"]; for (let d = 2; d <= 13; d++) { const w = new Date(Date.UTC(2026, 10, d)).getUTCDay(); if (w % 6) rows.push(`Ana,11/${d}/2026,Mill House,3.5`, `Ben,11/${d}/2026,Mill House,2:30`); } rows.push("Ana,11/16/2026,Mill House,4", "Ana,11/4/2026,pier 9,2", "Ana,11/2/2026,Pier 9,2", "Ana,11/5/2026,Old Mill,2", "Ana,soon,Pier 9,2");
  const { rows: w, problems } = readHours(rows.join("\n"), B, "2026-12-01"); expect(w.map(x => [x.building, x.week, x.minutes])).toEqual([["Mill House", "2026-11-02", 1800], ["Mill House", "2026-11-09", 1800], ["Pier 9", "2026-11-02", 240]]); expect(problems.join("\n")).toMatch(/"soon" is not a date[\s\S]*no building called "Old Mill"[\s\S]*week of 2026-11-16: only 1 of 5 days/);
});
test("a row for each week, and clock-in and clock-out over midnight", () => {
  expect(readHours("Location\tWeek of\tHours\nPier 9\t11/2/26\t8\nPier 9\t11/9/26\t9.25", B, "2026-12-01").rows.map(r => r.minutes)).toEqual([480, 555]);
  expect(readHours("Job,Date,Clock in,Clock out\nPier 9,11/2/2026,10:30 PM,1:00 AM\nPier 9,11/4/2026,22:00,23:30", B, "2026-12-01").rows).toMatchObject([{ minutes: 240 }]); expect(readHours("Job,Hours\nPier 9,2", B, "2026-12-01").problems[0]).toContain("the date");
  for (const [s, m] of [["7.5", 450], ["7:30", 450], ["7h 30m", 450], ["45 min", 45], ["2 hrs", 120], ["", null], ["x", null]] as const) expect(minutes(s), s).toBe(m); expect(readDate("12/30", "2027-01-05")).toBe("2026-12-30"); expect(readDate("2/30/2026", "2026-12-01")).toBeNull();
});
test("a week with missing days is left out wherever it is in the sheet, and a day of 0 hours is a missing day", () => {
  const sheet = (days: number[], zero: number[] = []) => ["Date,Site,Hours", ...days.map(d => `11/${d}/2026,Mill House,${zero.includes(d) ? 0 : 4}`)].join("\n"), full = [2, 3, 4, 5, 6, 16, 17, 18, 19, 20];
  const mid = readHours(sheet([...full, 9, 11]), B, "2026-12-01"); expect(mid.rows.map(r => [r.week, r.minutes])).toEqual([["2026-11-02", 1200], ["2026-11-16", 1200]]); expect(mid.problems).toEqual([expect.stringContaining("week of 2026-11-09: only 2 of 5 days")]);
  expect(readHours(sheet([...full, 9, 10, 11, 12]), B, "2026-12-01").problems[0]).toContain("only 4 of 5 days"); expect(readHours(sheet([...full, 9, 10, 11, 12, 13]), B, "2026-12-01")).toMatchObject({ rows: { length: 3 }, problems: [] });
  expect(readHours(sheet([...full, 9, 10, 11, 12, 13], [10, 12, 13]), B, "2026-12-01").problems[0]).toContain("only 2 of 5 days");
});
test("counts that a pasted list doesn't give are kept as questions; 0 is an answer, an empty cell is not", () => {
  const { rows, problems } = readRooms("Room\tType\tSize\tFloor\tToilets\tSinks\tTrash cans\nMen's restroom\tRestroom\t180\tTile\t3\t\t0\nFloor 2\tOpen office\t3200\tCarpet\t\t\t");
  expect(problems).toEqual([]); expect(rows.map(r => r.open)).toEqual([["urinal", "sink", "mirror", "towel"], ["desk", "bin"]]); expect(rows[0].items).toEqual({ toilet: 3 });
  expect(readRooms("Room,Size,Trash cans\nStore room,90,none").rows[0].open).toEqual([]); expect(readRooms("Room,Size\nLobby,0").problems[0]).toContain("size of 0");
});
