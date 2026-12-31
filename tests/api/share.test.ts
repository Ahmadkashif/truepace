import { proposal } from "./shop";
import { expect, test } from "vitest";
import { db } from "@/server/db";
import { openShare } from "@/server/share";
import { Browser, type Person, signUp } from "./helpers";

const tokenIn = (url: string) => url.split("/s/")[1];
async function shared() {
  const p = await signUp();
  const { proposal: row } = await proposal(p, "Mill House");
  const ask = (what: string, extra = {}) => p.ok("POST", "/api/shares", { kind: "proposal", id: row.id, do: what, ...extra });
  const token = tokenIn((await ask("make")).link.url);
  return { p, row, ask, token };
}
const answer = (token: string, reply = "OK", b = new Browser()) => b.post(`/api/shared/${token}`, { answer: "question", name: "Robin", note: reply });
const title = (token: string) => (JSON.parse(openShare<{ shown: string }>(token, "proposal", "10.9.9.9").row.shown) as { building: string }).building;

test("a visitor without an account sees and answers one record", async () => {
  const { p, token } = await shared();
  await proposal(p, "Private");
  expect(token).toMatch(/^[\w-]{22}$/);
  expect(title(token)).toBe("Mill House");
  expect((await answer(token, "Can't make it")).status).toBe(200);
  const { proposals } = await p.ok("GET", "/api/proposals");
  expect(proposals.map((n: { shown: string; answer_note: string | null }) => [JSON.parse(n.shown).building, n.answer_note]).sort()).toEqual([["Mill House", "Can't make it"], ["Private", null]]);
  expect(db().prepare("select user_name, after from audit where workspace_id = ? and action = 'proposal.question'").get(p.ws)).toEqual({ user_name: "Robin (by link)", after: "Can't make it" });
});

test("a member can see the same link again, though the database can't show it", async () => {
  const { ask, token } = await shared();
  expect(tokenIn((await ask("make")).link.url)).toBe(token);
  for (const t of ["share", "audit", "outbox"]) expect(JSON.stringify(db().prepare(`select * from ${t}`).all())).not.toContain(token);
});

test("switching off, renewing and ending all kill the old address", async () => {
  const { ask, token } = await shared();
  const second = tokenIn((await ask("renew")).link.url);
  expect(second).not.toBe(token);
  expect([(await answer(token)).status, (await answer(second)).status]).toEqual([404, 200]);
  expect((await ask("stop")).link).toBeNull();
  expect((await answer(second)).status).toBe(404);
  const third = tokenIn((await ask("make")).link.url);
  expect([token, second]).not.toContain(third);
  db().prepare("update share set expires_at = '2020-01-01'").run();
  expect((await answer(third)).status).toBe(404);
  expect(() => title(third)).toThrow("does not work any more");
});

test("extending keeps the address", async () => {
  const { ask, token } = await shared();
  const { link } = await ask("extend", { days: 400 });
  expect(tokenIn(link.url)).toBe(token);
  expect(new Date(link.expiresAt).getTime()).toBeGreaterThan(Date.now() + 399 * 86400_000);
});

test("a link stops when its record or workspace is deleted", async () => {
  const { p, row, token } = await shared();
  await p.ok("DELETE", `/api/buildings/${row.building_id}`);
  expect((await answer(token)).status).toBe(404);
  const other = await shared();
  await other.p.ok("POST", "/api/auth/organization/delete", { organizationId: other.p.ws });
  expect((await answer(other.token)).status).toBe(404);
});

test("nobody can make, stop or see a link to another workspace's record", async () => {
  const { row, token } = await shared();
  const b: Person = await signUp();
  for (const what of ["make", "renew", "extend", "stop"]) expect([what, (await b.post("/api/shares", { kind: "proposal", id: row.id, do: what })).status]).toEqual([what, 404]);
  expect((await answer(token)).status).toBe(200);
});

test("only listed tables can be shared, and a link opens only its own kind", async () => {
  const { p, token } = await shared();
  for (const kind of ["file", "user", "audit"]) expect((await p.post("/api/shares", { kind, id: "x", do: "make" })).status).toBe(400);
  expect(() => openShare(token, "file", "10.9.9.8")).toThrow("does not work any more");
});

test("after the secret changes, old links work until a member asks for the link again", async () => {
  const { ask, token } = await shared();
  process.env.AUTH_SECRET = "another secret that is long enough to use";
  try {
    expect(title(token)).toBe("Mill House");
    const now = tokenIn((await ask("make")).link.url);
    expect(now).not.toBe(token);
    expect(title(now)).toBe("Mill House");
    expect(() => title(token)).toThrow();
  } finally { delete process.env.AUTH_SECRET; }
});

test("answers are limited by link, guesses by address, and other sites can't answer", async () => {
  const { token } = await shared();
  const evil = new Browser();
  evil.origin = "https://evil.example.com";
  expect((await answer(token, "OK", evil)).status).toBe(403);
  const byLink: number[] = [];
  for (let i = 0; i < 31; i++) byLink.push((await answer(token)).status);
  expect([byLink[0], byLink.at(-1)]).toEqual([200, 429]);
  const one = new Browser();
  const guesses: number[] = [];
  for (let i = 0; i < 121; i++) guesses.push((await answer("A".repeat(22), "OK", one)).status);
  expect([guesses[0], guesses.at(-1)]).toEqual([404, 429]);
});
