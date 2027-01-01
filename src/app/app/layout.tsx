import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Do } from "@/client/account-forms";
import { Menu } from "@/client/menu";
import { Nav } from "@/client/nav";
import { day } from "@/product/clock";
import { pageWorkspace } from "@/server/page";
import { standing } from "@/server/plans";
import { dayOf } from "@/server/zone";
import { Logo } from "@/ui/logo";

export const metadata: Metadata = { robots: "noindex" };
export default async function AppLayout({ children }: { children: ReactNode }) {
  const ws = await pageWorkspace(), { state, trialEndsAt, billing } = standing(ws.id);
  return (
    <div className="app">
      <a href="#main" className="skip">Skip to content</a>
      <header className="bar">
        <Link href="/app" aria-label="TruePace, your board"><Logo /></Link>
        <Menu><Nav links={[["/app", "Board"], ["/app/pace", "Your pace"], ["/app/costs", "Costs"], ["/app/times", "Starting times"]]} />
          <details className="more"><summary>{ws.name.length > 22 ? `${ws.name.slice(0, 21)}...` : ws.name}</summary><div><Link href="/app/history">History</Link><Link href="/app/settings">Workspace and people</Link>{!ws.sample && <Link href="/app/account">Your account</Link>}<Link href="/help">Help</Link>{!ws.sample && <Do path="/api/auth/sign-out" then="/">Sign out</Do>}</div></details>
        </Menu>
      </header>
      {state === "sample" && <p role="note" className="notice">This is a made-up sample firm. It is deleted after 24 hours. <Link href="/sign-up">Create an account for your own firm</Link></p>}
      {state === "trial" && billing && <p role="note" className="notice">Free trial until {day(dayOf(ws, trialEndsAt))}. <Link href="/app/settings#plan">See plans</Link></p>}
      {state === "ended" && <p role="note" className="notice stop">Your free trial has ended. You can read and export everything. <Link href="/app/settings#plan">Choose a plan to make changes</Link></p>}
      <main id="main">{children}</main>
    </div>
  );
}
