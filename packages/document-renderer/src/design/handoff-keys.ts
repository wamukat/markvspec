import { readerPartialViews, type ReaderAncestor, type ReaderPlacement, type ReaderSurface } from "@markvspec/core";
import { figureId, figureName, link, type HandoffContext } from "./handoff-common.js";
import { badge, type Marked } from "./handoff-evidence.js";

type Host = ReturnType<typeof readerPartialViews>[number];
type Occurrence = ReaderAncestor | ReaderPlacement;
export interface FigureKeys {
  prefix: string;
  repeated: boolean;
  children: Map<Host["path"], { host: Host; keys: FigureKeys }>;
  label(record: Marked, occurrence?: Occurrence): string;
  draw(category: string, raw: string): string;
}

// A partial surface may be shared by any number of hosts. Allocate keys on
// the occurrence tree, including hidden paths so state changes keep their keys.
export function figureKeys(c: HandoffContext, root: ReaderSurface) {
  let next = 0;
  function scope(surface: ReaderSurface, prefix: string): FigureKeys {
    const children: FigureKeys["children"] = new Map();
    for (const host of readerPartialViews(c.model,surface)) {
      if (host.target) children.set(host.path,{ host, keys: scope(host.target,"P" + ++next + "·") });
    }
    const suffix = new Map<Occurrence,string>();
    const drawn = new Map<string,string[]>();
    function index(category: string, entries: Occurrence[]) {
      const groups = new Map<string,Occurrence[]>();
      for (const entry of entries) {
        const record = "layout" in entry ? entry.layout : entry.element;
        const raw = String(badge(c,record) || record.id);
        const group = groups.get(raw) ?? [];
        group.push(entry);
        groups.set(raw,group);
      }
      for (const [raw,group] of groups) {
        if (group.length < 2) continue;
        group.forEach((item,i) => suffix.set(item,"·" + (i+1)));
        drawn.set(category + ":" + raw,group.filter(item => item.visibleInPreview).map(item => suffix.get(item)!));
      }
    }
    index("layout",surface.layoutPaths.map(path => path.at(-1)!));
    index("element",[...surface.placements,...surface.previewOverlays]);
    return {
      prefix, children, repeated: suffix.size > 0 || [...children.values()].some(child => child.keys.repeated),
      label(record, occurrence) {
        const marker = badge(c,record);
        const end = occurrence && suffix.get(occurrence) || "";
        return prefix + (marker ? marker + end + " " + record.id : record.id + end);
      },
      draw(category,raw) {
        return prefix + raw + (drawn.get(category + ":" + raw)?.shift() ?? "");
      }
    };
  }
  return scope(root,"");
}


// A definition can be used several times even within one figure. Carry its
// drawing key back to the figure when the local definition alone is ambiguous.
export function indexFigureUses(c: HandoffContext) {
  c.doc.views.forEach(({documentPreview: root},i) => {
    function collect(surface: ReaderSurface, keys: FigureKeys) {
      function use(record: Marked, occurrence?: Occurrence) {
        const label = keys.label(record,occurrence);
        const key = label.split(" ")[0];
        const scoped = keys.prefix || record.documentRole === "template" || key.includes("·");
        c.addUse(record,link(figureId(c,i),figureName(c,i) + (scoped ? " " + key : "")));
      }
      for (const p of [...surface.placements,...surface.previewOverlays]) {
        use(p.element,p);
        for (const a of p.path) use(a.layout,a);
      }
      for (const {host,keys: nested} of keys.children.values()) {
        use(host.layout,host.path.at(-1));
        if (host.visibleInPreview && host.target) collect(host.target,nested);
      }
    }
    collect(root,figureKeys(c,root));
  });
}
