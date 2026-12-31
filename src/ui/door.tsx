import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "./logo";
/** The frame of the sign-in pages: a form beside a corridor at night, with one office still lit. */
export function Door({ children }: { children: ReactNode }) {
  return <div className="door"><div className="side"><Link href="/" aria-label="TruePace, home page"><Logo /></Link>
    <svg viewBox="0 0 420 300" aria-hidden="true"><path d="M0 0h420v300H0z" fill="#ffb784" /><path d="M40 40h340v260H40z" fill="#35190f" />{[0, 1, 2].flatMap(r => [0, 1, 2, 3].map(c => <path key={`${r}${c}`} d={`M${62 + c * 77} ${62 + r * 78}h62v52h-62z`} fill={r === 1 && c === 2 ? "#f3faff" : "#5b3627"} />))}<g transform="translate(222 146)"><path d="M10 40h18v-3H10z" fill="#0b4f8f" /><circle cx="38" cy="14" r="5" fill="#35190f" /><path d="M33 20h10l2 14h-4v12h-3V36h-2v10h-3z" fill="#0b4f8f" /><path d="M46 12L26 45" stroke="#35190f" strokeWidth="2" /></g></svg>
    <p>One crew, one floor still to do. How long it takes is something you already know.</p></div><main>{children}</main></div>;
}
