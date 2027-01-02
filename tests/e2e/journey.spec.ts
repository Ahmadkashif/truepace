import { readFileSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";
import { pdfText } from "../pdf";
import { checkPage, lastMail, linkIn, newEmail, openMenu, password, signIn, signUp } from "./helpers";

// Each run has its own address, so the sign-up limit does not stop the tests.
test.beforeEach(async ({ context }, info) => {
  await context.setExtraHTTPHeaders({ "x-forwarded-for": `10.1.${info.workerIndex}.${info.parallelIndex + info.testId.charCodeAt(0) + info.testId.charCodeAt(5)}` });
});

const APP = ["/app", "/app/new", "/app/new?as=job", "/app/pace", "/app/costs", "/app/times", "/app/history", "/app/settings", "/app/account"];
const sample = async (page: Page) => { await page.goto("/"); await page.getByRole("button", { name: "Open the sample firm" }).click(); await page.waitForURL("**/app"); };
const saved = async (page: Page, name: string) => { const d = page.waitForEvent("download"); await page.getByRole("link", { name, exact: true }).click(); return readFileSync(await (await d).path()); };
const tab = (page: Page, name: string) => page.locator(".place nav").getByRole("link", { name, exact: true }).click();
const sum = (page: Page) => page.locator(".tally");

test("a firm's first bid: costs, a job that teaches, the walk, the price, the customer's yes, and the hours after", async ({ page, browser }) => {
  test.setTimeout(240_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error" && !/ERR_INTERNET_DISCONNECTED/.test(m.text())) errors.push(m.text()); });
  const email = await signUp(page, "Owner", "Bright Side Cleaning");

  // the guide leads through three steps
  await expect(page.getByRole("heading", { name: "Three steps to your first price" })).toBeVisible();
  await page.getByRole("link", { name: "Type what an hour costs you" }).click();
  await page.getByLabel("Wage you pay").fill("18"); await page.getByLabel("On top of the wage").fill("14"); await page.getByLabel("Margin, percent of the price").fill("20");
  await page.getByRole("button", { name: "Save", exact: true }).click(); await page.waitForURL("**/app");

  // a job that they clean already, with a pasted room list
  await page.getByRole("link", { name: "Add a building you already clean" }).click();
  await page.getByLabel("Building name").fill("Mill House"); await page.getByLabel(/Hours your crew really spends/).fill("16"); await page.getByLabel(/What you charge/).fill("1500");
  await page.getByRole("button", { name: "Add the job" }).click(); await page.waitForURL("**/app/b/*");
  await page.getByText("Paste a room list instead").click();
  await page.locator(".paste textarea").fill("Room\tSq ft\tFloor\tToilets\tSinks\tTrash cans\nOpen office\t3,200\tCarpet\t\t\t14\nWomen's restroom\t180\tTile\t3\t2\t1\nMystery\t100\t\t\t\t");
  await page.getByRole("button", { name: "Look at the list" }).click(); await expect(page.getByText(/what kind of room is "Mystery"/)).toBeVisible();
  await expect(page.locator(".seen")).toContainText("Still to count: urinals, mirrors and holders"); await page.getByRole("button", { name: "Add 2 rooms" }).click(); await expect(page.locator(".rooms > li")).toHaveCount(2);

  // the list left counts out: no price and no teaching until they are answered
  const count = page.locator(".tocount"); await expect(count.getByRole("heading", { name: "2 rooms need their counts before there is a price" })).toBeVisible(); await expect(sum(page)).not.toContainText("a month"); await checkPage(page);
  const job = page.url(); await tab(page, "Price"); await expect(page.getByRole("heading", { name: "Count what is in 2 rooms first" })).toBeVisible(); await expect(page.locator("main")).not.toContainText("$"); await checkPage(page); await page.getByRole("link", { name: "Count them" }).click();
  await count.getByLabel("Desks").fill("20"); await count.getByRole("button", { name: "Save the counts of Open office" }).click(); await expect(count.getByRole("heading", { name: /One room needs/ })).toBeVisible();
  await count.getByLabel("Mirrors").fill("2"); await count.getByRole("button", { name: "There is none of the rest in Women's restroom" }).click(); await expect(count).toHaveCount(0); await expect(sum(page)).toContainText("a month"); await expect(sum(page)).toContainText("Saved"); await page.goto(job); await expect(count).toHaveCount(0);
  await page.locator(".room").filter({ hasText: "Open office" }).click(); await expect(page.locator(".work")).toContainText("Dust desks"); await page.getByRole("button", { name: "Cancel" }).click();

  // the walk
  await page.goto("/app/new"); await page.getByLabel("Building name").fill("Kestrel Court"); await page.getByLabel("Customer").fill("Kestrel Partners"); await page.getByRole("button", { name: "Start the walk" }).click(); await page.waitForURL("**/app/b/*");
  await page.getByRole("button", { name: "Open office", exact: true }).click();
  await page.getByRole("button", { name: "Add this room" }).click(); await expect(page.getByRole("alert").filter({ hasText: "How big is the room?" })).toBeVisible();
  await page.getByLabel("Length, feet").fill("80"); await page.getByLabel("Width, feet").fill("50"); await expect(page.getByLabel("Square feet")).toHaveValue("4,000");
  await page.getByLabel("Desks", { exact: true }).fill("30"); await page.getByRole("button", { name: "One more: Desks" }).click(); await page.getByLabel("Bins", { exact: true }).fill("12"); await expect(page.locator(".work")).toContainText("Dust desks");
  await checkPage(page); await page.getByRole("button", { name: "Add this room" }).click(); await expect(sum(page)).toContainText("4,000 sq ft"); await expect(sum(page)).toContainText("a month"); await expect(sum(page)).toContainText("Saved");
  const before = await sum(page).locator("b").last().innerText();

  // a room in the basement, without a signal: kept, shown, and sent when it is back
  await page.context().setOffline(true);
  await page.getByRole("button", { name: "Add a room" }).click(); await page.getByRole("button", { name: "Restroom", exact: true }).click(); await page.getByLabel("Length, feet").fill("12"); await page.getByLabel("Width, feet").fill("15"); await expect(page.getByLabel("Toilets", { exact: true })).toHaveValue("0"); await page.getByLabel("Toilets", { exact: true }).fill("4"); await page.getByRole("button", { name: "Add this room" }).click(); await expect(page.getByText("Still to count: urinals, sinks, mirrors, holders and bins.")).toBeVisible(); for (const what of ["Sinks", "Mirrors", "Holders", "Bins"]) await page.getByLabel(what, { exact: true }).fill("1"); await page.getByRole("textbox", { name: "Rooms just like this" }).fill("2");
  await page.getByRole("combobox", { name: "Add a task" }).selectOption("own"); await page.getByRole("textbox", { name: "Your own task", exact: true }).fill("Refill the soap"); await page.getByLabel(/Minutes in one room/).fill("3");
  await page.getByRole("button", { name: "Add this room" }).click(); await expect(page.getByText("Still to count: urinals.")).toBeVisible(); await page.getByRole("button", { name: "Add this room" }).click(); await expect(sum(page)).toContainText("No signal"); await expect(page.getByText("Restroom × 2")).toBeVisible();
  await page.context().setOffline(false); await page.evaluate(() => dispatchEvent(new Event("online"))); await expect(sum(page)).toContainText("Saved"); expect(await sum(page).locator("b").last().innerText()).not.toBe(before);
  await page.reload(); await expect(page.locator(".rooms > li")).toHaveCount(2);

  // remove, put back, one like it
  await page.locator(".room").filter({ hasText: "Restroom" }).click(); await expect(page.getByRole("textbox", { name: "Your own task", exact: true })).toHaveValue("Refill the soap"); await page.getByRole("button", { name: "Remove this room" }).click(); await expect(page.locator(".rooms > li")).toHaveCount(1); await page.getByRole("button", { name: "Put it back" }).click(); await expect(page.locator(".rooms > li")).toHaveCount(2); await expect(sum(page)).toContainText("Saved");

  // the price
  await tab(page, "Price"); await expect(page.getByText(/Learned from 1 of your jobs/)).toBeVisible(); await expect(page.getByRole("heading", { name: /a month, probably/ })).toBeVisible(); await checkPage(page);
  const worked = await page.locator(".figure h2").innerText();
  await page.getByLabel(/Your price for a month/).fill("900"); await page.getByRole("button", { name: "Work out the price again" }).click(); await expect(page.locator(".figure h2")).toContainText("$900"); await expect(page.locator(".figure")).toContainText("Loss");
  await page.getByLabel(/Your price for a month/).fill(""); await page.getByRole("button", { name: "Work out the price again" }).click(); await expect(page.locator(".figure h2")).toHaveText(worked.replace(/\s+/g, " "));

  // the proposal: a question, a new version, a yes
  await page.getByRole("link", { name: "On to the proposal" }).click(); await page.getByLabel("Anything else you agreed").fill("We don't move papers on desks."); await page.getByRole("button", { name: "Make the proposal" }).click();
  await expect(page.locator(".paper")).toContainText("Refill the soap".toLowerCase().slice(1)); await page.getByRole("button", { name: "Make a link" }).click();
  const url = await page.locator("code").innerText(), other = await browser.newContext(), cust = await other.newPage(), res = await cust.goto(url);
  expect(res!.headers()["x-robots-tag"]).toContain("noindex"); expect(await res!.text()).not.toMatch(/margin|wage|"inside"/i); await expect(cust.getByRole("heading", { name: "Cleaning for Kestrel Court" })).toBeVisible(); await checkPage(cust);
  await cust.getByLabel("I have a question or a change").check(); await cust.getByLabel("Your name").fill("Robin Alder"); await cust.getByLabel("What would you like to ask").fill("Can you come at 7?"); await checkPage(cust); await cust.getByRole("button", { name: "Send the question" }).click(); await expect(cust.getByText(/Your question was sent/)).toBeVisible();
  await page.goto("/app"); await expect(page.getByText("Robin Alder asks: Can you come at 7?")).toBeVisible(); await page.getByRole("link", { name: "Kestrel Court" }).first().click(); await page.waitForURL("**/proposal");
  await page.getByRole("button", { name: "Make a new version" }).click(); await expect(page.getByRole("heading", { name: "Proposal 1002: with the customer" })).toBeVisible(); await cust.reload(); await expect(cust.getByText("There is a newer version.")).toBeVisible();
  await page.getByRole("button", { name: "Make a link" }).click(); await cust.goto(await page.locator("code").innerText()); await cust.getByLabel("Your name").fill("Robin Alder"); await cust.getByRole("button", { name: /^Accept at \$/ }).click(); await expect(cust.getByRole("heading", { name: "Accepted by Robin Alder" })).toBeVisible(); await other.close();
  await page.reload(); await expect(page.getByRole("heading", { name: "Proposal 1002: accepted" })).toBeVisible(); expect((await pdfText(new Uint8Array(await saved(page, "Download the PDF")))).join(" ")).toContain("Accepted by Robin Alder");

  // the hours after: twice far over the bid, so it is flagged with a price that fits
  await tab(page, "Hours");
  for (const [w, h] of [["2026-11-03", "40"], ["2026-11-10", "42"]]) { await page.getByLabel("Any day in the week").fill(w); await page.getByLabel("Hours, all people together").fill(h); await page.getByRole("button", { name: "Save the week" }).click(); await page.waitForLoadState("networkidle"); await expect(page.locator(".weeks i")).toHaveCount(w === "2026-11-03" ? 1 : 2); }
  await expect(page.locator(".verdict")).toContainText("41 hours a week, and the bid said"); await expect(page.locator(".verdict")).toContainText("you lose"); await checkPage(page);
  await page.goto("/app"); await expect(page.locator(".look")).toContainText("the job now loses money");

  // a task timed by hand
  await page.goto("/app/pace"); await page.getByLabel("Or type the minutes it took").fill("12"); await page.getByLabel("Toilets", { exact: true }).fill("4"); await page.getByRole("button", { name: "Save the timing" }).click(); await expect(page.getByRole("rowheader", { name: "Clean toilets, 4 toilets" })).toBeVisible();
  await page.getByRole("button", { name: /Start.* the clock/ }).click(); await expect(page.locator(".dial b")).toHaveText("0:02"); await page.getByRole("button", { name: /Stop the clock/ }).click();
  await page.goto("/app/times"); await page.getByLabel("Clean toilets", { exact: true }).fill("200"); await page.getByRole("button", { name: "Save your times" }).click(); await expect(page.getByText("Saved.")).toBeVisible(); await page.reload(); await expect(page.getByLabel("Clean toilets", { exact: true })).toHaveValue("200");
  await page.goto("/app/history"); await expect(page.getByText(/Robin Alder/).first()).toBeVisible();

  // a colleague joins from the link in the message
  const guest = newEmail("guest");
  await page.goto("/app/settings");
  await page.getByLabel("Email of the person to invite").fill(guest); await page.getByRole("button", { name: "Invite", exact: true }).click(); await expect(page.getByText(guest)).toBeVisible();
  const theirs = await (await browser.newContext()).newPage(); await theirs.goto(linkIn(lastMail(guest)));
  await expect(theirs.getByRole("heading", { name: "Join Bright Side Cleaning" })).toBeVisible(); await checkPage(theirs);
  await theirs.getByLabel("Your name").fill("Guest"); await theirs.getByLabel("Password").fill(password); await theirs.getByRole("button", { name: "Create account and join" }).click();
  await theirs.waitForURL("**/app"); await expect(theirs.getByRole("link", { name: "Kestrel Court" }).first()).toBeVisible();
  await theirs.getByRole("link", { name: "Kestrel Court" }).first().click(); await theirs.getByRole("link", { name: "Details" }).click(); await expect(theirs.getByText("A proposal for this building was accepted. Only an owner can delete it. Ask Owner.")).toBeVisible(); await expect(theirs.getByRole("button", { name: "Delete this building" })).toHaveCount(0); await checkPage(theirs);
  await theirs.goto("/app/costs"); await expect(theirs.getByText("Only an owner can change these.")).toBeVisible(); await theirs.goto("/app/settings"); await expect(theirs.getByRole("button", { name: "Delete workspace" })).toHaveCount(0); await theirs.context().close();

  // forget the password, come back, and the work is still there
  await openMenu(page); const more = page.locator("header summary"); if (await more.count()) await more.first().click();
  await page.getByRole("button", { name: "Sign out" }).click(); await page.waitForURL("**/");
  await page.goto("/forgot"); await page.getByLabel("Email").fill(email); await page.getByRole("button", { name: "Send me a link" }).click(); await expect(page.getByText("a link is on its way")).toBeVisible();
  await page.goto(linkIn(lastMail(email))); await page.getByLabel("New password").fill("a brand new password"); await page.getByRole("button", { name: "Save new password" }).click(); await page.waitForURL("**/sign-in?reset=1");
  await signIn(page, email, "a brand new password"); await expect(page.getByRole("link", { name: "Kestrel Court" }).first()).toBeVisible();
  await page.goto("/app/settings"); const zip = page.waitForEvent("download"); await page.getByRole("link", { name: "Download everything" }).click(); expect((await zip).suggestedFilename()).toMatch(/\.zip$/);
  await page.getByRole("button", { name: "Delete workspace" }).click(); await page.getByRole("button", { name: "Yes, delete workspace" }).click(); await page.waitForURL("**/welcome");
  expect(errors).toEqual([]);
});

test("the two buildings on the home page move with the real sums, by keyboard and by tapping rooms", async ({ page }) => {
  await page.goto("/"); const price = page.locator(".bid .sign strong"), first = await price.innerText(), s = page.getByRole("slider");
  await s.focus(); await page.keyboard.press("End"); const slow = await price.innerText(); await page.keyboard.press("Home"); const quick = await price.innerText(), n = (t: string) => Number(t.replace(/\D/g, "")); expect(n(slow)).toBeGreaterThan(n(first)); expect(n(quick)).toBeLessThan(n(first)); await expect(page.locator(".bid .sign")).toContainText("too high for this crew");
  await page.getByRole("button", { name: /Restrooms/ }).click(); expect(n(await price.innerText())).toBeLessThan(n(quick)); await checkPage(page);
  for (const b of await page.locator(".bid .cell[data-on]").all().then(l => l.reverse())) await b.click(); await expect(price).toHaveText("Light a room");
  await page.getByRole("button", { name: "One more: Toilets" }).click(); await expect(page.locator(".oneroom svg")).toHaveAttribute("aria-label", /4 toilets/);
  await page.goto("/pricing"); await page.getByLabel(/Your wage/).fill("20"); await page.getByRole("slider").fill("2"); await expect(page.locator(".short strong")).toHaveText(`$${Math.round((104 * 20 * 1.12 * 1.06)).toLocaleString("en-US")}`);
});

test("on a phone the links are behind one Menu button", async ({ page }, info) => {
  await page.goto("/");
  const button = page.getByRole("button", { name: "Menu", exact: true }), link = page.locator("header").getByRole("link", { name: "Help" });
  if (info.project.name !== "phone") { await expect(button).toBeHidden(); await expect(link).toBeVisible(); return; }
  await expect(link).toBeHidden();
  expect((await page.locator("header").boundingBox())!.height).toBeLessThan(80);
  await button.click(); await checkPage(page);
  await page.keyboard.press("Escape"); await expect(link).toBeHidden(); await expect(button).toBeFocused();
  await button.click(); await link.click();
  await page.waitForURL("**/help");
  await page.goto("/contact");
  await page.getByLabel("Your name").fill("Sam");
  await page.getByLabel("Email").fill("sam@example.com");
  await page.getByLabel("Message").fill("Hello there");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByText("Your message is saved")).toBeVisible();
});

test("wrong password says so", async ({ page }) => {
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill("nobody@example.com");
  await page.getByLabel("Password").fill("not the password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Invalid email or password" })).toBeVisible();
});

