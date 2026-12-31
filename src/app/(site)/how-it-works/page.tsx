import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
export const metadata: Metadata = { title: "How it works", description: "From a job you already clean to a signed proposal: the hours, the price, the crew and the weeks after." };
const STEPS = [
  ["Sunday, at the kitchen table", "Tell it about a job you clean", "Add the rooms of one or two buildings and the hours your crew spends there in a week. That is how it learns that your people are quick with a vacuum and slow in restrooms, or the other way round. Type your wage and costs once.", "pace", "The pace page, with a bar for each kind of work and how sure we are", 860, 700],
  ["Tuesday, 4 PM, at the new building", "Walk the rooms", "Pick a kind of room, type the size, count the desks and toilets. The hours and the price grow at the bottom of the screen. Ten private offices the same? Count one and type 10.", "walk", "The walk on a phone, with a list of rooms and a running price", 390, 700],
  ["Tuesday, 5 PM, in the van", "Look at the price before they do", "You see the likely hours and how far off they could be, how many people to send, and the chance that this price loses money. Use the price as it is or type your own.", "price", "The price page, with where each dollar goes", 860, 700],
  ["Tuesday, 5:10 PM", "Send it", "The proposal lists every room and how often each thing is done. Send a link or a PDF. They accept with their name, or ask a question.", "offer", "A proposal with the price and the list of work for each room", 860, 700],
  ["Every week after", "Watch the hours", "Add the week, or paste the time sheet for all jobs at once. A job that runs over is flagged, and each job makes the next bid better.", "hours", "A job over its bid, week by week", 860, 700],
] as const;
export default function Page() {
  return <><div className="wrap how-top"><h1>One bid, from the kitchen table to the first month</h1><p className="lead">A small firm bids in the hours between two jobs. This is where TruePace fits in them.</p></div>
    <ol className="evening">{STEPS.map(([when, t, d, shot, alt, w, h], i) => <li key={t} data-shot={shot}><div className="wrap"><div><time>{when}</time><h2>{t}</h2><p>{d}</p></div><Image src={`/shots/${shot}.webp`} alt={alt} width={w} height={h} sizes="(max-width: 60rem) 92vw, 42rem" loading={i ? "lazy" : "eager"} /></div></li>)}</ol>
    <div className="wrap how-end"><h2>What it leaves to you</h2><p>It suggests hours and a price. You decide what to charge, what the contract says, and what you pay your people. It doesn&apos;t cover hospitals, food plants, high windows or contracts with a wage set by the government.</p><p><Link className="button" href="/sign-up" prefetch={false}>Start free</Link></p></div></>;
}
