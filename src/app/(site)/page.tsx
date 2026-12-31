import Link from "next/link";
import { Do } from "@/client/account-forms";
import { Dusk, OneRoom } from "@/client/dusk";
import { ERRORS, FIRMS } from "@/ui/results";

export default function Page() {
  const even = ERRORS["Spread even"];
  return (
    <>
      <section className="dusk"><div className="wrap">
        <div className="say"><h1>Price the next building from the ones you clean</h1><p>TruePace learns how long your own crew takes, so a bid covers the hours it will really need.</p><div className="acts"><Do path="/api/sample" then="/app">Open the sample firm</Do><Link className="button plain" href="/sign-up" prefetch={false}>Start free</Link></div></div>
        <Dusk />
      </div><p className="street">The figures move with the same sums the product uses. Example costs: $18 an hour, 12% payroll costs, 6% supplies, 12% overhead, 18% margin.</p></section>

      <section className="walkin" aria-labelledby="wa"><div className="wrap">
        <h2 id="wa">Walk it with your phone. Count what you see.</h2>
        <p>Pick the kind of room, type its size, tap the counters. The usual work is filled in and you change what this customer wants. No signal in the basement? The rooms stay on the phone and are sent when it comes back.</p>
        <OneRoom />
      </div></section>

      <section className="wrap two" aria-labelledby="tw">
        <h2 id="tw">Your customer sees the work. You see the money.</h2>
        <div className="theirs"><h3>What they open</h3><p className="big">$2,790 a month</p><ul><li><b>Open office</b> Every visit: empty bins. Twice a week: vacuum.</li><li><b>Restrooms, 2 of these</b> Every visit: toilets, sinks, mirrors, paper holders, floor.</li><li><b>Lobby</b> Every visit: glass doors, floor.</li></ul><p>They accept by typing their name, or ask you a question. You get a clean PDF as well.</p></div>
        <div className="yours"><h3>What stays with you</h3><dl><div><dt>Hours a month</dt><dd>91, probably 70 to 118</dd></div><div><dt>Send</dt><dd>2 people, 2 hours 15</dd></div><div><dt>Yours, after costs</dt><dd>$502</dd></div><div><dt>Chance this price loses money</dt><dd>16 in 100</dd></div></dl><p>Change the price and see that chance move before you send it.</p></div>
      </section>

      <section className="over" aria-labelledby="ov"><div className="wrap">
        <div className="wet"><h2 id="ov">Know the week a job starts losing money</h2><p>You add the week&apos;s hours, or paste the time sheet. When a job runs a tenth over its bid, the board says so, with what it costs you and the price that would fit.</p></div>
        <figure><div className="weeks" aria-hidden="true"><span className="saidline"><b>The bid said 9.5 hours</b></span>{[9.4, 9.7, 9.5, 10.2, 10.8, 11.3, 11.9, 12.6, 12.8].map((h, i) => <i key={i} data-over={h > 10.45 || undefined} style={{ height: `${(h / 14) * 100}%` }} />)}</div><figcaption>Nine weeks of a made-up job. In the sixth week the board flags it.</figcaption></figure>
      </div></section>

      <section className="wrap plain-proof" aria-labelledby="pr">
        <h2 id="pr">How close does it get?</h2>
        <p>We tested it on {FIRMS.toLocaleString("en-US")} made-up cleaning firms, because no one publishes the real hours of real buildings. After three past jobs, going by your own square feet an hour was off by {Math.round(even.feet[1])}% on average. TruePace was off by {Math.round(even.ours[1])}%.</p>
        <p>One simple ratio over all your jobs gets close to that, at {Math.round(even.ratio[1])}%. So don&apos;t expect magic from us. Expect your own hours, used every time, with the honest range beside them. <Link href="/method" prefetch={false}>See every result</Link></p>
      </section>

      <section className="last"><div className="wrap"><h2>Your first three bids will tell you</h2><p>From $39 a month. The first 30 days are free, without a card.</p><p className="acts"><Link className="button" href="/sign-up" prefetch={false}>Start free</Link><Link href="/pricing" prefetch={false}>See the prices</Link></p></div></section>
    </>
  );
}
