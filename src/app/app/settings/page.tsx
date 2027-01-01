import type { Metadata } from "next";
import { product } from "@config";
import { Do, InviteForm, RenameForm } from "@/client/account-forms";
import { db } from "@/server/db";
import { env } from "@/server/env";
import { pageWorkspace } from "@/server/page";
import { standing, usage } from "@/server/plans";
import { workspacesOf } from "@/server/workspace";
import { dayOf } from "@/server/zone";

export const metadata: Metadata = { title: "Workspace" };

type Person = { id: string; userId: string; name: string; email: string; role: string };
type Invitation = { id: string; email: string; role: string };

export default async function Page() {
  const ws = await pageWorkspace();
  const owner = ws.role === "owner";
  const people = db().prepare("select m.id, m.userId, u.name, u.email, m.role from member m join user u on u.id = m.userId where m.organizationId = ? order by m.createdAt").all(ws.id) as Person[];
  const waiting = db().prepare("select id, email, role from invitation where organizationId = ? and status = 'pending' and expiresAt > ? order by createdAt").all(ws.id, new Date().toISOString()) as Invitation[];
  const s = standing(ws.id);
  const others = workspacesOf(ws.userId).filter((w) => w.id !== ws.id);
  if (ws.sample) return (
    <div className="settings">
      <h1>Workspace and people</h1>
      <p>In your own firm you invite your estimators and supervisors here. <a href="/sign-up">Create an account</a></p>
      <section><h2>People in this story</h2><ul className="people">{["Dana Reyes, owner, sets the costs and sends the proposals", "Luis Ortega, supervisor, walks buildings and times tasks"].map((p) => <li key={p}>{p}</li>)}</ul></section>
      <section><h2>What is used</h2><ul>{usage(ws.id).filter((u) => u.name === "bids").map((u) => <li key={u.name} className="meter"><span>Bids in the last 30 days: {u.used} of {u.max}</span><progress aria-hidden="true" value={u.used} max={u.max} /></li>)}</ul></section>
      <section><h2>Your data</h2><p>Everything can be downloaded at any time, here too.</p><p><a href="/api/workspace/export" download>Download everything in this sample</a></p></section>
    </div>
  );
  return (
    <div className="settings">
      <h1>Workspace and people</h1>
      <p>Members walk buildings, make proposals and add hours. Only owners see to the costs, the people and the plan.</p>
      {owner && <RenameForm id={ws.id} name={ws.name} />}
      {others.length > 0 && <section aria-labelledby="sw"><h2 id="sw">Your other workspaces</h2><ul>{others.map((w) => <li key={w.id}>{w.name} <Do path="/api/auth/organization/set-active" body={{ organizationId: w.id }} then="/app">Open</Do></li>)}</ul></section>}

      <section aria-labelledby="people">
        <h2 id="people">People</h2>
        <ul className="people">{people.map((p) => (
          <li key={p.id}>
            <span><b>{p.name}</b> {p.email}, {p.role}</span>
            {owner && p.userId !== ws.userId && <>
              <span className="acts"><Do path="/api/auth/organization/update-member-role" body={{ memberId: p.id, role: p.role === "owner" ? "member" : "owner", organizationId: ws.id }}>{p.role === "owner" ? "Make member" : "Make owner"}</Do>
              <Do path="/api/auth/organization/remove-member" body={{ memberIdOrEmail: p.id, organizationId: ws.id }} confirm={`Remove ${p.name}?`}>Remove</Do></span>
            </>}
          </li>
        ))}</ul>
        {owner && waiting.length > 0 && <><h3>Invited</h3><ul className="people">{waiting.map((i) => (
          <li key={i.id}><span><b>{i.email}</b>, {i.role}. Link to send them: <code>{env.appUrl}/invite/{i.id}</code></span> <Do path="/api/auth/organization/cancel-invitation" body={{ invitationId: i.id }}>Cancel</Do></li>
        ))}</ul></>}
        {owner && <InviteForm />}
      </section>

      <section aria-labelledby="plan">
        <h2 id="plan">Plan</h2>
        <p>{s.plan.name}{s.state === "trial" && s.billing && ` until ${dayOf(ws, s.trialEndsAt)}`}{s.state === "ended" && ", ended"}</p>
        <ul>{usage(ws.id).filter((u) => u.name !== "storageMb").map((u) => <li key={u.name} className="meter"><span>{u.name === "members" ? "People" : "Bids in the last 30 days"}: {Math.ceil(u.used)} of {u.max}</span><progress aria-hidden="true" value={u.used} max={u.max} /></li>)}</ul>
        {!s.billing && <p>You can use everything in the free trial for now. There is nothing to pay.</p>}
        {owner && s.billing && (s.state === "paid"
          ? <Do path="/api/billing/portal" then="url">Change plan or card</Do>
          : <ul className="people">{product.plans.map((p) => <li key={p.id}><span><b>{p.name}</b>, ${p.monthly} a month: {p.limits.members === 1 ? "one person" : `${p.limits.members} people`}, {p.limits.bids} new bids in 30 days</span> <Do path="/api/billing/checkout" body={{ plan: p.id }} then="url">{`Choose ${p.name}`}</Do></li>)}</ul>)}
      </section>

      {owner && <section aria-labelledby="data">
        <h2 id="data">Data</h2>
        <p><a href="/api/workspace/export" download>Download everything in this workspace</a></p>
        <Do path="/api/auth/organization/delete" body={{ organizationId: ws.id }} confirm={`Delete ${ws.name} and all its data for everyone? This can't be undone.`} then="/app">Delete workspace</Do>
      </section>}
      {!owner && <Do path="/api/auth/organization/leave" body={{ organizationId: ws.id }} confirm={`Leave ${ws.name}?`} then="/app">Leave workspace</Do>}
    </div>
  );
}
