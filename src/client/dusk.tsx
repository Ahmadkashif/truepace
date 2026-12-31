"use client";
import { type CSSProperties, useMemo, useState } from "react";
import { guess, learn } from "@/engine/pace";
import { type Costs, monthly, priceFor } from "@/engine/price";
import { type EachDo, KINDS, type Kind, lines, load, minutesOnce, regular, type Room, total, usual } from "@/engine/work";
import { Scene } from "@/ui/rooms";
import { Counter } from "./fields";

/** Example costs for the pages. A firm types its own. */
export const EXAMPLE: Costs = { wage: 18, payroll: 12, supplies: 6, overhead: 12, margin: 18 };
const room = (id: string, name: string, kind: Kind, sqft: number, items: Room["items"], count = 1): Room => ({ id, name, kind, count, sqft, floor: KINDS[kind].floor, crowd: KINDS[kind].crowd, items, tasks: usual(kind, KINDS[kind].floor, items) });
const CLEAN = [room("a", "Open office", "open", 4600, { desk: 40, bin: 20 }), room("b", "Restrooms", "restroom", 180, { toilet: 3, sink: 3, mirror: 2, towel: 2, bin: 1 }, 2), room("c", "Lobby", "lobby", 500, { glassdoor: 2, table: 1, bin: 1 }), room("d", "Kitchen", "kitchen", 300, { table: 3, chair: 10, sink: 1, bin: 2 })];
const BID = [room("1", "Private offices", "office", 150, { desk: 1, bin: 1, door: 1 }, 10), room("2", "Meeting rooms", "meeting", 280, { table: 1, chair: 8, bin: 1, glassdoor: 1 }, 3), room("3", "Open office", "open", 6200, { desk: 54, bin: 26 }), room("4", "Kitchen", "kitchen", 380, { table: 4, chair: 14, sink: 2, bin: 3 }), room("5", "Lobby", "lobby", 700, { glassdoor: 4, table: 2, bin: 2 }), room("6", "Restrooms", "restroom", 240, { toilet: 4, sink: 4, urinal: 1, mirror: 2, towel: 2, bin: 2 }, 2)];
const work = (rooms: Room[]) => lines({ nights: 5, setup: rooms.length ? 15 : 0, rooms });
const LEFT = load(regular(work(CLEAN))), BOOK = Math.round((total(LEFT) / 60) * 2) / 2, MIN = Math.round(BOOK * 0.7), MAX = Math.round(BOOK * 1.7);
const dollars = (n: number) => `$${n.toLocaleString("en-US")}`, tidy = (cents: number) => Math.ceil(cents / 100), h = (m: number) => { const x = m / 60; return x < 10 ? x.toFixed(1) : String(Math.round(x)); };

/** The building you clean teaches the building you're bidding on. */
export function Dusk() {
  const [hours, setHours] = useState(Math.round(BOOK * 1.25 * 2) / 2), [on, setOn] = useState<string[]>(BID.map(r => r.id));
  const out = useMemo(() => { const base = load(work(BID.filter(r => on.includes(r.id)))), g = guess(learn([{ base: LEFT, took: hours * 60 }]), base), p = (m: number) => tidy(priceFor(monthly(m), EXAMPLE).price); return { minutes: g.minutes, price: p(g.minutes), book: total(base), bookPrice: p(total(base)) }; }, [hours, on]);
  const flip = (id: string) => setOn(on.includes(id) ? on.filter(x => x !== id) : [...on, id]), gap = out.price - out.bookPrice;
  return (
    <>
      <div className="house mine" style={{ "--beat": `${(hours / BOOK) * 1.5}s` } as CSSProperties}>
        <div className="sign"><label htmlFor="hero-hours">A building you clean takes <b>{hours} hours</b> a week</label><input id="hero-hours" type="range" min={MIN} max={MAX} step={0.5} value={hours} onChange={e => setHours(Number(e.target.value))} aria-valuetext={`${hours} hours a week`} /><p>The public starting times say {BOOK}. Slide it to what your crew needs.</p></div>
        <div className="floors">{CLEAN.map(r => <div key={r.id} className="cell" data-on><Scene kind={r.kind} who={r.id === "a" ? "vacuum" : r.id === "b" ? "mop" : undefined} /></div>)}</div>
      </div>
      <div className="house bid">
        <div className="sign" role="status"><p>So the one you&apos;re bidding on takes <b>{h(out.minutes)} hours</b> a week</p><strong>{on.length ? `${dollars(out.price)} a month` : "Light a room"}</strong><p>{on.length ? gap === 0 ? "The same as with the starting times." : `The starting times would give ${dollars(out.bookPrice)}. That is ${dollars(Math.abs(gap))} too ${gap > 0 ? "low" : "high"} for this crew.` : "Tap a dark window to add it to the bid."}</p></div>
        <div className="floors">{BID.map(r => <button key={r.id} type="button" className="cell" data-on={on.includes(r.id) || undefined} aria-pressed={on.includes(r.id)} onClick={() => flip(r.id)}><Scene kind={r.kind} /><span>{r.name}{r.count > 1 && ` × ${r.count}`}</span></button>)}</div>
      </div>
    </>
  );
}

