import type { Metadata } from "next";
import { CostForm } from "@/client/work";
import { hourCost, monthly, priceFor } from "@/engine/price";
import { ZONES } from "@/product/clock";
import { upToDollar, usd } from "@/product/estimate";
import { costsOf, shopOf } from "@/product/store";
import { pageWorkspace } from "@/server/page";
export const metadata: Metadata = { title: "Costs" };
export default async function Page() {
  const ws = await pageWorkspace(), s = shopOf(ws.data), c = costsOf(s), hour = c && priceFor(1, c), one = c && usd(upToDollar(priceFor(monthly(600), c).price));
  return <div className="narrow"><h1>Costs</h1>{hour ? <p className="lead">An hour of cleaning costs you {usd(Math.round(100 * hourCost(c!)), false)} and you charge {usd(hour.price, false)} for it. A building that takes 10 hours a week comes to {one} a month.</p> : <p className="lead">Your own figures, so the price is yours. Nobody outside your workspace sees them.</p>}
    {ws.role === "owner" ? <CostForm shop={s} zones={ZONES.map(z => [z[0], z[1]])} first={!s.wage} /> : <><p>Only an owner can change these.</p>{c && <dl className="facts"><div><dt>Wage</dt><dd>${c.wage} an hour</dd></div><div><dt>On top of the wage</dt><dd>{c.payroll}%</dd></div><div><dt>Supplies</dt><dd>{c.supplies}% of labor</dd></div><div><dt>Overhead</dt><dd>{c.overhead}% of the price</dd></div><div><dt>Margin</dt><dd>{c.margin}% of the price</dd></div></dl>}</>}</div>;
}
