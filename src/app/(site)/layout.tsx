import Link from "next/link";
import type { ReactNode } from "react";
import { Menu } from "@/client/menu";
import { Nav } from "@/client/nav";
import { Logo } from "@/ui/logo";
export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <div className="site">
      <a href="#main" className="skip">Skip to content</a>
      <header className="bar"><Link href="/" prefetch={false} aria-label="TruePace, home page"><Logo /></Link><Menu><Nav links={[["/how-it-works", "How it works"], ["/pricing", "Pricing"], ["/method", "Method"], ["/help", "Help"]]} /><div className="enter"><Link href="/sign-in" prefetch={false}>Sign in</Link><Link className="button plain" href="/sign-up" prefetch={false}>Start free</Link></div></Menu></header>
      <main id="main">{children}</main>
      <footer><div className="wrap"><div><Logo /><p>Cleaning bids for small janitorial firms, priced on the hours their own crews need.</p></div><nav aria-label="More pages">{[["/how-it-works", "How it works"], ["/pricing", "Pricing"], ["/method", "Method and limits"], ["/help", "Help"], ["/contact", "Contact"], ["/privacy", "Privacy"], ["/terms", "Terms"]].map(([p, t]) => <Link key={p} href={p} prefetch={false}>{t}</Link>)}</nav></div></footer>
    </div>
  );
}
