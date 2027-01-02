import Link from "next/link";
import { things } from "@/engine/work";
import type { Open } from "@/product/estimate";
/** Shown where a price would be, while rooms still have things to count. */
export function ToCountFirst({ id, open }: { id: string; open: Open[] }) {
  return <section className="empty first"><h2>Count what is in {open.length === 1 ? "one room" : `${open.length} rooms`} first</h2><p>Without these counts the price would be too low, so we don't show one yet.</p><ul className="plainlist">{open.slice(0, 20).map(o => <li key={o.room.id}><b>{o.room.name}</b>: {things(o.things)}</li>)}{open.length > 20 && <li>and {open.length - 20} more</li>}</ul><p><Link className="button" href={`/app/b/${id}#count`}>Count them</Link></p></section>;
}
