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
/* Keep compact lists with their labels. Oversized lists are promoted to
   print frames below, where the heading repeats and splitting is allowed. */
main > :is(header,p,div.meta,nav) { break-inside:avoid }
main > :is(header,.note,.meta,.starts):not(.back) { break-after:avoid }
main > header + p { break-after:avoid }
main > .print-frame { border-collapse:collapse; margin:.45em 0 }
main > .print-frame > tbody > tr > td > :is(p,pre) { margin:.25em 0 }
main .print-context, main .spec tr:nth-child(odd) .print-context { padding:.25em .45em; font-size:10pt; text-align:left; background:#edf2f7; color:#152b43 }
main .print-context a { color:#183347; text-decoration:none }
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
  // Even a two-row table can cross a page boundary. Retain its owner
  // independently of screen height and of the amount of text before it.
  function label(node) {
    const title = node.cloneNode(true);
    title.querySelectorAll(".print-page,.meta,.src").forEach(child => child.remove());
    return title.textContent.trim();
  }
  function compact(text, key) {
    const chars = Array.from(text);
    return chars.length <= 72 ? text : chars.slice(0, 44).join("") + "…" +
      chars.slice(-16).join("") + " [" + key + "]";
  }
  // Reuse the page slot of an existing cross-reference. The target set
  // stays identical on both passes and no raw source text becomes HTML.
  const pages = new Map(Array.from(document.querySelectorAll("a[data-print-target]"),
    link => [link.dataset.printTarget.slice(1), link.querySelector(".print-page")]));
  let target = "";
  function repeat(table, text) {
    const head = table.createTHead();
    const cells = Array.from(head.rows[0]?.cells ?? []);
    // The spanning title must not replace the original column widths.
    if (cells.length) {
      const group = document.createElement("colgroup");
      for (const cell of cells) {
        const col = document.createElement("col");
        col.style.width = cell.style.width;
        group.append(col);
      }
      table.prepend(group);
    }
    const title = head.insertRow(0).insertCell();
    title.className = "print-context";
    title.colSpan = cells.reduce((n, cell) => n + cell.colSpan, 0) || 1;
    const page = pages.get(target);
    if (page) {
      const back = document.createElement("a");
      back.dataset.printTarget = "#" + target;
      back.textContent = text;
      back.append(page.cloneNode(true));
      title.append(back);
    } else title.textContent = text;
  }
  // Give long input specifications the full width. Split at the original
  // row so the placement order survives and the key repeats on every page.
  for (const field of document.querySelectorAll("main > table.spec td > span[id*='-input-']")) {
    const row = field.closest("tr");
    const table = row.closest("table");
    const value = row.cells[3];
    const definition = field.querySelector("a");
    if (!value || !definition || value.offsetHeight < 360) continue;
    const labels = Array.from(table.tHead.rows[0].cells, cell => cell.textContent);
    const wide = table.cloneNode(false);
    table.after(wide);
    if (row.nextElementSibling) {
      const tail = table.cloneNode(false);
      tail.append(table.tHead.cloneNode(true));
      const body = tail.createTBody();
      while (row.nextElementSibling) body.append(row.nextElementSibling);
      wide.after(tail);
    }
    const key = wide.createTHead().insertRow().insertCell();
    key.append(definition, " · ", labels[3]);
    const body = wide.createTBody();
    const context = body.insertRow().insertCell();
    context.append(field);
    for (const i of [1,2]) {
      context.append(document.createElement("br"), labels[i], " · ", ...row.cells[i].childNodes);
    }
    body.insertRow().append(value);
    row.remove();
    if (!table.tBodies[0].rows.length) table.remove();
  }
  const blocks = Array.from(document.querySelector("main").children);
  // The figure preflight also assigns inline styles to short notes.
  // Only the source renderer's preformatted paragraphs belong to prose.
  const proseSelector = 'p[style*="white-space"],pre';
  const tallRows = Array.from(document.querySelectorAll("main table.spec tbody > tr")).filter(row => row.offsetHeight > 800);
  // Chromium can displace link annotations after a page break inside
  // a single cell. Keep diagram returns in short, indivisible rows.
  for (const row of tallRows) {
    const links = Array.from(row.cells[1]?.querySelectorAll('a[data-print-target*="-route-"]') ?? []);
    if (row.cells.length !== 3 || !links.length) {
      row.style.breakInside = "auto";
      continue;
    }
    let last = row;
    for (let i = 0; i < links.length; i += 8) {
      const next = document.createElement("tr");
      next.insertCell().textContent = row.cells[0].textContent;
      const target = next.insertCell();
      for (const link of links.slice(i, i + 8)) {
        const separator = link.previousElementSibling;
        if (separator?.matches("br")) separator.remove();
        if (target.firstChild) target.append(document.createElement("br"));
        target.append(link);
      }
      next.insertCell().textContent = row.cells[2].textContent;
      last.after(next);
      last = next;
    }
    if (row.offsetHeight > 800) row.style.breakInside = "auto";
  }
  let inProjectIndex = false;
  let section = "", action = "", detail = "", start = "", doc = "";
  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i];
    if (block.matches("header,h1,h2")) inProjectIndex = block.id === "index";
    if (block.matches("header,h1,h2,h3,h4,h5")) {
      if (block.matches("header,h1,h2,h3")) {
        start = detail = "";
        target = block.id;
        action = block.dataset.action || "";
        if (block.matches("header")) doc = block.id.toUpperCase();
        if (block.id === "diagnostics") doc = "";
        section = compact(block.dataset.action || label(block), block.id || doc);
      } else {
        if (!action) target = block.id;
        detail = compact(block.dataset.case || label(block), block.id);
      }
      continue;
    }
    if (block.matches(".starts")) {
      start = compact(label(block), target);
    }
    const heading = [doc, section, detail, start].filter(Boolean).join(" · ");
    if (!heading) continue;
    if (block.matches("table.spec")) {
      repeat(block, heading);
      // The repeated table header already names the group on its first page.
      if ((inProjectIndex || block.matches(".project-map")) && block.previousElementSibling?.matches("h3")) {
        if (inProjectIndex) block.setAttribute("aria-label", heading);
        block.previousElementSibling.remove();
      }
    } else if (block.matches(proseSelector) ||
               (block.matches("p,div.meta,nav") && block.offsetHeight > 440)) {
      // A paragraph, code listing or a long list of uses can span pages
      // without a specification table. Keep the original nodes and IDs.
      const frame = document.createElement("table");
      frame.className = "print-frame";
      block.before(frame);
      repeat(frame, heading);
      const body = frame.createTBody();
      const prose = block.matches(proseSelector);
      do {
        const item = blocks[i];
        item.style.breakInside = "auto";
        body.insertRow().insertCell().append(item);
        if (!prose || !blocks[i + 1]?.matches(proseSelector)) break;
        i++;
      } while (true);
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
    // The popovers duplicate accessible placement rows. Strip them before
    // indexing destinations so no hidden links participate in pagination.
    const document = html
      .replace(/<aside class="field-panel"[^>]*>[\s\S]*?<\/aside>/gu, "")
      .replace(/<button type="button" class="field-open"[^>]*>([^<]*)<\/button>/gu, "$1")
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
          const page = `<span class="print-page">p.${numbers.get(id) ?? 0}</span>`;
          // Long return labels can wrap before the row number, even in narrow cells.
          const row = id.startsWith("project-route-") && /T[0-9]+$/u.exec(text);
          const label = row ? text.slice(0,row.index) + `<span style="display:inline-block;white-space:nowrap">${row[0]}${page}</span>` : text + page;
          return `<a${before} data-print-target="#${id}"${after}>${label}</a>`;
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
