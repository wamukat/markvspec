import type { ReaderBranch, ReaderStep, ReaderDocument, ReaderModel, ReaderSurface } from "@markvspec/core";
import { readerPartialViews } from "@markvspec/core";

export function esc(value: unknown): string {
  return String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;").replaceAll("'", "&#39;");
}

export function link(id: string, label: string) {
  return `<a href="#${esc(id)}">${esc(label)}</a>`;
}

export function table(headers: string[], rows: string[][], widths?: number[]) {
  if (!rows.length) return "";
  const head = headers.map((h, i) => `<th scope="col"${widths ? ` style="width:${widths[i]}%"` : ""}>${esc(h)}</th>`).join("");
  const body = rows.map(row => `<tr>${row.map((value,i) =>
    `<td data-label="${esc(headers[i])}">${value || "—"}</td>`).join("")}</tr>`).join("");
  return `<table class="spec"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`;
}

export interface HandoffContext {
  doc: ReaderDocument;
  model: ReaderModel;
  prefix: string;
  t(ja: string, en: string): string;
  id(record: object): string;
  line(n: number): string;
  ref(record: object, label?: string): string;
  source(record: object): string;
  refs(text: string): string;
  figures(state?: string): string;
  addUse(record: object, html: string): void;
  uses(record: object): string;
}

export function figureId(c: HandoffContext, i: number) {
  return c.prefix + "-f" + (i + 1);
}

export function figureName(c: HandoffContext, i: number) {
  return c.t("図", "Fig. ") + c.prefix.slice(1) + "." + (i + 1);
}

function definitions(doc: ReaderDocument) {
  const d = doc.composed;
  return [...d.elements, ...d.actions, ...d.rules, ...d.validations, ...d.errorCodes,
    ...d.formGroups, ...d.layoutGroups, ...d.slotContents.flatMap(s => s.layoutGroups)];
}

// All anchors use document numbers and physical occurrences. User IDs may
// repeat across files, viewports, slots and even branches of one process.
export function contexts(model: ReaderModel, ja: boolean, offset = 0) {
  const docs = [...model.documents.values()].sort((a,b) => {
    const rank = (d: ReaderDocument) => d.file === model.entry ? 0 : d.definition.screen.type === "screen" ? 1 : 2;
    return rank(a) - rank(b);
  });
  const prefixes = new Map(docs.map((doc,i) => [doc.file, "d" + (offset+i+1)]));
  if (model.index) prefixes.set(model.entry,"index");
  const t = (jp: string, en: string) => ja ? jp : en;
  const backlinks = new Map<string, Set<string>>();
  const reference = /(?<![\w-])(?:SCR|TPL|PRT|A|E|L|V|R|ER|ERR|F|P)-[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}_-]+)*/gu;
  const all = docs.map((doc): HandoffContext => {
    const prefix = prefixes.get(doc.file)!;
    const location = (record: object) => {
      const origin = model.origin(record);
      const local = record as { line?: number; location?: {line: number} };
      const n = origin?.occurrence.line ?? local.location?.line ?? local.line;
      if (!n) throw new Error("Missing handoff reference location in " + doc.file);
      const file = origin?.file ?? doc.file;
      return { file, n, id: prefixes.get(file) + "-l" + n };
    };
    const id = (record: object) => location(record).id;
    const items = definitions(doc);
    function refs(text: string) {
      const parts: string[] = [];
      let start = 0;
      for (const match of text.matchAll(reference)) {
        parts.push(esc(text.slice(start,match.index)));
        const token = match[0];
        const name = token.split(".")[0];
        // Include field suffixes in link text so printed page numbers never
        // split a reference such as E-Name.error or R-Check.messages.
        const local = items.filter(x => x.id === name).map(id);
        const matches = [...new Set(local.length ? local : docs.filter(d => d.definition.screen.id === name)
          .map(d => prefixes.get(d.file)!))];
        parts.push(matches.length === 1 ? link(matches[0],token) : esc(token) +
          (matches.length ? " " + matches.map(k => link(k,k)).join(" ") : ""));
        start = match.index! + token.length;
      }
      return parts.join("") + esc(text.slice(start));
    }
    return {
      doc, model, prefix, t, id, refs,
      line: n => prefix + "-l" + n,
      ref: (record, label) => link(id(record),label ?? (record as {id?:string}).id ?? id(record)),
      source: record => {
        const { file, n } = location(record);
        return `<span class="src">${esc(file)} · L${n}</span>`;
      },
      figures: state => doc.views.flatMap(({view},i) => state !== undefined && view.stateName !== state ? [] :
        link(prefix + "-f" + (i+1), t("図","Fig. ") + prefix.slice(1) + "." + (i+1))).join(" "),
      addUse: (record,html) => {
        const key = id(record);
        const set = backlinks.get(key) ?? new Set<string>();
        set.add(html);
        backlinks.set(key,set);
      },
      uses: record => [...(backlinks.get(id(record)) ?? [])].join(" ")
    };
  });
  for (const c of all) {
    const use = c.addUse;
    function collect(surface: ReaderSurface, html: string) {
      for (const p of [...surface.placements,...surface.previewOverlays]) {
        use(p.element,html);
        for (const a of p.path) use(a.layout,html);
      }
      for (const h of readerPartialViews(model,surface)) {
        use(h.layout,html);
        if (h.visibleInPreview && h.target) collect(h.target,html);
      }
    }
    c.doc.views.forEach((v,i) => collect(v.documentPreview,link(figureId(c,i),figureName(c,i))));
    const entries = definitions(c.doc);
    for (const row of c.doc.source.lines) {
      if (row.kind !== "property" && row.kind !== "item") continue;
      for (const match of row.raw.matchAll(reference)) {
        const token = match[0].split(".")[0];
        const matches = entries.filter(item => item.id === token);
        if (matches.length === 1) use(matches[0],link(c.line(row.line),c.prefix + " · L" + row.line));
      }
    }
    for (const a of c.doc.actions) {
      for (const binding of a.bindings) use(binding.element, c.ref(a.location,a.id));
      const displayUse = (step?: ReaderStep, branch?: ReaderBranch) => {
        const display = (branch ?? step?.direct)?.explicitDisplay;
        const location = branch?.outcome ?? step?.step;
        if (!display || !location) return;
        const label = [a.id, step?.step.marker, branch?.outcome.result].filter(Boolean).join(" ");
        const back = c.ref(location, label);
        for (const target of [...display.targets, ...display.elements, ...display.messageOwners]) use(target, back);
      };
      for (const step of a.steps) {
        displayUse(step);
        for (const branch of step.branches) displayUse(step, branch);
      }
      for (const branch of a.otherwise) displayUse(undefined, branch);
    }
  }
  return all;
}
