# Market for TruePace

Seen on 2026-12-31. "Our estimate" means nobody measured it. "Second-hand" means we read it in a list or a search result and not on the seller's own page. Check those before you quote them.

## Who buys
The owner or estimator of a US cleaning company with 3 to 50 cleaners. They clean buildings at night and price new ones themselves, often the same evening.

US janitorial establishments with staff, NAICS 561720, from [County Business Patterns 2023, US Census Bureau](https://www.census.gov/programs-surveys/cbp.html):

| Staff | Establishments |
|---|---|
| Under 5 | 41,548 |
| 5 to 9 | 10,522 |
| 10 to 19 | 7,308 |
| 20 to 49 | 5,125 |
| 50 and over | 3,296 |
| **All** | **67,799** |

The group with 5 to 49 staff is 22,955 establishments. The trade code also has home cleaning, so not all of them bid on buildings. If half do, that is about 11,500 (our estimate). At 3% of them and $50 a month on average, that is about 345 firms and $207,000 a year.

## What they do now
A guess from the floor area, a spreadsheet, a free calculator, or a bidding tool with standard times. Prices differ widely for the same work: for one city hall in 2025, eight bids for three years went from $166,140 to $238,680 (second-hand, [sledai.com](https://sledai.com)).

## Rivals

| Product | Price a month | What it does | Source |
|---|---|---|---|
| CleanGuru (its bidding tool is called CleanBid) | $75, $125 or $155. Another list says $79, $129 and $159 | Bid from a walk-through, proposals, and invoices in higher plans | [Capterra](https://www.capterra.com/p/175089/CleanBid/pricing/), second-hand |
| JanisterPro | from $49 | Bids, and compares expected with real hours | GetApp, second-hand |
| ClearlyRun | $24.99 | Running a cleaning company | Aspire's blog, second-hand |
| Janitorial Manager | about $99, or a quote | Large suite with estimating, inspections and work orders | second-hand |
| Swept, Connecteam and others | free | Calculators for one building at a time | their websites |

This is a crowded field, and CleanGuru does the whole walk-to-proposal job.

**Where we are better, for one group.** Firms that already have jobs running:
1. The next bid is worked out from the hours of their own jobs, for each kind of work. The tools we looked at start from standard times. JanisterPro shows real against expected hours, but we found nothing that says it changes the next bid.
2. A range and the chance of a loss, not one figure.
3. The starting times are public and all visible.
4. A lower price than the tools with bidding whose price we found, except ClearlyRun, which is a different kind of product.

**Where they are better.** Schedules, time clocks, invoices, inspections, supplies, support by phone and years of use. A firm that wants one system for everything should buy one of those. An owner with a spreadsheet and one ratio for the whole firm gets most of our accuracy too, see the README.

## Price
![Our estimate of revenue at five prices](demand.svg)

| Price a month | Of 100 firms that finish a first bid, how many stay | Revenue a month | Why |
|---|---|---|---|
| $19 | 38 | $722 | Cheaper than every paid tool we found, and support costs the same |
| **$39** | 31 | $1,209 | About half of CleanGuru. An owner puts it on a card without asking anyone |
| $59 | 19 | $1,121 | Close to the smaller rivals, who also do invoices |
| $79 | 13 | $1,027 | The price range of CleanGuru, which does more |
| $119 | 6 | $714 | Needs scheduling and invoices too |

All of these shares are our estimate. Nothing here was measured with buyers.

**Chosen:** Solo at $39 for one person with 15 bids in 30 days, Crew at $79 for up to ten people with 100 bids. 30 days free, because a firm bids a few buildings a month and should see more than one.

## Cost to serve one firm (our estimate)
| | a month |
|---|---|
| Computing and storage | $0.10 |
| Email | $0.05 |
| Card fees on $39, at about 3% plus $0.30 (check Stripe's current price) | $1.47 |
| Support, 15 minutes at $40 an hour | $10.00 |
| **Together** | **about $12** |

One small server can carry several hundred firms. A price takes a fraction of a second to work out.

## The first 100 customers
**Where they gather:** groups of cleaning business owners on Facebook and Reddit, local chapters of building owners' and managers' associations, janitorial supply shops (every small firm visits one), state small business centers, and trade shows of the cleaning industry. Read each group's rule on self-promotion first.

**First 10:** firms near you with three or more running buildings. Sit down for half an hour, enter two jobs with their real hours, and price a third that they already clean. Compare our hours with what it really takes. That is also the first real test of the method.

**Message to a firm, for the owner to send:**

> Hi, I made a small program that prices cleaning jobs from the hours your own crew takes, not from an average.
>
> Could you give me the rooms and weekly hours of three buildings you clean? Names can be left out. I'll use two of them to work out the hours for the third, and show you how close it gets. If your own way is closer, I'll tell you that.

**Post for a group, for the owner to send:**

> How do you check a bid against the hours your crew really needs? I made a tool that learns from jobs you already clean and shows how sure the hours are. There is a sample company you can open without an account. I'd like to hear where the hours look wrong to you.

**Then:** 10 firms from visits, 40 from owner groups, 50 through supply shops and referrals. These numbers are a plan, not a forecast.

## What the owner must supply
- A domain, hosting with a disk and backups, and an email sender.
- A Stripe account, its keys and two prices.
- A lawyer's look at the privacy page, the terms and the wording of the proposal. They are drafts.
- A trademark search for "TruePace". Never use the name CleanBid: it is CleanGuru's.
- Real hours for ten or more buildings from a few firms. All accuracy figures so far come from made-up firms.
