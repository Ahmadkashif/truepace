"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { guess, type Pace, paceOf } from "@/engine/pace";
import { answer, area, type Changed, CROWD, type Do, doName, EACH_DO, type EachDo, fits, type Floor, FLOOR_DO, groupOf, isEach, isFloor, type Kind, KINDS, kinds, lines, load, minutesOnce, type Often, perWeek, type Room, type Task, toCount, usual, things, many } from "@/engine/work";
import { Counter, Select } from "./fields";
import { send } from "./send";

const OFTEN: [string, string][] = [["visit-1", "Every visit"], ...[5, 4, 3, 2].map(n => [`week-${n}`, `${n} times a week`] as [string, string]), ["week-1", "Once a week"], ["month-2", "Twice a month"], ["month-1", "Once a month"], ["year-6", "Every two months"], ["year-4", "Four times a year"], ["year-2", "Twice a year"], ["year-1", "Once a year"]];
const key = (o: Often) => `${o.per}-${o.n}`, un = (s: string): Often => { const [per, n] = s.split("-"); return { per: per as Often["per"], n: +n }; };
export const mins = (m: number) => { const r = Math.round(m); return r >= 60 ? `${Math.floor(r / 60)} h ${r % 60 ? `${r % 60} min` : ""}`.trim() : m > 0 && r < 1 ? "under a minute" : `${r} min`; };
const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), b => b.toString(16).padStart(2, "0")).join("");
export const fresh = (kind: Kind): Room => { const k = KINDS[kind], items: Room["items"] = {}; return { id: newId(), name: k.name, kind, count: 1, sqft: 0, floor: k.floor, crowd: k.crowd, items, tasks: usual(kind, k.floor, items), open: [...k.ask] }; };
/** "Toilets" in the counters: things are named by what they are, tasks by what is done. */
export const thing = (d: EachDo) => { const s = many(d); return s.charAt(0).toUpperCase() + s.slice(1); };

/** What the list left out of one room. An empty box stays a question; 0 is an answer. */
function ToCount({ room, onSave }: { room: Room; onSave: (r: Room) => void }) {
  const [v, setV] = useState<Partial<Record<EachDo, string>>>({}), open = toCount(room), id = `c-${room.id}`, given = Object.fromEntries(open.filter(d => v[d]).map(d => [d, Number(v[d])])), left = open.filter(d => !v[d]);
  return <li><form onSubmit={e => { e.preventDefault(); if (left.length < open.length) onSave(answer(room, given)); }}><h3>{room.name}{room.count > 1 && <i> × {room.count}, count one of them</i>}</h3>
    <div>{open.map(d => <p data-part="field" key={d}><label htmlFor={`${id}-${d}`}>{thing(d)}</label><input id={`${id}-${d}`} inputMode="numeric" autoComplete="off" value={v[d] ?? ""} onChange={e => setV({ ...v, [d]: e.target.value.replace(/\D/g, "").slice(0, 5) })} /></p>)}</div>
    <p className="acts"><button type="submit" disabled={left.length === open.length}>Save<span className="vh"> the counts of {room.name}</span></button>{left.length > 0 && <button type="button" className="plain" onClick={() => onSave(answer(room, { ...Object.fromEntries(left.map(d => [d, 0])), ...given }))}>{left.length === open.length ? "There is none of this" : "There is none of the rest"}<span className="vh"> in {room.name}</span></button>}</p></form></li>;
}

