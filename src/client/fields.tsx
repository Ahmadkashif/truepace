"use client";
import { type ReactNode, useId, useState } from "react";
import { send } from "./send";
export function Select({ label, name, options, value = "", hint, onChange }: { label: string; name?: string; options: [string, string][]; value?: string; hint?: string; onChange?: (v: string) => void }) {
  const id = useId(); return <p data-part="field"><label htmlFor={id}>{label}</label><select id={id} name={name} {...(onChange ? { value, onChange: e => onChange(e.target.value) } : { defaultValue: value })} aria-describedby={hint ? `${id}-h` : undefined}>{options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>{hint && <small id={`${id}-h`}>{hint}</small>}</p>;
}
export function Area({ label, name, hint, rows = 3, value = "", required, max }: { label: string; name: string; hint?: string; rows?: number; value?: string; required?: boolean; max?: number }) {
  const id = useId(); return <p data-part="field"><label htmlFor={id}>{label}</label><textarea id={id} name={name} rows={rows} defaultValue={value} required={required} maxLength={max} aria-describedby={hint ? `${id}-h` : undefined} />{hint && <small id={`${id}-h`}>{hint}</small>}</p>;
}
/** A number with a big minus and plus, for a thumb. */
export function Counter({ label, value, onChange, min = 0, max = 100_000 }: { label: string; value: number; onChange: (v: number) => void; min?: number; max?: number }) {
  const id = useId(), set = (v: number) => onChange(Math.max(min, Math.min(max, Math.round(v) || 0)));
  return <div className="counter"><label htmlFor={id}>{label}</label><span><button type="button" className="plain" aria-label={`One less: ${label}`} disabled={value <= min} onClick={() => set(value - 1)}>−</button><input id={id} inputMode="numeric" value={value} onFocus={e => e.target.select()} onChange={e => set(Number(e.target.value.replace(/\D/g, "")))} /><button type="button" className="plain" aria-label={`One more: ${label}`} onClick={() => set(value + 1)}>+</button></span></div>;
}
const WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], FULL = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
export function Days({ value }: { value: number[] }) {
  return <fieldset className="days"><legend>Cleaning days</legend><div>{WEEK.map((d, i) => <label key={d}><input type="checkbox" name={`day${i}`} aria-label={FULL[i]} defaultChecked={value.includes(i)} /><span aria-hidden="true">{d}</span></label>)}</div></fieldset>;
}
export const daysIn = (v: Record<string, string>) => WEEK.flatMap((_, i) => (v[`day${i}`] ? [i] : []));
/** Paste a list, look at what was understood, then add it. */
export function PasteList<T>({ path, columns, example, look, what = ["row", "rows"], file }: { path: string; columns: ReactNode; example: string; look: (row: T) => ReactNode; what?: [string, string]; file?: string }) {
  const [text, setText] = useState(""), [got, setGot] = useState<{ rows: T[]; problems: string[] } | null>(null), [say, setSay] = useState(""), [busy, setBusy] = useState(false), id = useId();
  const run = async (save: boolean) => { setBusy(true); setSay(""); try { const r = await send<{ rows: T[]; problems: string[] }>(path, { text, save }); if (save) window.location.reload(); else setGot(r); } catch (e) { setSay((e as Error).message); setGot(null); } setBusy(false); };
  return (
    <div className="paste">
      <p>{columns}</p>
      <p data-part="field"><label htmlFor={id}>Paste from your spreadsheet, headings included</label><textarea id={id} rows={6} value={text} placeholder={example} onChange={e => { setText(e.target.value); setGot(null); }} /></p>
      <p data-part="field"><label htmlFor={`${id}f`}>{file ?? "Or choose a CSV file"}</label><input id={`${id}f`} type="file" accept=".csv,.txt,.tsv,text/csv,text/plain" onChange={async e => { const f = e.target.files?.[0]; if (!f) return; if (f.size > 1_500_000) { setSay("That file is too large. Split the list."); return; } setText(await f.text()); setGot(null); }} /></p>
      <p role="alert" data-part="error">{say}</p>
      {got && <div role="status"><p><b>{got.rows.length} {what[got.rows.length === 1 ? 0 : 1]} understood{got.problems.length ? `, ${got.problems.length} ${got.problems.length === 1 ? "thing" : "things"} to look at` : ""}.</b></p>{got.problems.length > 0 && <ul className="wrong">{got.problems.slice(0, 20).map(p => <li key={p}>{p}</li>)}{got.problems.length > 20 && <li>and {got.problems.length - 20} more</li>}</ul>}{got.rows.length > 0 && <ul className="seen">{got.rows.slice(0, 15).map((r, i) => <li key={i}>{look(r)}</li>)}{got.rows.length > 15 && <li>and {got.rows.length - 15} more</li>}</ul>}</div>}
      <p className="acts">{got?.rows.length ? <button type="button" disabled={busy} onClick={() => run(true)}>{`Add ${got.rows.length} ${what[got.rows.length === 1 ? 0 : 1]}`}</button> : <button type="button" disabled={busy || !text.trim()} onClick={() => run(false)}>Look at the list</button>}</p>
    </div>
  );
}
