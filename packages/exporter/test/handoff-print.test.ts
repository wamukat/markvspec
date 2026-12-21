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

test("printed tables and continued paragraphs link back to their own headings", async t => {
  if (!resolvePdfBrowserCommands(process.platform).some(b => isAbsolute(b.command) ||
      spawnSync(b.command, [...b.args, "--version"], { timeout: 5000 }).status === 0)) {
    return t.skip("Requires a Chrome-compatible browser");
  }
  const table = '<table class="spec"><thead><tr><th>Key</th><th>Value</th></tr></thead>' +
    '<tbody><tr><td>Item</td><td>Value</td></tr></tbody></table>';
  const pdf = await PDFDocument.load(await printHandoffPdf(document(`
    <nav><a href="#figure">View</a> <a href="#action">Run</a> <a href="#field">Field</a></nav>
    <h3 id="figure">Fig. 1.2</h3>${table}
    <h3 id="action" data-action="A-Run">A-Run</h3><p class="starts">From idle</p>
    <h4>Starting states</h4>${table}
    <h4>Process</h4><h5 data-case="P1 · saved">Saved</h5>${table}
    <h2>Definitions</h2>
    <h4 id="field">E-${"Long".repeat(50)}</h4>
    <p style="white-space:pre-wrap">${"First line.\n".repeat(170)}</p>
    <div style="break-before:page;height:900px"><a href="#first">First</a> <a href="#last">Last</a></div>
    <div class="meta" style="line-height:22px"><span id="first">Used in</span><br>
      ${"Item<br>".repeat(8)}<span id="last">Last reference</span></div>
    <h2 id="end">End</h2>`)));
  const pages = pdf.getPages();
  function linkedPages(id: string) {
    return pages.flatMap((page, index) => {
      const links = page.node.Annots();
      if (!links) return [];
      return Array.from({ length: links.size() }, (_, i) => i).filter(i =>
        links.lookup(i, PDFDict).get(PDFName.of("Dest")) === PDFName.of(id)).map(() => index);
    });
  }
  // One navigation link plus a running heading for each table, including
  // a single-row table and a case nested under a process.
  assert.ok(linkedPages("figure").length >= 2);
  assert.ok(linkedPages("action").length >= 3);
  assert.ok(new Set(linkedPages("field")).size >= 3);
  const destinations = pdf.catalog.lookup(PDFName.of("Dests"), PDFDict);
  const pageOf = (name: string) => destinations.lookup(PDFName.of(name), PDFArray).get(0);
  assert.equal(pageOf("first"), pageOf("last"), "short use lists must not split after their label");
});

test("a long list of diagram returns keeps clickable groups together on continuation pages", async t => {
  if (!resolvePdfBrowserCommands(process.platform).some(b => isAbsolute(b.command) ||
      spawnSync(b.command, [...b.args, "--version"], { timeout: 5000 }).status === 0)) {
    return t.skip("Requires a Chrome-compatible browser");
  }
  const routes = Array.from({length:48}, (_, i) => "d1-route-" + (i + 1));
  const anchors = routes.map((id,i) => '<span id="' + id + '">T1.' + (i + 1) + '</span>').join(" ");
  const returns = routes.map((id,i) => '<br><a href="#' + id + '">Diagram T1.' + (i + 1) + '</a>').join("");
  const pdf = await PDFDocument.load(await printHandoffPdf(document(`
    <h2>Diagram</h2><p>${anchors}</p>
    <h3>Update</h3><table class="spec" style="line-height:32px">
    <thead><tr><th>Item</th><th>Effect</th><th>Source</th></tr></thead>
    <tbody><tr><td>State</td><td>done${returns}</td><td>L154</td></tr></tbody>
    </table><p id="end">End</p>`)));
  const positions = new Map<string,number>();
  for (const [index,page] of pdf.getPages().entries()) {
    const links = page.node.Annots();
    if (!links) continue;
    for (let i = 0; i < links.size(); i++) {
      const id = links.lookup(i, PDFDict).lookupMaybe(PDFName.of("Dest"), PDFName)?.decodeText();
      if (id && routes.includes(id)) positions.set(id,index);
    }
  }
  assert.equal(positions.size, routes.length);
  assert.ok(new Set(positions.values()).size > 1);
  for (let i = 0; i < routes.length; i += 8) {
    assert.equal(new Set(routes.slice(i, i + 8).map(id => positions.get(id))).size,1);
  }
});

test("handoff overlays follow the last field on continuation pages", async t => {
  if (!resolvePdfBrowserCommands(process.platform).some(b => isAbsolute(b.command) ||
      spawnSync(b.command, [...b.args, "--version"], { timeout: 5000 }).status === 0)) {
    return t.skip("Requires a Chrome-compatible browser");
  }
  const { handoffStyle } = await import("@markvspec/document-renderer/design/handoff-style");
  const pdf = await PDFDocument.load(await printHandoffPdf(document(`
    <style>
      .mm-layout{position:relative}
      .mm-layout-overlay-screen{position:fixed;inset:0}
      .mm-layout-overlay-area{position:absolute;inset:0}
      ${handoffStyle}
    </style>
    <a href="#field">Field</a><a href="#area">Area</a><a href="#screen">Screen</a>
    <figure class="drawing"><figcaption>Processing</figcaption>
      <section class="mm-layout mm-layout-stack">
        ${'<div class="mm-element-wrap" style="height:100px">Row</div>'.repeat(13)}
        <div id="field">Last field</div>
        <section id="area" class="mm-layout mm-layout-overlay mm-layout-overlay-area">Saving</section>
        <section id="screen" class="mm-layout mm-layout-overlay mm-layout-overlay-screen">Waiting</section>
      </section>
    </figure><h2 id="end">End</h2>`)));
  const destinations = pdf.catalog.lookup(PDFName.of("Dests"), PDFDict);
  const at = (id: string) => destinations.lookup(PDFName.of(id), PDFArray);
  assert.notEqual(at("field").get(0), pdf.getPages()[0].ref);
  for (const id of ["area", "screen"]) {
    assert.equal(at(id).get(0), at("field").get(0));
    // PDF coordinates rise from the bottom of the page.
    assert.ok(Number(at(id).get(3)) < Number(at("field").get(3)));
  }
});

