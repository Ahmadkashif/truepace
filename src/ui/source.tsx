import { times } from "@/engine/work";
/** Where the starting times come from, for the app and the method page. */
export function Source() {
  const s = times.source;
  return <p className="source">From &quot;{s.title}&quot;, a public table by the {s.publisher}. The page is no longer on gsa.gov, so we use <a href={s.copy}>the Internet Archive&apos;s copy of August 14, 2025</a>. The table is old and general. It is a place to start, not a promise about your crew.</p>;
}
