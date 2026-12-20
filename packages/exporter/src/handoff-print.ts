import { randomBytes } from "node:crypto";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PDFArray, PDFDict, PDFDocument, PDFName } from "pdf-lib";
import { exportPdfFromHtmlWithFallback, resolvePdfBrowserCommands } from "./index.js";

const paper = `
@page {
  size:A4 portrait; margin:13mm;
  @bottom-center { content:counter(page) " / " counter(pages); font:10pt sans-serif }
}
html,body,body main {
  box-sizing:border-box; width:183mm!important; max-width:none!important; min-width:0!important;
  margin:0!important; padding:0!important; box-shadow:none!important; background:white;
  font-size:10.5pt; overflow-wrap:anywhere; print-color-adjust:exact
}
main :is(p,li,dt,dd,td,th,pre,code,a) { font-size:max(10pt,1em) }
main :is(pre,code) { white-space:pre-wrap; overflow-wrap:anywhere }
main :is(h1,h2,h3,h4,h5,caption,figcaption,thead) { break-after:avoid }
main :is(table,tbody,section) { break-inside:auto }
main table { table-layout:fixed; width:100%; overflow-wrap:anywhere }
main thead { display:table-header-group; break-inside:avoid }
main .note, main tr, main .mm-element-wrap, main .mm-field-row { break-inside:avoid }
main .back { break-before:avoid }
main .drawing .mm-layout:has(.mm-layout) { break-inside:auto }
main .drawing .mm-layout-stack:has(.mm-layout) { display:block }
main .drawing .mm-layout-stack:has(.mm-layout) > * + * { margin-top:6px }
main .drawing .mm-layout:has(.mm-layout) > .mm-marker { break-after:avoid }
main .drawing .mm-partial-preview-badge { break-after:avoid }
main figure.drawing { margin-inline:0; overflow:visible; break-inside:auto }
main figure.drawing .mm-wireframe { min-width:0!important; width:100%!important; max-width:100%!important; box-sizing:border-box }
main figure.drawing .mm-layout-row { flex-wrap:wrap }
main .print-frame > tbody > tr { break-inside:auto }
main .print-frame > tbody > tr > td { padding:0; border:none; background:white }
main .print-context { font-size:10pt; text-align:left; background:#edf2f7; color:#152b43 }
main .src { font-size:9pt; white-space:normal; overflow-wrap:anywhere }
main .print-page { display:inline-block; min-width:5ch; text-align:center; white-space:nowrap; font:9pt monospace }
`;

// Run only in the private print source. Repeating table heads keep the
// drawing legend and section context on continuation pages. Enable links
// last so a failed preflight cannot produce a seemingly valid document.
const prepare = `
document.fonts.ready.then(() => {
  for (const figure of document.querySelectorAll("figure.drawing")) {
    const caption = figure.querySelector("figcaption");
    if (!caption) continue;
    const table = document.createElement("table");
    table.className = "print-frame";
    const title = table.createTHead().insertRow().insertCell();
    title.className = "print-context";
    title.append(caption);
    const content = table.createTBody().insertRow().insertCell();
    content.append(...figure.childNodes);
    figure.append(table);
    // Keep a short drawing together with its example and destination.
    // Taller drawings can split between children under a repeated caption.
    if (figure.offsetHeight < 860) {
      figure.style.breakInside = "avoid";
      const note = figure.previousElementSibling;
      if (note?.matches(".note")) note.style.breakAfter = "avoid";
    }
  }
  const blocks = document.querySelectorAll("main > :is(h2,h3,h4,table)");
  const tallTables = new Set(Array.from(blocks).filter(block => block.tagName === "TABLE" && block.offsetHeight > 300));
  const tallRows = Array.from(document.querySelectorAll("main table.spec tbody > tr")).filter(row => row.offsetHeight > 880);
  for (const row of tallRows) row.style.breakInside = "auto";
  let heading = "";
  for (const block of blocks) {
    if (block.tagName !== "TABLE") {
      const title = block.cloneNode(true);
      title.querySelectorAll(".print-page,.meta").forEach(node => node.remove());
      heading = title.textContent.trim();
    } else if (heading && heading.length <= 120 && block.tHead?.rows.length && tallTables.has(block)) {
      // In fixed layout only the first row controls widths.
      const group = document.createElement("colgroup");
      for (const cell of block.tHead.rows[0].cells) {
        const col = document.createElement("col");
        col.style.width = cell.style.width;
        group.append(col);
      }
      block.prepend(group);
      const columns = Array.from(block.tHead.rows[0].cells).reduce((n,cell) => n + cell.colSpan, 0);
      const title = block.tHead.insertRow(0).insertCell();
      title.className = "print-context";
      title.colSpan = columns;
      title.textContent = heading;
    }
  }
  const links = document.querySelectorAll("a[data-print-target]");
  for (const link of links) link.href = link.dataset.printTarget;
  const bounds = document.querySelector("main").getBoundingClientRect();
  for (const element of document.querySelectorAll("main *")) {
    const box = element.getBoundingClientRect();
    if (box.width && (box.left < bounds.left - 1 || box.right > bounds.right + 1)) {
      for (const link of links) link.removeAttribute("href");
      break;
    }
  }
});
`;

