import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, test, vi } from "vitest";
import { db } from "@/server/db";
import { scoped } from "@/server/scoped";
import { dayOf, firstZone, today, zoneOf } from "@/server/zone";
import { seedSample } from "@/product/seed";
import type { ProposalRow } from "@/product/store";
import { pdfText } from "../pdf";
import { Browser, signUp } from "./helpers";
import { link, proposal } from "./shop";

let share: { row: ProposalRow; workspaceId: string };
vi.mock("@/server/page", () => ({ pageShare: async () => share }));
afterEach(() => { vi.useRealTimers(); });
const paper = async (r: Response) => (await pdfText(new Uint8Array(await r.arrayBuffer()))).join(" ").replace(/\s+/g, " ");
const rowOf = (id: string) => db().prepare("select * from proposal where id = ?").get(id) as ProposalRow;
async function seen(ws: string, id: string, token: string) {
  const { default: Page } = await import("@/app/s/[token]/page"); share = { row: rowOf(id), workspaceId: ws };
  return renderToStaticMarkup(h("div", null, await Page({ params: Promise.resolve({ token }), searchParams: Promise.resolve({}) }))).replace(/<[^>]+>/g, "");
}

// In the first two the day in UTC is one ahead. Hawaii at midnight is the other edge: one minute makes a new day there.
test.each([["America/New_York", "2027-01-15T01:00:00Z", "Jan 14, 2027"], ["America/Los_Angeles", "2027-01-15T01:00:00Z", "Jan 14, 2027"], ["Pacific/Honolulu", "2027-01-15T09:59:00Z", "Jan 14, 2027"], ["Pacific/Honolulu", "2027-01-15T10:00:00Z", "Jan 15, 2027"]])("%s at %s: a proposal is accepted on the firm's day, and a new zone leaves it", async (timezone, now, day) => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(now) });
  const p = await signUp(), { proposal: q } = await proposal(p); await p.ok("PATCH", "/api/shop", { timezone }); const t = await link(p, q.id), c = new Browser();
  await c.ok("POST", `/api/shared/${t}`, { answer: "yes", name: "Ann Reed" });
  for (const zone of [timezone, "America/Puerto_Rico", "Pacific/Honolulu"]) {
    await p.ok("PATCH", "/api/shop", { timezone: zone });
    expect(await paper(await p.get(`/api/proposals/${q.id}/file`))).toContain(`Accepted by Ann Reed on ${day}`);
    expect(await paper(await c.get(`/api/shared/${t}`))).toContain(`Accepted by Ann Reed on ${day}`);
    expect(await seen(p.ws, q.id, t)).toContain(`On ${day}.`);
  }
});
test("a yes that the firm marks itself goes by the firm's day too", async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2027-01-15T01:00:00Z") });
  const p = await signUp(), { proposal: q } = await proposal(p); await p.ok("PATCH", `/api/proposals/${q.id}`, { do: "won" });
  expect(await paper(await p.get(`/api/proposals/${q.id}/file`))).toContain("on Jan 14, 2027");
});
const headers = (zone: string) => new Headers({ "x-time-zone": zone });
test("the days of a link and of the trial, and the name of the export, go by the firm's zone", async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2027-01-15T01:00:00Z") });
  const p = await signUp(), { proposal: q } = await proposal(p); await link(p, q.id);
  db().prepare("update share set expires_at = '2099-01-15T09:00:00.000Z', opened_at = '2027-01-15T01:00:00.000Z'").run();
  for (const [timezone, until, now] of [["America/New_York", "2099-01-15", "2027-01-14"], ["America/Los_Angeles", "2099-01-15", "2027-01-14"], ["Pacific/Honolulu", "2099-01-14", "2027-01-14"]]) {
    await p.ok("PATCH", "/api/shop", { timezone });
    expect((await p.ok("POST", "/api/shares", { kind: "proposal", id: q.id, do: "make" })).link).toMatchObject({ until, opened: now });
    expect(dayOf({ id: p.ws }, "2099-01-15T09:00:00Z")).toBe(until);
    expect((await p.get("/api/workspace/export")).headers.get("content-disposition")).toContain(`export-${now}.zip`);
  }
});
test("a new workspace starts in the zone of the browser, when our list has its clock", async () => {
  const p = await signUp(), ws = { id: p.ws }, { shop } = await p.ok("GET", "/api/shop"); expect(shop.timezone).toBe("America/New_York");
  for (const [given, zone] of [["America/Los_Angeles", "America/Los_Angeles"], ["America/Detroit", "America/New_York"], ["America/Boise", "America/Denver"], ["America/Phoenix", "America/Phoenix"], ["Europe/London", "America/Phoenix"], ["no zone", "America/Phoenix"]]) { firstZone(ws, headers(given)); expect([given, zoneOf(ws).zone]).toEqual([given, zone]); }
  expect((await p.ok("GET", "/api/shop")).shop.timezone).toBe("America/Phoenix");
});
test("the sample is filled by the day of the visitor's zone", async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2027-01-15T07:00:00Z") });
  const p = await signUp(), ws = { id: p.ws, data: scoped(p.ws) }; firstZone(ws, headers("America/Los_Angeles")); await seedSample(ws);
  expect([zoneOf(ws).zone, today(ws)]).toEqual(["America/Los_Angeles", "2027-01-14"]);
  expect(db().prepare("select name from building where workspace_id = ? and substr(created_at, 1, 10) > ?").all(p.ws, "2027-01-14")).toEqual([]);
});
