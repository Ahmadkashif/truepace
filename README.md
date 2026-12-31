# TruePace

TruePace prices commercial cleaning from the hours your own crews take. It is a web app for US cleaning companies with 3 to 50 cleaners who clean offices, schools, shops and similar buildings.

1. Type what an hour costs you: wage, payroll costs, supplies, overhead and margin.
2. Add a few buildings you already clean, with the hours they really take. TruePace learns where your crew is faster or slower than a public table of cleaning times.
3. Walk the new building with your phone, room by room. Rooms are kept on the phone when there is no signal.
4. See the hours with a range, how many people to send, the price, and the chance that the job loses money.
5. Send the proposal as a link or a PDF. The customer accepts by name or asks a question. They never see your hours, wage or margin.
6. Add the real hours each week, by hand or from a pasted time sheet. A job that runs over is flagged with the amount, and every job sharpens the next bid.

The program suggests. You decide the price.

## Run it
With Docker: `docker compose up --build`, then open http://127.0.0.1:5239.

Without Docker, on Node 24:

```sh
npm ci
npm run build
npm start          # http://127.0.0.1:5239
```

Press "Open the sample firm" for a made-up company with running jobs and bids in every state. `npm run seed` makes a sample account and prints how to sign in. Settings are in `.env.example`, and none is needed on your own computer.

- **Usage data:** none is sent. The scripts switch off the web framework's own reporting.
- **Health check:** `GET /api/health`.
- **Database:** one SQLite file in `DATA_DIR`. Migrations run at start, or with `npm run migrate`.
- **Email:** without `SMTP_URL`, messages wait in the outbox. Read them with `npm run outbox`.
- **Payment:** without the Stripe settings no money can be taken, and free trials don't end.

### Backup and restore
`npm run backup` writes a copy of the database while the app runs. To restore, stop the app, put the copy's contents in an empty `DATA_DIR`, and start it again. Keep copies on another machine, and try a restore before you need one.

## Tests
```sh
npm test                                # engine and API
npx playwright install chromium         # once
npm run test:e2e                        # full journey, laptop and phone, with axe
```
`PW_CHANNEL=chrome npm run test:e2e` uses an installed Chrome instead.

## How well it works
**These figures come from made-up firms.** We found no open data with real cleaning hours for each building. The size of the differences comes from the [California Janitor Workload Study of 2025](https://www.dir.ca.gov/chswc/reports/2025/04-16-25-Janitor-Workload-Study-Report.pdf), which filmed 24 janitors in event centers, malls and airports. It had no offices. A real firm will give other numbers.

For each row we made 2,000 firms, gave the program their past jobs, and asked for the hours of a building it hadn't seen. The table shows the average distance from the "real" hours. The study can't say how much of the difference belongs to the crew and how much to the building, so we tested three cases. These firms were set aside and scored once.

| | Past jobs | Own square feet an hour | Starting times alone | One ratio for the firm | **TruePace** |
|---|---|---|---|---|---|
| Crews differ most | 1 | 50.1% | 32.8% | **18.6%** | 21.7% |
| | 3 | 40.5% | 28.9% | 15.2% | **14.6%** |
| | 10 | 35.1% | 29.2% | 13.0% | **12.3%** |
| Both the same | 1 | 56.1% | 27.6% | 28.0% | **23.6%** |
| | 3 | 44.5% | 25.5% | 23.0% | **20.9%** |
| | 10 | 38.6% | 25.7% | 19.4% | **18.9%** |
| Buildings differ most | 1 | 60.3% | **23.7%** | 33.1% | 24.6% |
| | 3 | 47.3% | **22.9%** | 27.2% | 23.9% |
| | 10 | 41.0% | 22.8% | 22.9% | **22.2%** |

What this says:
- **Square feet an hour from past jobs is the weakest way.** TruePace's error is between a third and a little over half of it.
- **One ratio for the whole firm is a good simple way.** From three jobs on, TruePace is only 0.4 to 3.3 points closer. With one past job, and crews that differ much more than buildings, the one ratio was better.
- **When buildings differ most, one to three jobs teach little.** The public starting times alone were slightly better.
- **Bids that are far too short.** TruePace was more than 20% short a little more often than the one ratio in most rows. The range is there for that reason.
- **The 80% range** held the real hours in 75% to 95% of cases.

`node bench/pace.ts held` runs the test. The raw output is in `docs/results/`.

## Where the starting times come from
A table by the US National Park Service from 1976 that the General Services Administration published: "Standard Job Times for Miscellaneous Maintenance Tasks". It is old, and it is only the place to start from. `rules/starting-times.json` has every figure, the link and the date we read it. Each one can be changed in the product. We don't use or include the paid ISSA times.

## What it doesn't do
No hospitals, labs, food plants, factories or high windows. It doesn't know the wage rules for government contracts, and it gives no wage figures: you type your own. Stairs have no time in the public table, so they count as a crowded floor until you time yours. The task lists and the 15 minutes for set-up are our own suggestion. It has no time clock, staff schedule or invoices. US only.

## How it is built
- `src/engine/`: plain TypeScript with no web code. `work` counts minutes, `pace` learns from jobs, `price` works out the price and the risk, `crew` finds how many people to send.
- `src/product/`: buildings, rooms, proposals, hours, lists, PDFs.
- `src/server/`: accounts, workspaces, billing and mail.
- `src/app/`, `src/client/`, `src/ui/`: website and app screens.

Data and licences are in `DATA_LICENSES.md`.

## Licence

Copyright (c) 2026 Ahmad Kashif. AGPL-3.0, see `LICENSE`: if you host a changed version for others, you must share your changes. Fonts, data and packages by others keep their own licences, listed in `DATA_LICENSES.md`.