test("every page is accessible and fits the screen", async ({ page }) => {
  test.setTimeout(180_000);
  for (const path of ["/", "/how-it-works", "/pricing", "/method", "/help", "/contact", "/privacy", "/terms", "/sign-up", "/sign-in", "/forgot", "/reset", "/no-such-page"]) { await page.goto(path); await page.evaluate(() => document.querySelectorAll("main details").forEach(d => { (d as HTMLDetailsElement).open = true; })); await checkPage(page); }
  await signUp(page);
  for (const path of APP) { await page.goto(path); await checkPage(page); }
});

test("every page of the sample is full, accessible and fits the screen", async ({ page }) => {
  test.setTimeout(240_000);
  await sample(page);
  const open = () => page.evaluate(() => document.querySelectorAll("main details").forEach(d => { (d as HTMLDetailsElement).open = true; }));
  for (const path of APP.slice(0, -1)) { await page.goto(path); await open(); await checkPage(page); await expect(page.locator("main .empty")).toHaveCount(0); }
  for (const name of ["Kessler Building, third floor", "Tideline Architects", "Pier 9 Showroom"]) { await page.goto("/app"); await page.locator(".bids a, .jobs a").filter({ hasText: name }).first().click(); await page.waitForURL("**/app/b/**"); const at = /\/app\/b\/[^/]+/.exec(page.url())![0]; for (const p of ["", "/price", "/proposal", "/details", ...(name[0] === "T" ? ["/hours"] : [])]) { await page.goto(at + p); await open(); await checkPage(page); await expect(page.locator("main .empty")).toHaveCount(0); } }
  await page.goto("/app"); await page.locator(".bids a").first().click(); await page.waitForURL("**/app/b/**"); await page.locator(".room").first().click(); await expect(page.locator(".editor")).toBeVisible(); await checkPage(page);
});