const PARTS: [EachDo, string][] = [["toilet", "Toilets"], ["urinal", "Urinals"], ["sink", "Sinks"], ["towel", "Paper holders"]];
/** One restroom, counted. The drawing has as many of each as you say. */
export function OneRoom() {
  const [n, setN] = useState<Partial<Record<EachDo, number>>>({ toilet: 3, urinal: 1, sink: 3, towel: 2 }), r = room("x", "Restroom", "restroom", 90 + 32 * ((n.toilet ?? 0) + (n.urinal ?? 0)) + 12 * (n.sink ?? 0), Object.fromEntries(Object.entries({ ...n, mirror: n.sink ? 1 : 0, bin: 1 }).filter(([, v]) => v)));
  const each = r.tasks.reduce((s, t) => s + (t.often.per === "visit" ? minutesOnce(r, t) : 0), 0), dear = Math.round((priceFor(monthly(each * 5), EXAMPLE).price) / 100), w = 46 * (n.toilet ?? 0) + 30 * (n.urinal ?? 0) + 40 * (n.sink ?? 0) + 24 * (n.towel ?? 0) + 40;
  let x = 20; const items = PARTS.flatMap(([k]) => Array.from({ length: n[k] ?? 0 }, (_, i) => { const at = x; x += { toilet: 46, urinal: 30, sink: 40, towel: 24 }[k as "toilet"]; return <g key={k + i} transform={`translate(${at} 0)`}>{k === "toilet" ? <><path d="M0 20h42v82H0z" fill="#c3d6e6" /><path d="M13 52h16v18H13z" fill="#fff" /><path d="M10 70h22c0 14-5 20-8 22v10h-6V92c-3-2-8-8-8-22z" fill="#fff" /><path d="M0 14h3v96H0zM42 14h3v96h-3z" fill="#0b4f8f" /></> : k === "urinal" ? <path d="M4 42h20v24c0 9-5 14-10 14S4 75 4 66zM9 47v18a5 5 0 0010 0V47z" fill="#fff" fillRule="evenodd" /> : k === "sink" ? <><path d="M4 18h30v30H4z" fill="#a9c7de" /><path d="M2 64h34c0 11-7 16-17 16S2 75 2 64z" fill="#fff" /><path d="M17 54h4v10h-4z" fill="#0b4f8f" /></> : <path d="M2 44h18v24H2zM6 68h10v9H6z" fill="#fff" />}</g>; }));
  return (
    <div className="oneroom">
      <svg viewBox={`0 0 ${Math.max(300, w)} 130`} preserveAspectRatio="xMinYMax meet" role="img" aria-label={`A restroom with ${PARTS.map(([k, t]) => `${n[k] ?? 0} ${t.toLowerCase()}`).join(", ")}`}><path d="M0 110h4000v20H0z" fill="#8fa9bb" />{items}</svg>
      <div className="count">{PARTS.map(([k, t]) => <Counter key={k} label={t} value={n[k] ?? 0} max={8} onChange={v => setN({ ...n, [k]: v })} />)}</div>
      <p role="status"><b>{Math.round(each)} minutes</b> every visit, before we know your crew. Five visits a week come to {dollars(dear)} of the monthly price.</p>
    </div>
  );
}

/** What a bid that is short on hours costs, in the visitor's own figures. */
export function Short() {
  const [short, setShort] = useState(3), [wage, setWage] = useState("18"), w = Math.max(0, Number(wage) || 0), cost = (monthly(short * 60) * w * (1 + EXAMPLE.payroll / 100) * (1 + EXAMPLE.supplies / 100));
  return <div className="short"><p><label htmlFor="sh">One job takes <b>{short} {short === 1 ? "hour" : "hours"}</b> a week more than you bid</label><input id="sh" type="range" min={0.5} max={15} step={0.5} value={short} onChange={e => setShort(Number(e.target.value))} aria-valuetext={`${short} hours a week`} /></p><p data-part="field"><label htmlFor="shw">Your wage, dollars an hour</label><input id="shw" inputMode="decimal" value={wage} onChange={e => setWage(e.target.value)} /></p><p role="status" className="sum"><strong>{dollars(Math.round(cost * 12))}</strong> a year out of your pocket, on that one job</p><small>With {EXAMPLE.payroll}% payroll costs and {EXAMPLE.supplies}% supplies on top of the wage. Put your own in the product.</small></div>;
}
