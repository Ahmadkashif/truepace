import type { Metadata } from "next";
import { Door } from "@/ui/door";
import Link from "next/link";
import { SignUpForm } from "@/client/account-forms";
export const metadata: Metadata = { title: "Create account" };
export default function Page() {
  return <Door><h1>Create your account</h1><p>30 days free for your whole firm. No card.</p><SignUpForm /><p>Have an account? <Link href="/sign-in">Sign in</Link></p></Door>;
}