export function RoomEditor({ room, isNew, nights, own, pace, onSave, onCancel, onRemove, onCopy, bare }: { room: Room; isNew?: boolean; nights: number; own: Changed; pace: Pace; onSave?: (r: Room) => void; onCancel?: () => void; onRemove?: () => void; onCopy?: (r: Room) => void; bare?: boolean }) {
  const [r, setR] = useState<Room>(isNew ? room : { ...room, open: toCount(room) }), [auto, setAuto] = useState(!!isNew), [len, setLen] = useState(""), [wid, setWid] = useState(""), [say, setSay] = useState(""), [none, setNone] = useState(false), [more, setMore] = useState<EachDo[]>([]), top = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (!bare) top.current?.focus(); }, [bare]);
  const change = (c: Partial<Room>) => { setNone(false); setR(x => { const y = { ...x, ...c }; if (auto && ("items" in c || "floor" in c)) y.tasks = usual(y.kind, y.floor, y.items).map(t => { const was = x.tasks.find(o => o.do === t.do); return was ?? t; }); else if (c.items) { const was = toCount(x).filter(d => c.items![d]); if (was.length) return { ...answer(y, Object.fromEntries(was.map(d => [d, c.items![d]!]))), open: x.open }; } else if ("floor" in c) y.tasks = y.tasks.filter(t => fits(t.do, y.floor)); return y; }); };
  const task = (i: number, t: Task | null) => { setAuto(false); setR(x => ({ ...x, tasks: t ? x.tasks.map((o, j) => (j === i ? t : o)) : x.tasks.filter((_, j) => j !== i) })); };
  const measure = (l: string, w: string) => { setLen(l); setWid(w); const a = parseFloat(l) * parseFloat(w); if (a > 0) change({ sqft: Math.round(a) }); };
  const ask = [...new Set<EachDo>([...KINDS[r.kind].ask, ...(Object.keys(r.items) as EachDo[]), ...more])], can = ([...FLOOR_DO, ...EACH_DO] as Do[]).filter(d => fits(d, r.floor) && !r.tasks.some(t => t.do === d)), week = (t: Task) => minutesOnce(r, t, own) * r.count * perWeek(t.often, nights) * paceOf(pace, groupOf(t.do));
  const all = r.tasks.reduce((s, t) => s + week(t), 0), counts = r.tasks.some(t => isFloor(t.do)) && !r.sqft;
  const ok = () => { const n = r.name.trim(); if (!n) return setSay("Give the room a name."); if (counts) return setSay("How big is the room? The floor work needs a size."); if (r.tasks.some(t => t.do === "own" && !t.name?.trim())) return setSay("Name your own task."); const gone = r.tasks.find(t => isEach(t.do) && !r.items[t.do]); if (gone) return setSay(`${doName(gone.do)}: how many are there? Count them, or take the task off.`); const open = toCount(r); if (open.length && !none) { setNone(true); return setSay(`Still to count: ${things(open)}. Count them, or press "${isNew ? "Add" : "Save"} this room" again if there are none.`); } onSave?.({ ...r, name: n, open: [] }); };
  return (
    <div className="editor">
      {!bare && <h2 ref={top} tabIndex={-1}>{isNew ? `New room: ${KINDS[r.kind].name.toLowerCase()}` : room.name}</h2>}
      <div className="cols">
        <div className="is">
          {!bare && <p data-part="field"><label htmlFor="rn">Room name</label><input id="rn" value={r.name} maxLength={80} onChange={e => change({ name: e.target.value })} /></p>}
          <div className="size"><p data-part="field"><label htmlFor="rl">Length, feet</label><input id="rl" inputMode="decimal" value={len} onChange={e => measure(e.target.value, wid)} /></p><i aria-hidden="true">×</i><p data-part="field"><label htmlFor="rw">Width, feet</label><input id="rw" inputMode="decimal" value={wid} onChange={e => measure(len, e.target.value)} /></p><i aria-hidden="true">=</i><p data-part="field"><label htmlFor="rs">Square feet</label><input id="rs" inputMode="numeric" value={r.sqft ? r.sqft.toLocaleString("en-US") : ""} onChange={e => { setLen(""); setWid(""); change({ sqft: Math.min(1_000_000, Number(e.target.value.replace(/\D/g, ""))) }); }} /></p></div>
          <fieldset className="pickone"><legend>Floor</legend><div>{([["carpet", "Carpet"], ["hard", "Hard"], ["none", "No floor work"]] as [Floor, string][]).map(([v, t]) => <label key={v}><input type="radio" name={`floor-${room.id}`} checked={r.floor === v} onChange={() => change({ floor: v })} /><span>{t}</span></label>)}</div></fieldset>
          <fieldset className="pickone"><legend>How full is it?</legend><div>{CROWD.map((t, i) => <label key={t}><input type="radio" name={`crowd-${room.id}`} checked={r.crowd === i} onChange={() => change({ crowd: i as Room["crowd"] })} /><span>{t}</span></label>)}</div></fieldset>
          <div className="counters"><Counter label="Rooms just like this" value={r.count} min={1} max={5000} onChange={v => change({ count: v })} />{ask.map(d => <Counter key={d} label={thing(d)} value={r.items[d] ?? 0} onChange={v => { const items = { ...r.items }; if (v) items[d] = v; else delete items[d]; change({ items }); }} />)}</div>
          {!bare && <Select label="Count something else" value="" options={[["", "Choose"], ...EACH_DO.filter(d => !ask.includes(d)).map(d => [d, thing(d)] as [string, string])]} onChange={v => v && setMore([...more, v as EachDo])} />}
          {r.count > 1 && <p className="hint">Size and counts are for one room. We multiply by {r.count}.</p>}
        </div>
        <div className="work"><h3>Work, and how often</h3>
          {r.tasks.length === 0 && <p className="hint">Nothing to clean here yet. Count what is in the room, or add a task.</p>}
          <ul>{r.tasks.map((t, i) => { const nm = doName(t.do, t.name); return <li key={`${t.do}${i}`}>
            {t.do === "own" ? <span className="own"><input aria-label="Your own task" placeholder="Water the plants" value={t.name} maxLength={80} onChange={e => task(i, { ...t, name: e.target.value })} /><label><input aria-label={`Minutes in one room: ${t.name || "your own task"}`} inputMode="decimal" defaultValue={t.minutes} onChange={e => task(i, { ...t, minutes: Math.min(6000, parseFloat(e.target.value) || 0) })} /> min</label></span> : <b>{nm}</b>}
            <select aria-label={`How often: ${nm}`} value={key(t.often)} onChange={e => task(i, { ...t, often: un(e.target.value) })}>{(OFTEN.some(([v]) => v === key(t.often)) ? OFTEN : [[key(t.often), `${t.often.n} times a ${t.often.per}`] as [string, string], ...OFTEN]).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
            <span className="t">{isFloor(t.do) && !r.sqft ? "needs a size" : isEach(t.do) && !r.items[t.do] ? "needs a count" : `${mins(week(t))} a week`}</span>
            <button type="button" className="x" aria-label={`Take off: ${nm}`} onClick={() => task(i, null)}>×</button></li>; })}</ul>
          <Select label="Add a task" value="" options={[["", "Choose"], ...can.map(d => [d, doName(d)] as [string, string]), ["own", "Something of your own"]]} onChange={v => { if (!v) return; setAuto(false); setR(x => ({ ...x, tasks: [...x.tasks, v === "own" ? { do: "own", name: "", minutes: 5, often: { per: "visit", n: 1 } } : { do: v as Do, often: { per: "visit", n: 1 } }] })); }} />
          <p className="sum"><b>{mins(all)}</b> a week at {pace.jobs || pace.timed ? "your pace" : "the starting times"}{r.count > 1 && `, all ${r.count} rooms`}</p>
        </div>
      </div>
      {onSave && <><p role="alert" data-part="error">{say}</p><p className="acts"><button type="button" onClick={ok}>{isNew ? "Add this room" : "Save this room"}</button><button type="button" className="plain" onClick={onCancel}>Cancel</button>{onCopy && <button type="button" className="plain" onClick={() => onCopy(r)}>Add one like it</button>}{onRemove && <button type="button" className="plain" onClick={onRemove}>Remove this room</button>}</p></>}
    </div>
  );
}

