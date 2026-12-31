import { decodePDFRawStream, PDFArray, PDFDict, PDFDocument, PDFName, PDFRawStream, type PDFRef } from "pdf-lib";
const text = (s: unknown) => new TextDecoder("latin1").decode(decodePDFRawStream(s as PDFRawStream).decode());
/** The words a reader sees on each page: every glyph is looked up in the table that its font carries for copying and searching. */
export async function pdfText(bytes: Uint8Array): Promise<string[]> {
  const doc = await PDFDocument.load(bytes), x = doc.context;
  return doc.getPages().map(page => {
    const fonts = page.node.Resources()!.lookup(PDFName.of("Font"), PDFDict), maps = new Map<string, Map<string, string>>();
    for (const [name] of fonts.entries()) { const m = new Map<string, string>(), cmap = text(fonts.lookup(name, PDFDict).lookup(PDFName.of("ToUnicode"))); for (const [, a, b] of cmap.matchAll(/<([0-9A-Fa-f]{4})>\s*<([0-9A-Fa-f]+)>/g)) m.set(a.toUpperCase(), String.fromCharCode(...b.match(/.{4}/g)!.map(h => parseInt(h, 16)))); maps.set(name.asString(), m); }
    const c = page.node.Contents()!, body = c instanceof PDFArray ? c.asArray().map(r => text(x.lookup(r as PDFRef))).join("\n") : text(c); let font = new Map<string, string>(); const out: string[] = [];
    for (const m of body.matchAll(/(\/[^\s/]+)\s+[\d.]+\s+Tf|<([0-9A-Fa-f]*)>\s*Tj/g)) if (m[1]) font = maps.get(m[1])!; else out.push(m[2].match(/.{4}/g)?.map(g => font.get(g.toUpperCase()) ?? "\u{fffd}").join("") ?? "");
    return out.join("\n");
  });
}
