/** The proposal on paper: what will be cleaned, how often, and the price. No hours, wages or margin. */
import fontkit from "@pdf-lib/fontkit";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PDFDocument, type PDFFont, type PDFPage, rgb } from "pdf-lib";
import { date } from "./clock.ts";
import { usd } from "./estimate.ts";
import type { Shown } from "./offer.ts";

const INK = rgb(0.208, 0.098, 0.059), SOFT = rgb(0.42, 0.33, 0.3), LINE = rgb(0.82, 0.79, 0.77), SKY = rgb(1, 0.72, 0.52), BLUE = rgb(0.043, 0.31, 0.56);
const page: [number, number] = [612, 792], M = 48, W = page[0] - 2 * M;
type F = { r: PDFFont; b: PDFFont };
/** Letters that the printed font has; others lose their accent or become "?". */
const NEAR: Record<string, string> = { "€": "€", "Ł": "L", "ł": "l", "Đ": "D", "đ": "d", "ı": "i", "\u2013": "-", "\u2014": "-", "\u2018": "'", "\u2019": "'", "\u201c": '"', "\u201d": '"', "\u2022": "-" };
export const plain = (s: string) => [...s.replace(/\s+/g, " ")].map(c => NEAR[c] ?? ((c >= " " && c <= "~") || (c >= "\u00a1" && c <= "\u00ff" && c !== "\u00ad") ? c : c.normalize("NFKD").replace(/[^\x20-\x7e]/g, "") || "?")).join("");
class Paper {
  p!: PDFPage; y = 0; n = 0; doc: PDFDocument; f: F; head: string;
  constructor(doc: PDFDocument, f: F, head: string) { this.doc = doc; this.f = f; this.head = head; }
  static async start(title: string, head: string) {
    const doc = await PDFDocument.create(); doc.registerFontkit(fontkit); const file = (n: string) => readFileSync(join(/* turbopackIgnore: true */ process.cwd(), "assets/fonts", n));
    const f = { r: await doc.embedFont(file("schibsted-grotesk-400.ttf"), { subset: true }), b: await doc.embedFont(file("schibsted-grotesk-700.ttf"), { subset: true }) }; doc.setTitle(title); doc.setProducer("TruePace"); doc.setCreator("TruePace"); const x = new Paper(doc, f, head); x.next(); return x;
  }
  next() { this.p = this.doc.addPage(page); this.n++; this.y = page[1] - M; this.p.drawText(this.fit(this.head, this.f.r, 9, W - 60), { x: M, y: this.y, size: 9, font: this.f.r, color: SOFT }); const s = `Page ${this.n}`; this.p.drawText(s, { x: M + W - this.f.r.widthOfTextAtSize(s, 9), y: this.y, size: 9, font: this.f.r, color: SOFT }); this.y -= 26; }
  room(h: number) { if (this.y - h < M) { this.next(); return true; } return false; }
  fit(s: string, font: PDFFont, pt: number, width: number) { let t = plain(s); if (font.widthOfTextAtSize(t, pt) <= width) return t; while (t.length > 1 && font.widthOfTextAtSize(`${t}...`, pt) > width) t = t.slice(0, -1); return `${t.trimEnd()}...`; }
  wrap(s: string, font: PDFFont, pt: number, width: number): string[] { const out: string[] = []; let line = ""; for (let w of plain(s).split(" ")) { while (font.widthOfTextAtSize(w, pt) > width) { let k = w.length - 1; while (k > 1 && font.widthOfTextAtSize(w.slice(0, k), pt) > width) k--; if (line) { out.push(line); line = ""; } out.push(w.slice(0, k)); w = w.slice(k); } const t = line ? `${line} ${w}` : w; if (font.widthOfTextAtSize(t, pt) > width) { out.push(line); line = w; } else line = t; } if (line) out.push(line); return out; }
  put(s: string, x: number, pt: number, { bold = false, width = W - x, color = INK, y = this.y } = {}) { const font = bold ? this.f.b : this.f.r; this.p.drawText(this.fit(s, font, pt, width), { x: M + x, y, size: pt, font, color }); }
  /** Text that takes as many lines, and pages, as it needs. */
  text(s: string, x = 0, pt = 10, { bold = false, width = W - x, color = INK } = {}) { const font = bold ? this.f.b : this.f.r; for (const l of this.wrap(s, font, pt, width)) { this.room(pt + 4); this.p.drawText(l, { x: M + x, y: this.y, size: pt, font, color }); this.y -= pt + 4; } }
  rule(color = LINE, thickness = 0.6) { this.p.drawLine({ start: { x: M, y: this.y }, end: { x: M + W, y: this.y }, color, thickness }); }
  async done() { return (await this.doc.save()) as Uint8Array<ArrayBuffer>; }
}