type Waiting = { save: Room[]; remove: string[] };
/** The walk-through. Every room is kept on the phone until the server has it, so a basement without signal loses nothing. */
export function Walk({ building, rooms: first, nights, setup, own, pace, hourly }: { building: string; rooms: Room[]; nights: number; setup: number; own: Changed; pace: Pace; hourly: { direct: number; share: number; other: number } | null }) {
  const [rooms, setRooms] = useState(first), [at, setAt] = useState<{ room: Room; isNew: boolean } | null>(null), [pick, setPick] = useState(first.length === 0), [wait, setWait] = useState<Waiting>({ save: [], remove: [] }), [say, setSay] = useState(""), [gone, setGone] = useState<Room | null>(null), store = `truepace-walk-${building}`, busy = useRef(false), queue = useRef<Waiting>({ save: [], remove: [] }), add = useRef<HTMLButtonElement>(null);
  const keep = useCallback((w: Waiting) => { queue.current = w; setWait(w); try { if (w.save.length || w.remove.length) localStorage.setItem(store, JSON.stringify(w)); else localStorage.removeItem(store); } catch { /* private window: the page itself still holds them */ } }, [store]);
  const flush = useCallback(async () => {
    const w = queue.current; if (busy.current || (!w.save.length && !w.remove.length)) return; busy.current = true;
    try { await send(`/api/buildings/${building}/rooms`, w, "PUT"); const now = queue.current; keep({ save: now.save.filter(r => !w.save.includes(r)), remove: now.remove.filter(r => !w.remove.includes(r)) }); setSay(""); }
    catch (e) { const m = (e as Error).message; setSay(/reach the server/.test(m) ? "No signal. Your rooms are kept on this phone and sent when it is back." : m); }
    busy.current = false; if (queue.current !== w && queue.current.save.length + queue.current.remove.length && navigator.onLine) void flush();
  }, [building, keep]);
  useEffect(() => { try { const s = localStorage.getItem(store); if (s) { const w = JSON.parse(s) as Waiting; setRooms(x => [...x.filter(r => !w.remove.includes(r.id)).map(r => w.save.find(y => y.id === r.id) ?? r), ...w.save.filter(r => !x.some(y => y.id === r.id))]); keep(w); void flush(); } } catch { /* nothing kept */ } const go = () => void flush(), t = setInterval(go, 15_000); addEventListener("online", go); return () => { clearInterval(t); removeEventListener("online", go); }; }, [flush, keep, store]);
  const put = (r: Room) => { setRooms(x => (x.some(y => y.id === r.id) ? x.map(y => (y.id === r.id ? r : y)) : [...x, r])); const w = queue.current; keep({ save: [...w.save.filter(y => y.id !== r.id), r], remove: w.remove.filter(i => i !== r.id) }); void flush(); };
  const drop = (r: Room) => { setRooms(x => x.filter(y => y.id !== r.id)); const w = queue.current; keep({ save: w.save.filter(y => y.id !== r.id), remove: [...w.remove, r.id] }); void flush(); setGone(r); setAt(null); };
  const sum = useMemo(() => { const g = guess(pace, load(lines({ nights, setup, rooms }, own))), h = (g.minutes * 52) / 12 / 60; return { g, price: hourly && g.minutes && !rooms.some(r => toCount(r).length) ? Math.ceil((h * hourly.direct + hourly.other) / (1 - hourly.share)) : 0, sq: area({ rooms }) }; }, [rooms, nights, setup, own, pace, hourly]);
  const weekOf = (r: Room) => lines({ nights, setup: 0, rooms: [r] }, own).reduce((t, l) => t + l.week * paceOf(pace, l.group), 0), left = wait.save.length + wait.remove.length, open = rooms.filter(r => toCount(r).length);
  return (
    <section className="walk" aria-label="Rooms">
      {open.length > 0 && <section className="tocount" id="count" aria-labelledby="tc"><h2 id="tc">{open.length === 1 ? "One room needs its counts" : `${open.length} rooms need their counts`} before there is a price</h2><p>How many are in one room? Type 0 where there are none. Without them the price would be too low.</p><ul>{open.map(r => <ToCount key={r.id} room={r} onSave={put} />)}</ul></section>}
      {rooms.length > 0 && <ul className="rooms">{rooms.map(r => (at?.room.id === r.id && !at.isNew) ? <li key={r.id} className="open"><RoomEditor room={at.room} nights={nights} own={own} pace={pace} onCancel={() => setAt(null)} onSave={x => { put(x); setAt(null); }} onRemove={() => drop(r)} onCopy={x => { put(x); setAt({ room: { ...x, id: newId(), name: `${x.name} 2`.slice(0, 80) }, isNew: true }); }} /></li>
        : <li key={r.id}><button type="button" className="room" onClick={() => { setAt({ room: r, isNew: false }); setPick(false); }}><b>{r.name}{r.count > 1 && <i> × {r.count}</i>}</b><span>{r.sqft ? `${(r.sqft * r.count).toLocaleString("en-US")} sq ft` : ""}{r.floor !== "none" && ` ${r.floor}`}</span><em>{toCount(r).length ? "Still to count" : `${mins(weekOf(r))} a week`}</em></button></li>)}</ul>}
      {gone && <p role="status" className="undo">{gone.name} is removed. <button type="button" className="plain" onClick={() => { put(gone); setGone(null); }}>Put it back</button></p>}
      {at?.isNew ? <div className="adding"><RoomEditor key={at.room.id} room={at.room} isNew nights={nights} own={own} pace={pace} onCancel={() => setAt(null)} onSave={x => { put(x); setAt(null); setTimeout(() => add.current?.focus(), 0); }} /></div>
        : pick ? <div className="kinds"><h2>What kind of room is it?</h2><div>{kinds.map(k => <button type="button" key={k} className="plain" onClick={() => { setAt({ room: fresh(k), isNew: true }); setPick(false); }}>{KINDS[k].name}</button>)}</div>{rooms.length > 0 && <button type="button" className="plain" onClick={() => setPick(false)}>Cancel</button>}</div>
        : <p className="acts"><button type="button" ref={add} onClick={() => { setAt(null); setPick(true); }}>Add a room</button></p>}
      <div className="tally" role="status"><p><b>{sum.sq.toLocaleString("en-US")}</b> sq ft</p><p><b>{mins(sum.g.minutes)}</b> a week{open.length > 0 && " so far"}</p>{open.length > 0 && <p><a href="#count">{open.length === 1 ? "1 room" : `${open.length} rooms`} to count before the price</a></p>}{sum.price > 0 && <p><b>${sum.price.toLocaleString("en-US")}</b> a month</p>}<p className="state">{left ? say || `Saving ${left}` : say || (rooms.length ? "Saved" : "")}</p></div>
    </section>
  );
}