async function destinations(bytes: Uint8Array, targets: Set<string>) {
  const pdf = await PDFDocument.load(bytes);
  const pages = new Map(pdf.getPages().map((page, i) => [page.ref.toString(), i + 1]));
  const dests = pdf.catalog.lookupMaybe(PDFName.of("Dests"), PDFDict);
  const result = new Map<string, number>();
  for (const id of targets) {
    const dest = dests?.lookupMaybe(PDFName.of(id), PDFArray);
    const page = dest && pages.get(dest.get(0).toString());
    if (!page || page > 99999) throw new Error("Handoff PDF layout overflow or missing destination: #" + id);
    result.set(id, page);
  }
  return result;
}

/** Print the renderer's self-contained handoff document, never arbitrary input HTML. */
export async function printHandoffPdf(html: string): Promise<Uint8Array> {
  // Keep the screen-only narrow view out of the width check before print.
  const browsers = resolvePdfBrowserCommands(process.platform).map(browser => ({
    ...browser, args: [...browser.args, "--window-size=1280,1024"]
  }));
  const dir = await mkdtemp(join(tmpdir(), "markvspec-handoff-"));
  try {
    const source = join(dir, "print.html");
    const output = join(dir, "print.pdf");
    const nonce = randomBytes(18).toString("base64");
    const document = html
      .replace("default-src 'none';", `default-src 'none'; script-src 'nonce-${nonce}';`)
      .replace("</head>", () => `<style>${paper}</style></head>`)
      .replace("</body>", () => `<script nonce="${nonce}">${prepare}</script></body>`);
    const targets = new Set<string>();
    let numbers = new Map<string, number>();
    // Reserve space for three digits. Chromium writes named destinations
    // after pagination, including breaks introduced by oversized table rows.
    for (let pass = 0; pass < 3; pass++) {
      const content = document.replace(/<a\b([^>]*?) href="#([A-Za-z0-9_.:-]+)"([^>]*)>([\s\S]*?)<\/a>/gu,
        (_, before, id, after, text) => {
          targets.add(id);
          return `<a${before} data-print-target="#${id}"${after}>${text}<span class="print-page">p.${numbers.get(id) ?? 0}</span></a>`;
        });
      if (!targets.size) throw new Error("Missing handoff PDF links");
      await writeFile(source, content);
      await exportPdfFromHtmlWithFallback(source, output, browsers);
      const bytes = await readFile(output);
      const actual = await destinations(bytes, targets);
      if ([...actual].every(([id, page]) => numbers.get(id) === page)) return bytes;
      numbers = actual;
    }
    throw new Error("Handoff PDF page references did not stabilize");
  } finally {
    await rm(dir, { recursive: true, force: true, maxRetries: 3 });
  }
}