export async function proposalPdf(number: number, x: Shown, answer?: { name: string; at: string }): Promise<Uint8Array<ArrayBuffer>> {
  const d = await Paper.start(`Cleaning proposal ${number}`, `${x.firm.name}, proposal ${number}, ${date(x.date)}`);
  d.p.drawRectangle({ x: 0, y: page[1] - 8, width: page[0], height: 8, color: SKY });
  d.text(`Cleaning for ${x.building}`, 0, 25, { bold: true }); d.y -= 4;
  const top = d.y, left = [["For", x.customer], ["Building", x.address], ["Cleaning days", x.when], ["Size", `${x.sqft.toLocaleString("en-US")} sq ft`], ["Good until", date(x.until)]].filter(([, v]) => v); for (const [k, v] of left) { d.put(k, 0, 10, { color: SOFT, width: 84 }); d.text(v, 88, 10.5, { width: 240 }); d.y -= 2; }
  const end = d.y; d.p.drawRectangle({ x: M + W - 164, y: top - 60, width: 164, height: 74, color: rgb(1, 0.91, 0.85) }); d.put("Price for a month", W - 152, 10, { y: top - 2, width: 142 }); d.put(usd(x.price), W - 152, 25, { bold: true, y: top - 30, width: 144 }); d.put(x.tax ? "plus sales tax where it applies" : "", W - 152, 8.5, { y: top - 47, width: 144, color: SOFT });
  d.y = Math.min(end, top - 74) - 16; d.put("What we clean, and how often", 0, 15, { bold: true }); d.y -= 10; d.rule(INK, 1); d.y -= 17;
  for (const r of x.rooms) { d.room(34 + 14 * r.tasks.length); d.put(`${r.name}${r.count > 1 ? `, ${r.count} of these` : ""}`, 0, 11, { bold: true, width: 170 }); if (r.sqft) d.put(`${(r.sqft * r.count).toLocaleString("en-US")} sq ft${r.floor}`, 0, 9, { color: SOFT, width: 170, y: d.y - 13 }); const y0 = d.y; for (const t of r.tasks) { d.put(`${t.often}:`, 178, 9.5, { color: BLUE, width: 104 }); d.text(t.names.join(", "), 284, 10, { width: W - 284 }); } d.y = Math.min(d.y, y0 - 26) - 2; d.rule(); d.y -= 16; }
  if (x.note) { d.room(50); d.y -= 6; d.put("Also agreed", 0, 13, { bold: true }); d.y -= 18; for (const l of x.note.split(/\n+/)) d.text(l, 0, 10); }
  if (x.terms) { d.room(70); d.y -= 8; d.put("Terms", 0, 13, { bold: true }); d.y -= 18; for (const l of x.terms.split(/\n+/)) { d.text(l, 0, 10); d.y -= 3; } }
  d.room(118); d.y -= 14;
  if (answer) { d.text(`Accepted by ${answer.name} on ${date(answer.at)}, through the link that ${x.firm.name} sent.`, 0, 11, { bold: true }); d.y -= 6; }
  else { const half = W / 2 - 10; for (const [i, t] of [`For ${x.customer || "the customer"}`, `For ${x.firm.name}`].entries()) { const X = i * (half + 20); d.p.drawLine({ start: { x: M + X, y: d.y - 30 }, end: { x: M + X + half, y: d.y - 30 }, color: INK, thickness: 0.8 }); d.put(t, X, 9, { y: d.y - 42, width: half }); d.put("Name, signature and date", X, 8.5, { y: d.y - 54, width: half, color: SOFT }); } d.y -= 72; }
  d.text([x.firm.name, x.firm.address, x.firm.phone, x.firm.email].filter(Boolean).join(", "), 0, 9.5, { color: SOFT }); return d.done();
}
