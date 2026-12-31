import { date } from "@/product/clock";
import { usd } from "@/product/estimate";
import type { Shown } from "@/product/offer";
/** The proposal as the customer reads it. */
export function Paper({ s, number, page }: { s: Shown; number: number; page?: boolean }) {
  const H = page ? "h1" : "h2", H2 = page ? "h2" : "h3";
  return (
    <article className="paper" aria-label={`Proposal ${number}`}>
      <header><p><b>{s.firm.name}</b>{[s.firm.address, s.firm.phone, s.firm.email].filter(Boolean).map(t => <span key={t}>{t}</span>)}</p><p>Proposal {number}<span>{date(s.date)}</span></p></header>
      <H>Cleaning for {s.building}</H><p>{[s.customer, s.address].filter(Boolean).join(", ")}</p>
      <div className="offerline"><p><strong>{usd(s.price)}</strong> a month{s.tax && ", before sales tax"}</p><p>{s.when}. {s.sqft > 0 && `${s.sqft.toLocaleString("en-US")} square feet. `}This price holds until {date(s.until)}.</p></div>
      <H2>What we clean</H2>
      <ul className="scope">{s.rooms.map((r, i) => <li key={i}><h3 className="rn">{r.name}{r.count > 1 && `, ${r.count} of these`}</h3><p className="rs">{r.sqft > 0 && `${r.sqft.toLocaleString("en-US")} sq ft${r.count > 1 ? " each" : ""}`}{r.sqft > 0 ? r.floor : r.floor.replace(/^, /, "")}</p><dl>{r.tasks.map(t => <div key={t.often}><dt>{t.often}</dt><dd>{t.names.join(", ")}</dd></div>)}</dl></li>)}</ul>
      {s.note && <><H2>Also agreed</H2><p className="pre">{s.note}</p></>}{s.terms && <><H2>Terms</H2><p className="pre">{s.terms}</p></>}
    </article>
  );
}
