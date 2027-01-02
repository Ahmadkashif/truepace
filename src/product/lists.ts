/** Reads what people already have in a spreadsheet: a room list, or a time sheet. The first row names the columns. */
import { type EachDo, type Floor, KINDS, type Kind, type Room, usual } from "../engine/work.ts";
import { monday } from "./clock.ts";
import type { BuildingRow } from "./store.ts";
export function cells(text: string): string[][] {
  const head = text.split("\n")[0], tab = head.includes("\t"), sep = tab ? "\t" : (head.match(/;/g)?.length ?? 0) > (head.match(/,/g)?.length ?? 0) ? ";" : ",";
  const rows: string[][] = []; let row: string[] = [], cell = "", quoted = false; const s = `${text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n")}\n`;
  for (let i = 0; i < s.length; i++) {
    const c = s[i]; if (quoted) { if (c === '"') { if (s[i + 1] === '"') { cell += '"'; i++; } else quoted = false; } else cell += c; continue; }
    if (c === '"' && !cell.trim()) { quoted = true; cell = ""; } else if (c === sep) { row.push(cell.trim()); cell = ""; } else if (c === "\n") { row.push(cell.trim()); cell = ""; if (row.some(Boolean)) rows.push(row); row = []; } else cell += c;
  }
  return rows;
}
const num = (s: string) => (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(s) ? Number(s.replaceAll(",", "")) : /^(\d+(\.\d+)?|\.\d+)$/.test(s) ? Number(s) : null);
const norm = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();
/** "1/8/2027", "1/8/27", "2027-01-08", "Jan 8, 2027", "1/8", with or without a time after it. */
export function readDate(s: string, today: string): string | null {
  const t = s.trim().replace(/^(sun|mon|tue|wed|thu|fri|sat)[a-z]*,?\s+/i, ""), hm = /[ T](\d{1,2}):(\d\d)(?::\d\d)?\s*(am|pm)?$/i.exec(t), d = hm ? t.slice(0, hm.index) : t; let y = 0, m = 0, a = 0; let x: RegExpExecArray | null;
  if ((x = /^(\d{4})-(\d\d?)-(\d\d?)$/.exec(d))) [y, m, a] = [+x[1], +x[2], +x[3]];
  else if ((x = /^(\d\d?)[/-](\d\d?)(?:[/-](\d{4}|\d\d))?$/.exec(d))) [m, a, y] = [+x[1], +x[2], x[3] ? +x[3] + (x[3].length === 2 ? 2000 : 0) : 0];
  else if ((x = /^([a-z]{3})[a-z]*\.? (\d\d?)(?:,? (\d{4}))?$/i.exec(d))) [m, a, y] = [["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"].indexOf(x[1].toLowerCase()) + 1, +x[2], x[3] ? +x[3] : 0];
  else return null;
  const two = (n: number) => String(n).padStart(2, "0"), of = (year: number) => `${year}-${two(m)}-${two(a)}`;
  if (!y) { y = +today.slice(0, 4); if (Date.parse(of(y)) > Date.parse(today) + 14 * 86400_000) y--; }
  let h = hm ? +hm[1] : 0; if (hm?.[3]) h = (h % 12) + (/pm/i.test(hm[3]) ? 12 : 0); const out = of(y) + (hm ? `T${two(h)}:${hm[2]}` : ""); const real = new Date(`${of(y)}T00:00:00Z`); return Number.isNaN(real.getTime()) || real.toISOString().slice(0, 10) !== of(y) || h > 23 || m > 12 ? null : out;
}
function table(text: string, columns: [string, RegExp][]): { get: (r: string[], k: string) => string; body: string[][]; has: (k: string) => boolean; problem?: string } {
  const t = cells(text), head = t[0] ?? [], map = new Map<string, number>(); for (const [k, r] of columns) { const i = head.findIndex((h, i) => ![...map.values()].includes(i) && r.test(h)); if (i >= 0) map.set(k, i); }
  return { get: (r, k) => (map.has(k) ? r[map.get(k)!] ?? "" : ""), has: k => map.has(k), body: t.slice(1, 5001), problem: t.length < 2 ? "Paste the headings and at least one row." : t.length > 5001 ? "That is more than 5,000 rows. Split the list." : undefined };
}
const WORDS: [Kind, RegExp][] = [["restroom", /rest ?room|bath|toilet|washroom|lavator|locker|\bwc\b/], ["stairs", /stair/], ["elevator", /elevator|\blift\b/], ["corridor", /corridor|hall(way)?\b|passage/], ["lobby", /lobby|reception|entr(y|ance)|vestibule|foyer|waiting/], ["kitchen", /kitchen|break|lunch|cafe|pantry|coffee/], ["meeting", /meeting|conference|board ?room|huddle/], ["classroom", /class|training|lecture/], ["open", /open|cubic|bull ?pen|work ?(area|station)|call cent/], ["shop", /showroom|retail|shop|store ?front|sales floor/], ["storage", /stor(e|age)|copy|mail|closet|janitor|supply|server|file/], ["office", /office|suite|exec|manager/]];
export const kindOf = (s: string): Kind | null => WORDS.find(([, r]) => r.test(s.toLowerCase()))?.[0] ?? null;
const FLOORS: [Floor, RegExp][] = [["carpet", /carpet|rug|cpt/], ["hard", /tile|vct|lvt|lvp|vinyl|hard|wood|concrete|terrazzo|stone|marble|laminate|linoleum|ceramic|epoxy|resilient/], ["none", /none|no floor|n\/a/]];
const COUNTED: [EachDo, RegExp][] = [["glassdoor", /glass door|entrance door/i], ["door", /^doors?$/i], ["toilet", /toilet|stall|water closet|commode/i], ["urinal", /urinal/i], ["sink", /sink|basin|lavator/i], ["mirror", /mirror/i], ["towel", /towel|dispenser|dryer/i], ["bin", /bin|trash|waste|can/i], ["desk", /desk|cubicle|workstation/i], ["table", /table|counter/i], ["chair", /chair|seat/i], ["fountain", /fountain|cooler/i], ["blind", /blind/i]];
export interface Rows<T> { rows: T[]; problems: string[] }
/** Sizes as "1,200", "1200 sq ft", "12 x 14" or "12' x 14'". */
export function size(s: string): number | null { const x = /^\s*([\d.,]+)\s*(?:'|ft|feet)?\s*[x×*]\s*([\d.,]+)\s*(?:'|ft|feet)?\s*$/i.exec(s); if (x) { const a = num(x[1]), b = num(x[2]); return a && b ? Math.round(a * b) : null; } return num(s.replace(/\s*(sq\.?\s*ft\.?|sf|ft2|ft²|square feet)\s*$/i, "").trim()); }
export function readRooms(text: string): Rows<Omit<Room, "id">> {
  const t = table(text, [["length", /^(length|l)\b/i], ["width", /^(width|w)\b/i], ["count", /^(qty|quantity|how many|number of rooms|rooms? like this|count|#|no\.?)$/i], ["name", /^(room|name|room name|area|space|location|description)$/i], ["kind", /type|kind|use/i], ["size", /sq|size|area|\bsf\b|dimension/i], ["floor", /floor|surface/i], ["crowd", /crowd|furni|clutter|density/i], ["name2", /name|room|area|space/i], ...COUNTED.map(([k, r]) => [`#${k}`, r] as [string, RegExp])]); if (t.problem) return { rows: [], problems: [t.problem] };
  if (!t.has("name") && !t.has("name2") && !t.has("kind")) return { rows: [], problems: ["No column for the room was found. The first row must name the columns, such as Room, Sq ft and Floor."] };
  const rows: Rows<Omit<Room, "id">>["rows"] = [], problems: string[] = [];
  t.body.forEach((r, i) => {
    const bad = (s: string) => void problems.push(`Row ${i + 2}: ${s}`), given = t.get(r, "name") || t.get(r, "name2"), name = given || t.get(r, "kind"); if (!name) return bad("no room name."); if (/^(sub ?)?totals?\b/i.test(name)) return; if (name.length > 80) return bad("the name is too long.");
    const kind = kindOf(t.get(r, "kind")) ?? kindOf(given); if (!kind) return bad(`what kind of room is "${name}"? Add a Type column, such as Office or Restroom.`);
    const l = t.get(r, "length"), w = t.get(r, "width"), s = t.get(r, "size"), sqft = s ? size(s) : l && w ? size(`${l} x ${w}`) : null; if (sqft === null) return bad(s || l ? `"${s || `${l} x ${w}`}" is not a size.` : "no size."); if (!sqft) return bad("a size of 0. Write the square feet."); if (sqft > 1_000_000) return bad("the size is over a million square feet.");
    const q = t.get(r, "count"), count = q ? num(q) : 1; if (!count || count % 1 || count > 5000) return bad(`"${q}" is not a number of rooms.`);
    const f = t.get(r, "floor"), floor = f ? FLOORS.find(([, x]) => x.test(f.toLowerCase()))?.[0] : KINDS[kind].floor; if (!floor) return bad(`"${f}" is not a floor we know. Use carpet, or hard for tile, wood, vinyl and concrete.`);
    const c = t.get(r, "crowd").toLowerCase(), crowd = (/^[0-3]$/.test(c) ? +c : /crowd|heav|dense/.test(c) ? 3 : /little|slight|light/.test(c) ? 1 : /open|empty|un/.test(c) ? 0 : /furn|normal|medium|obstruct/.test(c) ? 2 : KINDS[kind].crowd) as Room["crowd"];
    const items: Room["items"] = {}, said = new Set<EachDo>(); for (const [k] of COUNTED) { const v = t.get(r, `#${k}`); if (!v || v === "-") continue; const n = /^(none|no)$/i.test(v) ? 0 : num(v); said.add(k); if (n === null || n % 1) return bad(`"${v}" is not a number of ${k === "bin" ? "bins" : `${k}s`}.`); if (n) items[k] = n; }
    rows.push({ name, kind, count, sqft, floor, crowd, items, tasks: usual(kind, floor, items), open: KINDS[kind].ask.filter(d => !said.has(d)) });
  });
  return { rows, problems };
}
/** "7.5", "7:30", "7h 30m", or a start and an end on the clock. In minutes. */
export function minutes(s: string): number | null { let m = /^(\d{1,3}):(\d\d)(?::\d\d)?$/.exec(s); if (m) return +m[2] < 60 ? +m[1] * 60 + +m[2] : null; m = /^(?:(\d{1,3})\s*h(?:ours?|rs?)?)?\s*(?:(\d{1,2})\s*m(?:in(?:utes)?)?)?$/i.exec(s); if (s.trim() && m && (m[1] || m[2])) return +(m[1] ?? 0) * 60 + +(m[2] ?? 0); const n = num(s.replace(/\s*(hours?|hrs?)$/i, "")); return n === null ? null : Math.round(n * 60); }
const clock = (s: string): number | null => { const m = /(?:^|\s)(\d{1,2})(?::(\d\d))?(?::\d\d)?\s*(am|pm|a|p)?$/i.exec(s.trim()); if (!m) return null; let h = +m[1]; if (h > 23 || +(m[2] ?? 0) > 59) return null; if (m[3]) { if (h > 12 || !h) return null; h = (h % 12) + (/^p/i.test(m[3]) ? 12 : 0); } else if (!m[2]) return null; return h * 60 + +(m[2] ?? 0); };
export interface WeekIn { building_id: string; building: string; week: string; minutes: number; days: number }
/** One row for each shift, or one for each week. A week with fewer days than the building is cleaned is left out, wherever it is in the sheet. */
export function readHours(text: string, buildings: Pick<BuildingRow, "id" | "name" | "days">[], today: string): Rows<WeekIn> {
  const t = table(text, [["building", /building|site|job|location|client|customer|project|account/i], ["in", /^(clock[ -]?in|time[ -]?in|start( time)?|in)$/i], ["out", /^(clock[ -]?out|time[ -]?out|end( time)?|finish|out)$/i], ["week", /week|period/i], ["date", /date|day/i], ["hours", /hours|hrs|time|total|duration/i]]); if (t.problem) return { rows: [], problems: [t.problem] };
  const weekly = !t.has("date") && t.has("week"), clocked = !t.has("hours") && t.has("in") && t.has("out"), gone = [!t.has("building") && "the building", !t.has("date") && !t.has("week") && "the date", !t.has("hours") && !clocked && "the hours"].filter(Boolean); if (gone.length) return { rows: [], problems: [`No column for ${gone.join(" or ")} was found. The first row must name the columns.`] };
  const by = new Map(buildings.map(b => [norm(b.name), b])), problems: string[] = [], strange = new Map<string, number>(), sum = new Map<string, WeekIn & { dates: Set<string>; need: number }>();
  t.body.forEach((r, i) => {
    const bad = (s: string) => void problems.push(`Row ${i + 2}: ${s}`), who = t.get(r, "building"); if (!who || /^(sub ?|grand )?totals?\b/i.test(who)) return; const d = readDate(t.get(r, weekly ? "week" : "date").replace(/\s*(-|to|through)\s+\d.*$/i, ""), today)?.slice(0, 10); if (!d) return bad(`"${t.get(r, weekly ? "week" : "date")}" is not a date.`);
    let m: number | null; if (clocked) { const a = clock(t.get(r, "in")), z = clock(t.get(r, "out")); m = a === null || z === null ? null : (z - a + 1440) % 1440; } else m = minutes(t.get(r, "hours")); if (m === null) return bad(clocked ? `"${t.get(r, "in")}" to "${t.get(r, "out")}" is not a start and an end.` : `"${t.get(r, "hours")}" is not a number of hours.`); if (!weekly && m > 1440) return bad("more than 24 hours in one day.");
    const b = by.get(norm(who)); if (!b) { strange.set(who, (strange.get(who) ?? 0) + 1); return; }
    const week = monday(d), k = `${b.id} ${week}`, x = sum.get(k) ?? { building_id: b.id, building: b.name, week, minutes: 0, days: 0, dates: new Set<string>(), need: (JSON.parse(b.days) as number[]).length }; x.minutes += m; if (m > 0) x.dates.add(d); x.days = x.dates.size; sum.set(k, x);
  });
  for (const [w, n] of strange) problems.push(`There is no building called "${w.slice(0, 80)}" (${n} ${n === 1 ? "row" : "rows"}). Add it first, or change the name in the list.`);
  const rows = [...sum.values()].sort((a, b) => a.building.localeCompare(b.building) || a.week.localeCompare(b.week)).filter(x => { if (x.minutes < 1) return false; const cut = !weekly && x.days < x.need; if (cut) problems.push(`${x.building}, week of ${x.week}: only ${x.days} of ${x.need} days are in the sheet, so we left it out. If that was all the work of that week, type it under Hours.`); return !cut; });
  return { rows: rows.map(({ dates: _, need: __, ...x }) => x), problems };
}
