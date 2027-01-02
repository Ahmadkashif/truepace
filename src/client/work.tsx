"use client";
import { useEffect, useRef, useState } from "react";
import { CROWD, doName, EACH_DO, type EachDo, FLOOR_DO, isFloor, things, times } from "@/engine/work";
import { Area, Counter, Days, daysIn, PasteList, Select } from "./fields";
import { Field, Form } from "./form";
import { send } from "./send";
import { thing } from "./walk";

const go = (p: string) => window.location.assign(p);
export function NewBuilding({ stage, copies }: { stage: "bid" | "job"; copies: [string, string][] }) {
  const [s, setS] = useState(stage);
  return (
    <Form button={s === "bid" ? "Start the walk" : "Add the job"} action={async v => { const { building } = await send<{ building: { id: string } }>("/api/buildings", { name: v.name, customer: v.customer, address: v.address, days: daysIn(v), hours_window: v.window, stage: s, ...(v.from && { from: v.from }), ...(s === "job" && { hours: v.hours, price: v.price ?? "" }) }); go(`/app/b/${building.id}`); }}>
      <fieldset className="pickone"><legend>What is it?</legend><div><label><input type="radio" name="s" checked={s === "bid"} onChange={() => setS("bid")} /><span>A building to bid on</span></label><label><input type="radio" name="s" checked={s === "job"} onChange={() => setS("job")} /><span>A job we clean now</span></label></div></fieldset>
      <Field label="Building name" name="name" maxLength={120} placeholder="Mill House, second floor" />
      <Field label="Customer" name="customer" maxLength={120} required={false} />
      <Field label="Address" name="address" maxLength={300} required={false} />
      <Days value={[0, 1, 2, 3, 4]} />
      {s === "job" && <><Field label="Hours your crew really spends there in a week" name="hours" inputMode="decimal" hint="All people together, for the regular cleaning. You can add weeks later." /><Field label="What you charge for a month, in dollars" name="price" inputMode="decimal" required={false} /></>}
      <Field label="Hours you may be in the building each time" name="window" inputMode="decimal" defaultValue="4" hint="From when they leave until you must be out. It decides how many people you send." />
      {copies.length > 0 && <Select label="Start from the rooms of" name="from" options={[["", "Nothing, I will walk it"], ...copies]} />}
    </Form>
  );
}
export interface B { id: string; name: string; customer: string; email: string; address: string; note: string; days: number[]; setup: number; hours_window: number }
export function BuildingForm({ b }: { b: B }) {
  return (
    <Form button="Save details" action={async v => { await send(`/api/buildings/${b.id}`, { name: v.name, customer: v.customer, email: v.email, address: v.address, note: v.note, days: daysIn(v), setup: v.setup, hours_window: v.window }, "PATCH"); window.location.reload(); }}>
      <div className="inline"><Field label="Building name" name="name" defaultValue={b.name} maxLength={120} /><Field label="Customer" name="customer" defaultValue={b.customer} maxLength={120} required={false} hint="Printed on the proposal." /></div>
      <div className="inline"><Field label="Customer's email" name="email" type="email" defaultValue={b.email} required={false} /><Field label="Address" name="address" defaultValue={b.address} maxLength={300} required={false} /></div>
      <Days value={b.days} />
      <div className="inline"><Field label="Hours you may be in the building each time" name="window" inputMode="decimal" defaultValue={b.hours_window} /><Field label="Set-up and put away, minutes each time" name="setup" inputMode="numeric" defaultValue={b.setup} hint="Getting the cart out, filling buckets, locking up." /></div>
      <Area label="Notes for yourself" name="note" value={b.note} max={2000} hint="Alarm code place, keys, who to ask. Never shown to the customer." />
    </Form>
  );
}
export function PriceForm({ id, wage, margin, other, other_name, own, suggested, firm }: { id: string; wage: number | null; margin: number | null; other: number; other_name: string; own: number | null; suggested: string; firm: { wage: number | null; margin: number } }) {
  return (
    <Form button="Work out the price again" action={async v => { await send(`/api/buildings/${id}`, { wage: v.wage, margin: v.margin, other: v.other || "0", other_name: v.other_name, own_price: v.own.replace(/[$,\s]/g, "") }, "PATCH"); window.location.reload(); }}>
      <Field label="Your price for a month, in dollars" name="own" inputMode="decimal" required={false} defaultValue={own ?? ""} placeholder={suggested} hint={`Leave it empty to use the one worked out${suggested && `, $${Number(suggested).toLocaleString("en-US")}`}.`} />
      <div className="inline"><Field label="Wage on this job, dollars an hour" name="wage" inputMode="decimal" required={false} defaultValue={wage ?? ""} placeholder={firm.wage ? String(firm.wage) : ""} hint="Empty: the firm's wage." /><Field label="Margin on this job, percent" name="margin" inputMode="decimal" required={false} defaultValue={margin ?? ""} placeholder={String(firm.margin)} hint="Empty: the firm's margin." /></div>
      <div className="inline"><Field label="Anything else it costs a month, in dollars" name="other" inputMode="decimal" required={false} defaultValue={other || ""} hint="Parking, a machine you must rent." /><Field label="What that is" name="other_name" required={false} defaultValue={other_name} maxLength={100} /></div>
    </Form>
  );
}
export function CostForm({ shop, zones, first }: { shop: { wage: number | null; payroll: number; supplies: number; overhead: number; margin: number; setup: number; address: string; phone: string; email: string; terms: string; timezone: string }; zones: [string, string][]; first: boolean }) {
  return (
    <Form button="Save" action={async v => { await send("/api/shop", v, "PATCH"); if (first) go("/app"); return "Saved. Open bids use the new figures. Proposals that are out keep theirs."; }}>
      <h2>What an hour costs you</h2>
      <div className="inline"><Field label="Wage you pay, dollars an hour" name="wage" inputMode="decimal" defaultValue={shop.wage ?? ""} hint="Your own figure. We don't fill one in." /><Field label="On top of the wage, percent" name="payroll" inputMode="decimal" defaultValue={shop.payroll} hint="Payroll taxes, workers' compensation, paid leave. Your payroll company can tell you." /></div>
      <h2>What goes on top</h2>
      <div className="inline"><Field label="Supplies, percent of labor" name="supplies" inputMode="decimal" defaultValue={shop.supplies} /><Field label="Office and overhead, percent of the price" name="overhead" inputMode="decimal" defaultValue={shop.overhead} /><Field label="Margin, percent of the price" name="margin" inputMode="decimal" defaultValue={shop.margin} hint="What is left for you after everything." /></div>
      <Field label="Set-up and put away, minutes a visit" name="setup" inputMode="numeric" defaultValue={shop.setup} hint="Used when you start a new building." />
      <h2>On your proposals</h2>
      <div className="inline"><Field label="Your address" name="address" defaultValue={shop.address} required={false} maxLength={300} /><Field label="Phone" name="phone" defaultValue={shop.phone} required={false} maxLength={60} /><Field label="Email for customers" name="email" type="email" defaultValue={shop.email} required={false} /></div>
      <Area label="Terms" name="terms" rows={5} value={shop.terms} max={4000} hint="A starting text. Read it, and change it to what you really offer." />
      <Select label="Your time zone" name="timezone" value={shop.timezone} options={zones} />
    </Form>
  );
}
export function HoursForm({ id, week, max }: { id: string; week: string; max: string }) {
  return <Form className="row-form" button="Save the week" action={async v => { await send(`/api/buildings/${id}/hours`, { week: v.week, hours: v.hours }, "PUT"); window.location.reload(); }}><Field label="Any day in the week" name="week" type="date" defaultValue={week} max={max} /><Field label="Hours, all people together" name="hours" inputMode="decimal" /></Form>;
}
export function Teach({ id, on }: { id: string; on: boolean }) { const [say, setSay] = useState(""); return <><label className="check"><input type="checkbox" defaultChecked={on} onChange={async e => { try { await send(`/api/buildings/${id}`, { teaches: e.target.checked }, "PATCH"); window.location.reload(); } catch (x) { setSay((x as Error).message); } }} /> <span>Use this job to learn our pace</span></label><span role="alert" className="wrong">{say}</span></>; }
export function ProposalForm({ id, again }: { id: string; again: boolean }) {
  return <Form button={again ? "Make a new version" : "Make the proposal"} action={async v => { await send(`/api/buildings/${id}/proposal`, { note: v.note, valid: v.valid }); window.location.reload(); }}><Area label="Anything else you agreed" name="note" max={2000} hint="Printed after the list of work. For example: we don't move papers on desks." /><Field label="Days the price holds" name="valid" inputMode="numeric" defaultValue="30" /></Form>;
}
export function AnswerForm({ token, price }: { token: string; price: string }) {
  const [yes, setYes] = useState(true);
  return <Form button={yes ? `Accept at ${price} a month` : "Send the question"} action={async v => { await send(`/api/shared/${token}`, { answer: yes ? "yes" : "question", name: v.name, note: v.note ?? "" }); window.location.reload(); }}>
    <fieldset className="pickone"><legend>Your answer</legend><div><label><input type="radio" name="a" checked={yes} onChange={() => setYes(true)} /><span>Yes, start the work</span></label><label><input type="radio" name="a" checked={!yes} onChange={() => setYes(false)} /><span>I have a question or a change</span></label></div></fieldset>
    <Field label="Your name" name="name" autoComplete="name" maxLength={100} />{yes ? <Area key="y" label="A note, if you like" name="note" max={2000} hint="For example, the day you would like to start." /> : <Area key="q" label="What would you like to ask or change?" name="note" required max={2000} />}
  </Form>;
}
const TASKS: [string, string][] = [...FLOOR_DO.map(d => [d, doName(d)] as [string, string]), ...EACH_DO.map(d => [d, doName(d)] as [string, string])];
/** Time one task while somebody does it. Leaving the page doesn't stop the clock. */
export function Stopwatch() {
  const [task, setTask] = useState("toilet"), [n, setN] = useState(1), [sq, setSq] = useState(""), [crowd, setCrowd] = useState("2"), [start, setStart] = useState<number | null>(null), [sec, setSec] = useState(0), [say, setSay] = useState(""), typed = useRef<HTMLInputElement>(null), floor = isFloor(task as "mop"), K = "truepace-stopwatch";
  useEffect(() => { const s = Number(sessionStorage.getItem(K)); if (s && Date.now() - s < 86_400_000) setStart(s); }, []);
  useEffect(() => { if (!start) return; const t = setInterval(() => setSec(Math.round((Date.now() - start) / 1000)), 250); return () => clearInterval(t); }, [start]);
  const flip = () => { if (start) { setSec(Math.max(1, Math.round((Date.now() - start) / 1000))); setStart(null); sessionStorage.removeItem(K); } else { const now = Date.now(); setStart(now); setSec(0); sessionStorage.setItem(K, String(now)); } };
  const save = async () => { setSay(""); const amount = floor ? Number(sq.replace(/[,\s]/g, "")) : n; if (!(amount > 0)) return setSay("How many square feet?"); if (!sec) return setSay("Time it first, or type the minutes."); try { await send("/api/timings", { task, amount, crowd: floor ? Number(crowd) : 0, seconds: sec, note: typed.current?.value ?? "" }); window.location.reload(); } catch (e) { setSay((e as Error).message); } };
  return (
    <div className="watch"><button type="button" className="dial" data-on={!!start || undefined} onClick={flip}><b>{Math.floor(sec / 60)}:{String(sec % 60).padStart(2, "0")}</b> <span>{start ? "Stop" : sec ? "Start over" : "Start"}<span className="vh"> the clock</span></span></button>
      <div className="fields"><Select label="Task" value={task} options={TASKS} onChange={setTask} />{floor ? <div className="inline"><p data-part="field"><label htmlFor="wsq">Square feet</label><input id="wsq" inputMode="numeric" value={sq} onChange={e => setSq(e.target.value)} /></p><Select label="How full is it?" value={crowd} options={CROWD.map((c, i) => [String(i), c])} onChange={setCrowd} /></div> : <Counter label={thing(task as "toilet")} value={n} min={1} onChange={setN} />}
        <p data-part="field"><label htmlFor="wm">Or type the minutes it took</label><input id="wm" inputMode="decimal" disabled={!!start} onChange={e => setSec(Math.round((parseFloat(e.target.value) || 0) * 60))} /></p><p data-part="field"><label htmlFor="wn">Where, and who</label><input id="wn" ref={typed} maxLength={200} /></p>
        <p role="alert" data-part="error">{say}</p><p className="acts"><button type="button" disabled={!!start} onClick={save}>Save the timing</button></p></div></div>
  );
}
export function TimesForm({ own, edit }: { own: Record<string, number | number[]>; edit: boolean }) {
  return (
    <Form button="Save your times" action={async v => { const t: Record<string, unknown> = {}; for (const d of FLOOR_DO) { const c = [0, 1, 2, 3].map(i => v[`${d}${i}`]?.trim()), was = times.floor[d].minutes; t[d] = c.every((x, i) => !x || Number(x) === was[i]) ? null : c.map((x, i) => (x ? x : was[i])); } for (const d of EACH_DO) { const x = v[d]?.trim(); t[d] = !x || Number(x) === times.each[d].seconds ? null : x; } await send("/api/shop", { times: t }, "PATCH"); return "Saved."; }}>
      <div className="scroll" tabIndex={0} role="region" aria-label="Floor times"><table><caption>Floors: minutes for 1,000 square feet</caption><thead><tr><th scope="col">Task</th>{CROWD.map(c => <th key={c} scope="col">{c}</th>)}</tr></thead><tbody>{FLOOR_DO.map(d => <tr key={d}><th scope="row">{times.floor[d].name}</th>{times.floor[d].minutes.map((m, i) => <td key={i}><input name={`${d}${i}`} aria-label={`${times.floor[d].name}, ${CROWD[i].toLowerCase()}`} inputMode="decimal" defaultValue={(own[d] as number[] | undefined)?.[i] ?? m} readOnly={!edit} data-own={own[d] ? "" : undefined} /></td>)}</tr>)}</tbody></table></div>
      <div className="scroll" tabIndex={0} role="region" aria-label="Times for one of each"><table><caption>Things you count: seconds for one</caption><thead><tr><th scope="col">Task</th><th scope="col">Seconds</th><th scope="col">In the public table</th></tr></thead><tbody>{EACH_DO.map(d => <tr key={d}><th scope="row">{times.each[d].name}</th><td><input name={d} aria-label={times.each[d].name} inputMode="decimal" defaultValue={(own[d] as number | undefined) ?? times.each[d].seconds} readOnly={!edit} data-own={own[d] ? "" : undefined} /></td><td>{times.each[d].seconds}</td></tr>)}</tbody></table></div>
      {!edit && <p>Only an owner can change these.</p>}
    </Form>
  );
}
type RoomSeen = { name: string; kind: string; count: number; sqft: number; floor: string; items: Record<string, number>; open: EachDo[] };
export const PasteRooms = ({ id }: { id: string }) => <PasteList<RoomSeen> path={`/api/buildings/${id}/rooms`} what={["room", "rooms"]} columns="Columns we understand: Room, Type, Qty, Sq ft (or Length and Width), Floor, and counts such as Toilets, Sinks, Desks and Trash cans. A price needs the size of every room and a count of what is in it. Write 0 where there is none. We ask for any count that is missing." example={"Room\tSq ft\tFloor\tDesks\tTrash cans\tToilets\tSinks\nOpen office\t3,200\tCarpet\t24\t10\t\t\nMen's restroom\t180\tTile\t\t1\t3\t2"} look={r => <><b>{r.name}</b>{r.count > 1 && ` × ${r.count}`}, {r.sqft.toLocaleString("en-US")} sq ft {r.floor === "none" ? "" : r.floor}{Object.entries(r.items).map(([k, v]) => `, ${v} ${times.each[k as "bin"].one}${v === 1 ? "" : "s"}`)}{r.open.length > 0 && <small>Still to count: {things(r.open)}</small>}</>} />;
export const PasteHours = () => <PasteList<{ building: string; week: string; minutes: number }> path="/api/hours" what={["week", "weeks"]} columns="From your time clock or payroll: Building, Date and Hours, with a row for each shift. Clock in and Clock out work too, and so does one row for each week. The building names must match yours here. A week with a day missing is left out. A week that you had already is replaced." example={"Building\tDate\tHours\nMill House\t11/2/2026\t3.5\nMill House\t11/3/2026\t3.25"} look={r => <><b>{r.building}</b>, week of {r.week}: {Math.round(r.minutes / 6) / 10} h</>} />;
