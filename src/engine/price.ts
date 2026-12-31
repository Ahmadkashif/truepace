/** From hours to money. All sums in whole cents, so the parts always add up to the price. */
import { WEEKS_A_MONTH, Wrong } from "./work.ts";
import { chanceOver, type Guess } from "./pace.ts";

export interface Costs { /** dollars an hour */ wage: number; /** taxes, insurance and paid leave, percent of the wage */ payroll: number; /** percent of labor */ supplies: number; /** percent of the price */ overhead: number; /** percent of the price */ margin: number }
export interface Money { hours: number; labor: number; supplies: number; other: number; overhead: number; profit: number; price: number }
export function checkCosts(c: Costs): void {
  if (!(c.wage > 0 && c.wage <= 500)) throw new Wrong("Type the wage you pay for an hour.");
  if (!(c.payroll >= 0 && c.payroll <= 200) || !(c.supplies >= 0 && c.supplies <= 200)) throw new Wrong("Check the payroll and supplies percentages.");
  if (!(c.overhead >= 0) || !(c.margin >= 0) || c.overhead + c.margin >= 90) throw new Wrong("Overhead and margin together must be under 90 percent of the price.");
}
export const hourCost = (c: Costs) => c.wage * (1 + c.payroll / 100) * (1 + c.supplies / 100);
const cents = (x: number) => Math.round(x * 100);
function parts(hours: number, c: Costs, otherMonthly: number) { const labor = cents(hours * c.wage * (1 + c.payroll / 100)), supplies = Math.round((labor * c.supplies) / 100), other = cents(otherMonthly); return { labor, supplies, other, direct: labor + supplies + other }; }
/** The price for a month that leaves your margin. `other` is anything else this job costs a month, in dollars. */
export function priceFor(hours: number, c: Costs, other = 0): Money { checkCosts(c); const p = parts(hours, c, other); return at(Math.round(p.direct / (1 - (c.overhead + c.margin) / 100)), hours, c, other); }
/** What is left at a price you choose, in cents. */
export function at(price: number, hours: number, c: Costs, other = 0): Money { const p = parts(hours, c, other), overhead = Math.round((price * c.overhead) / 100); return { hours, labor: p.labor, supplies: p.supplies, other: p.other, overhead, profit: price - p.direct - overhead, price }; }
export const share = (m: Money) => (m.price > 0 ? (100 * m.profit) / m.price : 0);
/** Hours a month at which nothing is left. */
export const evenAt = (price: number, c: Costs, other = 0) => Math.max(0, ((price / 100) * (1 - c.overhead / 100) - other) / hourCost(c));
/** Chance that the job loses money at this price. `g` is minutes a week. */
export const chanceOfLoss = (g: Guess, price: number, c: Costs, other = 0) => chanceOver(g, (evenAt(price, c, other) * 60) / WEEKS_A_MONTH);
export const monthly = (minutesAWeek: number) => (minutesAWeek * WEEKS_A_MONTH) / 60;
