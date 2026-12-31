import type { Metadata } from "next";
import { ContactForm } from "@/client/contact";
export const metadata: Metadata = { title: "Contact", description: "Ask about your firm, a fault, or a time that looks wrong." };
export default function Page() { return <div className="wrap contact"><div><h1>Contact</h1><p className="lead">A question about your firm, a fault, or a time that looks wrong: write it here.</p><p>For a time, say what the task was, how much of it there was and how long it took. Please don&apos;t send your customers&apos; names.</p></div><ContactForm /></div>; }
