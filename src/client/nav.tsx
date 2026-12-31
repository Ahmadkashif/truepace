"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
export function Nav({ links, label = "Main" }: { links: [string, string][]; label?: string }) {
  const at = usePathname();
  return <nav aria-label={label}>{links.map(([p, t]) => <Link key={p} href={p} prefetch={false} aria-current={(at === p || (at.startsWith(`${p}/`) && !links.some(([q]) => q !== p && q.startsWith(p)))) ? "page" : undefined}>{t}</Link>)}</nav>;
}
/** Asks the server for a fresh page now and then, while it is in view. */
export function Fresh({ seconds }: { seconds: number }) {
  const r = useRouter(); useEffect(() => { const t = setInterval(() => { if (document.visibilityState === "visible") r.refresh(); }, seconds * 1000); return () => clearInterval(t); }, [r, seconds]); return null;
}
