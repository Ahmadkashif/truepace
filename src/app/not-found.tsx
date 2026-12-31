import { Door } from "@/ui/door";
import Link from "next/link";
export default function NotFound() {
  return <Door><h1>This page does not exist</h1><p><Link href="/">Go to the home page</Link></p></Door>;
}
