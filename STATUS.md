# Status

Version 0.1, 2026-12-31, changed on January 2, 2027. Each acceptance criterion in `docs/PRODUCT.md`, with its proof.

| # | What must be true | Proof |
|---|---|---|
| 1 | The sums are right | `tests/unit/engine.test.ts`: a small office by hand, every floor task at every crowding level, every counted thing, every frequency; `tests/api/bids.test.ts`, "a bid by hand" |
| 2 | Your pace beats the simple ways | `docs/results/pace-held.txt`. **Met against square feet an hour in every row. Met only in part against the other two:** one ratio for the whole firm was closer with one past job when crews differ most, and the starting times alone were a little closer with one or three jobs when buildings differ most. All on made-up firms |
| 3 | The range is honest | The same file: the 80% range held the real hours in 75% to 95% of cases. It is too wide when crews differ most and a little too narrow when buildings differ most |
| 4 | Few jobs don't fool it | `tests/unit/engine.test.ts`, "with no jobs the pace is the starting times" and "one bad time sheet doesn't turn the pace" |
| 5 | The price adds up | `tests/unit/engine.test.ts`, "the price adds up to the cent" |
| 6 | The crew fits | `tests/unit/engine.test.ts`, "the crew fits the window" |
| 7 | On your own data | `tests/unit/lists.test.ts` for pasted rooms and time sheets; the browser journey walks a room with no signal, pastes a room list and times a task |
| 8 | A proposal a customer can read | `tests/api/bids.test.ts` reads the words in the PDF and checks that hours, wage and margin are not in the page; the browser journey asks a question and accepts |
| 9 | After the win | `tests/api/bids.test.ts`, "hours over the bid are flagged with the money"; the browser journey |
| 10 | Works for a stranger | `tests/e2e/journey.spec.ts` at 360 px and 1280 px, with axe on every page and with every form open |
| 11 | Private | `tests/api/isolation.test.ts`, every address with an id; `tests/api/share.test.ts` for the customer's link |
| 12 | An accepted proposal is safe | `tests/api/finished.test.ts`: once a proposal is accepted, only an owner can delete its building; the browser journey as a member |

## Changed on January 2, 2027
- **Rooms without counts.** A pasted room list with no counts gave a price that was far too low and no warning. Now every count that the list leaves out is asked about, and there is no price, chance or proposal until each one is answered. 0 is an answer. The box for pasting says what a price needs. A room added by hand starts with nothing counted. Jobs with open questions don't teach the pace. `tests/unit/counts.test.ts`, `tests/unit/lists.test.ts`, `tests/api/bids.test.ts` and the browser journey.
- **Weeks with missing days.** Only the first and last week of a time sheet were checked. Now any week with fewer worked days than the building has is left out and named. `tests/unit/lists.test.ts`.
- No figure of the sample or of a building with counts changed.

## Test results
The engine, API and browser tests ran again on January 2, 2027. The other lines are from 2026-12-31, from a clean copy with a fresh install.

| Test | Result |
|---|---|
| Engine and API, `npm test` | 104 passed in 16 files |
| Browser, `npm run test:e2e` | 12 passed: 6 on a laptop, 6 on a 360 px phone |
| Accessibility, axe WCAG 2.1 AA | nothing found, on every page and with every form open |
| `npm audit` | 0 known problems |
| Lighthouse, phone, home page | performance 83, 88, 96 and 98 in four runs on a busy computer, accessibility 100 |
| Lighthouse, phone, five other pages | performance 93 to 96 |
| Home page weight | 224 KB |

`tests/api/bids.test.ts` goes through what a person can pick: every kind of room, floor, task, crowding level, frequency, number of days and time zone.

## Limits

- No cleaning company has used it yet.
- Every accuracy figure comes from made-up firms. We found no open data with real hours for each building.
- The starting times are from 1976. They have no time for stairs, which count as a crowded floor until you time yours.
- The filmed study behind the size of the differences had no offices.
- US only. No government wage rules, and no wage figures.
- Rooms wait on the phone when there is no signal, but the page has to be open already. Opening it needs a connection.
- Stripe and outgoing mail were tested with stand-ins, not with live accounts.
- The Docker file has not been built for this product.

## Before launch, for the owner

- [ ] Lawyer's review of `/privacy`, `/terms` and the standard terms on the proposal. All are drafts.
- [ ] Trademark search for "TruePace". It is a working name.
- [ ] `AUTH_SECRET`, `APP_URL`, `CONTACT_EMAIL`, `SMTP_URL`, `MAIL_FROM`, and the Stripe keys and two prices. Without the Stripe keys no money can be taken, and free trials don't end.
- [ ] Real weekly hours for ten or more buildings, to test the method on.
- [ ] A server with daily backups.
