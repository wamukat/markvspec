import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { isAbsolute } from "node:path";
import test from "node:test";
import { PDFArray, PDFDict, PDFDocument, PDFName } from "pdf-lib";
import { printHandoffPdf } from "../src/handoff-print.js";
import { resolvePdfBrowserCommands } from "../src/index.js";

function document(body: string) {
  return `<!doctype html><html><head><meta http-equiv="Content-Security-Policy"
    content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
    <title>Reader</title></head><body><main><a href="#end">See conclusion</a>${body}</main></body></html>`;
}

test("handoff PDF checks the final page after a long row and a multi-page figure", async t => {
  const browsers = resolvePdfBrowserCommands(process.platform);
  if (!browsers.some(b => isAbsolute(b.command) || spawnSync(b.command, [...b.args, "--version"], { timeout: 5000 }).status === 0)) {
    return t.skip("Requires a Chrome-compatible browser");
  }
  const pdf = await PDFDocument.load(await printHandoffPdf(document(`
    <h2>Steps</h2><table class="spec"><thead><tr><th>Key</th><th>Value</th></tr></thead>
      <tbody><tr><td>Code</td><td>${"abcdef".repeat(1100)}</td></tr></tbody></table>
    <figure class="drawing"><figcaption>Legend</figcaption><div class="mm-layout">
      ${"<p>Paragraph</p>".repeat(80)}
    </div></figure><h2 id="end">Conclusion</h2>`)));
  const pages = pdf.getPages();
  assert(pages.length >= 4);
  const dest = pdf.catalog.lookup(PDFName.of("Dests"), PDFDict).lookup(PDFName.of("end"), PDFArray);
  assert.equal(dest.get(0), pages.at(-1)!.ref);
  const links = pages[0].node.Annots()!;
  assert.equal(links.lookup(0, PDFDict).get(PDFName.of("Dest")), PDFName.of("end"));
  await assert.rejects(printHandoffPdf(document('<p id="end" style="width:500mm">Overflow</p>')), /overflow/);
});
