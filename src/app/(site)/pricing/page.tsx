import type { Metadata } from "next";
import Link from "next/link";
import { product } from "@config";
import { Short } from "@/client/dusk";
export const metadata: Metadata = { title: "Pricing", description: "TruePace costs $39 a month for one person or $79 a month for a crew of up to ten. The first 30 days are free." };
export default function Page() {
  const [solo, crew] = product.plans;
  return <><div className="wrap price-top"><h1>One price a month, with everything in it</h1><p className="lead">Both plans have the walk, the price, proposals, the link for your customer and the weekly hours.</p></div>
    <div className="block"><div className="wrap">
      <section className="plan solo" aria-labelledby="p1"><h2 id="p1">{solo.name}</h2><p className="amount">${solo.monthly} <span>a month</span></p><ul><li>One person</li><li>{solo.limits.bids} new bids in any 30 days</li><li>As many running jobs as you like</li></ul><Link className="button" href="/sign-up" prefetch={false}>Start with Solo</Link></section>
      <section className="plan crew" aria-labelledby="p2"><h2 id="p2">{crew.name}</h2><p className="amount">${crew.monthly} <span>a month</span></p><ul><li>Up to {crew.limits.members} people, for supervisors who walk buildings and time tasks</li><li>{crew.limits.bids} new bids in any 30 days</li><li>As many running jobs as you like</li><li>Owners set the costs and the margin</li></ul><Link className="button" href="/sign-up" prefetch={false}>Start with Crew</Link></section>
    </div></div>
    <section className="wrap wrong-bid" aria-labelledby="wb"><h2 id="wb">What does one short bid cost you?</h2><Short /></section>
    <section className="wrap small-print" aria-labelledby="sp"><h2 id="sp">The rest</h2><dl><div><dt>The first 30 days</dt><dd>Free, with everything in Crew. No card. If you don&apos;t choose a plan, you can still read and download all of it.</dd></div><div><dt>Stopping</dt><dd>At the end of any month. Your data stays yours to export.</dd></div><div><dt>More than ten people</dt><dd><Link href="/contact" prefetch={false}>Write to us</Link> and say how many.</dd></div></dl></section></>;
}
