import type { Metadata } from "next";
import type { ReactNode } from "react";
import { preload } from "react-dom";
import { product } from "@config";
import { env } from "@/server/env";
import "./globals.css";
import "./site.css";

export function generateMetadata(): Metadata {
  const description = "TruePace prices a cleaning bid with the pace of your own crew. Walk the building on your phone, get the hours, the price and the proposal, and see which jobs run over.";
  return { metadataBase: new URL(env.appUrl), title: { default: `${product.name}: cleaning bids priced on your own crew`, template: `%s | ${product.name}` }, description, openGraph: { siteName: product.name, type: "website", images: [{ url: "/share.png", width: 1200, height: 630, alt: "Two office buildings at dusk with their rooms lit, one already cleaned and one being bid on" }] }, twitter: { card: "summary_large_image" } };
}
export default function Layout({ children }: { children: ReactNode }) {
  preload("/fonts/schibsted-grotesk.woff2", { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
  return <html lang="en"><body>{children}</body></html>;
}