test("a continued drawing caption never occupies a page with just trailing space", async t => {
  if (!resolvePdfBrowserCommands(process.platform).some(b => isAbsolute(b.command) ||
      spawnSync(b.command, [...b.args, "--version"], { timeout: 5000 }).status === 0)) {
    return t.skip("Requires a Chrome-compatible browser");
  }
  const { handoffStyle } = await import("@markvspec/document-renderer/design/handoff-style");
  // Vary the final row position around the page boundary. Links let us
  // identify caption and content pages independently of PDF font encoding.
  const drawings = [130, 138, 146, 154, 162, 170, 178, 186].map(height => `
    <div style="break-before:page">Example</div>
    <figure class="drawing"><figcaption><a href="#end">Caption</a></figcaption>
      <div class="mm-wireframe"><section class="mm-layout mm-layout-stack">
        <section class="mm-layout mm-layout-stack">
          ${'<div class="mm-element-wrap" style="height:90px"><a href="#field">Row</a></div>'.repeat(19)}
          <div class="mm-element-wrap" style="height:${height}px"><a href="#field">Last row</a></div>
        </section>
      </section></div>
    </figure>`).join("");
  const pdf = await PDFDocument.load(await printHandoffPdf(document(`
    <style>${handoffStyle}</style><span id="field">Fields</span>
    ${drawings}<h2 id="end">End</h2>`)));
  let captions = 0;
  for (const page of pdf.getPages().slice(1)) {
    const links = page.node.Annots();
    if (!links) continue;
    const targets = Array.from({length:links.size()}, (_, i) => links.lookup(i, PDFDict).get(PDFName.of("Dest")));
    if (targets.includes(PDFName.of("end"))) {
      captions++;
      assert.ok(targets.includes(PDFName.of("field")), "caption without any rows");
    }
  }
  assert.ok(captions >= 16, "each drawing repeats its caption");
});

test("long input specifications repeat their definition and use the full page width", async t => {
  if (!resolvePdfBrowserCommands(process.platform).some(b => isAbsolute(b.command) ||
      spawnSync(b.command, [...b.args, "--version"], {timeout:5000}).status === 0)) {
    return t.skip("Requires a Chrome-compatible browser");
  }
  const options = Array.from({length:80}, (_, i) => "<div>Choice " + i + " " + "example ".repeat(7) + "</div>").join("");
  const pdf = await PDFDocument.load(await printHandoffPdf(document(`
    <h3 id="figure">Figure 1</h3><a href="#d1-f1-input-1">Spec</a>
    <table class="spec" style="line-height:23px">
      <thead><tr><th>Item</th><th>Status</th><th>Parent</th><th>Options</th></tr></thead>
      <tbody><tr><td><span id="d1-f1-input-1"><a href="#field">E-List</a> Select</span></td>
      <td>Visible</td><td>L-Page</td><td>${options}</td></tr>
      <tr><td>Next</td><td>Visible</td><td>L-Page</td><td>None</td></tr></tbody>
    </table><h4 id="field">E-List</h4><p id="end">End</p>`)));
  const keyed = pdf.getPages().filter(page => {
    const links = page.node.Annots();
    return links && Array.from({length:links.size()}, (_,i) =>
      links.lookup(i,PDFDict).get(PDFName.of("Dest"))).includes(PDFName.of("field"));
  });
  assert.ok(keyed.length >= 2);
  assert.ok(pdf.getPageCount() <= 4);
});

test("project contents use one named running header per table and keep empty group counts", async t => {
  if (!resolvePdfBrowserCommands(process.platform).some(b => isAbsolute(b.command) ||
      spawnSync(b.command, [...b.args, "--version"], { timeout: 5000 }).status === 0)) {
    return t.skip("Requires a Chrome-compatible browser");
  }
  // Make the print preflight reject a duplicated heading, an unnamed
  // table, a missing running title, or the loss of a standalone count.
  const pdf = await printHandoffPdf(document(`
    <style>
      main:has(> h3 + table.spec) > #end,
      main:not(:has(> table.spec[aria-label="Screens (1)"] > thead .print-context)) > #end,
      main:not(:has(> h3 + #end)) > #end { width:500mm }
    </style>
    <h2 id="index">Project contents</h2>
    <h3>Screens (1)</h3>
    <table class="spec"><thead><tr><th>ID</th></tr></thead>
      <tbody><tr><td>SCR-A</td></tr></tbody></table>
    <h3>Templates (0)</h3><h2 id="end">End</h2>`));
  assert.ok(pdf.length);
});
