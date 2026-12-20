import { citation } from "./handoff-evidence.js";
import { displayLabelForElement, readerPartialViews, type ReaderBranch, type ReaderStep, type ReaderSurface, type ReaderCondition, type ReaderDocument } from "@markvspec/core";
import { parseFragment, serialize, type DefaultTreeAdapterMap } from "parse5";
import { renderWireframeFor } from "./document.js";
import { registerPartialPreviews } from "./partial-preview.js";
import { type HandoffContext, esc, figureId, figureName, link, table } from "./handoff-common.js";

type Element = DefaultTreeAdapterMap["element"];
const attr = (node: Element, key: string) => node.attrs.find(a => a.name === key)?.value;

// Read only the payload of this insertion after composition. In particular,
// a control caption, an action marker or a placeholder is not a message.
function drawnText(root: Element, effect: { element?: string; message?: string }) {
  const parts: string[] = [];
  function collect(node: Element) {
    const classes = attr(node, "class")?.split(/\s+/u) ?? [];
    if (effect.message && (classes.includes("mm-display-message") || classes.includes("mm-field-error-message"))) {
      for (const child of node.childNodes) if ("value" in child) parts.push(child.value);
      return;
    }
    if (effect.element && attr(node, "data-mm-id") === effect.element) {
      for (const child of node.childNodes) {
        if ("value" in child) parts.push(child.value);
        if ("tagName" in child && ["mm-toast-message","mm-dialog-title","mm-dialog-body"].includes(attr(child,"class") ?? "")) {
          for (const text of child.childNodes) if ("value" in text) parts.push(text.value);
        }
      }
      return;
    }
    for (const child of node.childNodes) if ("tagName" in child) collect(child);
  }
  collect(root);
  return parts.filter(part => part.trim());
}

// Only keep presentation. In particular, links and form controls in the
// source are illustrations, not navigation or editable data in this file.
function drawing(html: string) {
  const root = parseFragment(html);
  const applied = new Map<number,Element>();
  const overlays: { id: string; node: Element }[] = [];
  function visit(node: DefaultTreeAdapterMap["parentNode"]) {
    node.childNodes = node.childNodes.filter(child => child.nodeName !== "#comment");
    for (const child of node.childNodes) {
      if (!("tagName" in child)) continue;
      if (/^(script|style|object|embed|link|iframe|base|meta|template|form|svg|math)$/iu.test(child.tagName))
        throw new Error("Unsupported content in handoff drawing");
      for (const attr of child.attrs) {
        if (attr.name === "data-mm-display-index") applied.set(Number(attr.value),child);
        if (attr.name === "data-mm-display-modal" || attr.name === "data-mm-display-toast") overlays.push({ id: attr.value, node: child });
      }
      child.attrs = child.attrs.filter(a => a.name !== "data-mm-display-index");
      child.attrs = child.attrs.filter(a => /^(class|type|rows|cols|disabled|value|selected|checked|multiple|placeholder|size|min|max|step|role|colspan|rowspan|data-mm-[\w-]+|aria-[\w-]+)$/u.test(a.name)
        || (a.name === "style" && /^[a-zA-Z0-9:.;% -]+$/u.test(a.value)));
      if (child.tagName === "a") child.tagName = child.nodeName = "span";
      visit(child);
    }
  }
  visit(root);
  return { html: serialize(root), applied, overlays };
}

function condition(c: HandoffContext, owner: object, test: ReaderCondition) {
  const { t } = c;
  const names = new Map([
    ["visible when",t("表示","Show")], ["hidden when",t("非表示","Hide")],
    ["disabled when",t("無効","Disable")], ["enabled when",t("有効","Enable")],
    ["active when",t("アクティブ","Active")], ["open when",t("開く","Open")], ["selected when",t("選択","Select")]
  ]);
  const reason = {
    "unstructured": t("自由記述","free text"), "missing-value": t("値なし","missing value"),
    "unknown-state": t("状態不明","unknown state"), "unknown-rule": t("規則不明","unknown rule")
  };
  const status = test.unevaluated ? t("未評価","Not evaluated") + " · " + reason[test.unevaluated]
    : test.matched ? t("成立","true") : t("不成立","false");
  const source = c.id(owner).replace(/-l\d+$/u,"-l" + test.line);
  return link(source, names.get(test.key) ?? test.key) + " " + esc(test.expression) + " (" + status + ")";
}

// Composition deliberately suppresses template badges in live preview.
// Reattach them only on the drawing copy, using the defining occurrence
// (the same layout ID can be used in several viewports).
type Marked = { id: string; documentRole?: "template"; properties: { marker?: unknown } };
function badge(c: HandoffContext, record: Marked) {
  if (record.documentRole !== "template") return record.properties.marker;
  const origin = c.model.origin(record);
  const source = origin && c.model.documents.get(origin.file)?.definition;
  const original = source && [...source.layoutGroups, ...source.elements, ...source.actions, ...source.formGroups]
    .find(item => item.id === record.id && item.location.line === origin.occurrence.line);
  return "T·" + (original?.properties.marker || record.id);
}

function placements(c: HandoffContext, surface: ReaderSurface, baseline?: { rows: string[][]; label: string }) {
  const { t, model } = c;
  const rows: string[][] = [];
  const fieldTargets = new Set<string[]>();
  // A field error can change without changing the field’s own visibility
  // or conditions. Keep its row for navigation, even for an unverified
  // instruction. Only the drawing notice confirms what was rendered.
  const targets = new Set(surface.view.displayEffects.map(effect => effect.target));
  function walk(doc: ReaderDocument, s: ReaderSurface, prefix: string) {
    function trail(path: typeof s.hosts[number]) {
      return prefix + path.map(a => {
        const constraints = a.conditions.map(test => condition(c,a.layout,test));
        if (a.controller) constraints.push(c.ref(a.controller,a.controller.id));
        const marker = badge(c, a.layout);
        return c.ref(a.layout,(marker ? marker + " " : "") + a.layout.id) +
          (constraints.length ? " [" + constraints.join(" · ") + "]" : "");
      }).join(" › ");
    }
    for (const p of [...s.placements,...s.previewOverlays]) {
      const e = p.element;
      const visible = p.visibleInPreview;
      // A replacement has its own content in the figure notice. Do not
      // present a fallback label as the text of that occurrence.
      const label = p.display?.element === e.id ? undefined : displayLabelForElement(e);
      const title = c.ref(e, [badge(c, e), e.id].filter(Boolean).join(" "));
      const reason = p.replacedBy ? c.ref(p.replacedBy,t("置換元","Replaced")) :
        p.display ? c.ref(p.display,t("差し込み","Inserted")) : "";
      const status = !visible ? t("非表示","Hidden") : p.disabledInPreview ? t("表示・無効","Visible · disabled") :
        p.triggers.length ? t("表示・有効","Visible · enabled") : t("表示","Visible");
      const triggers = p.triggers.map(a => {
        const matches = doc.composed.actions.filter(x => x.id === a.actionId);
        const action = matches.length === 1 ? matches[0] : undefined;
        const name = action ? c.ref(action, [badge(c, action), a.actionId].filter(Boolean).join(" ")) : esc(a.actionId);
        const event = a.explicitEvent ? esc(a.explicitEvent) : t("図の動作例 ","Preview ") + esc(a.previewEvent);
        const match = a.fromStateMatches === undefined ? t("開始条件未確定","Start unknown") :
          a.fromStateMatches ? t("開始状態に一致","Start state matches") : t("開始状態外","Outside start states");
        const item = a.label ? esc(a.label) + " · " + (!a.visibleInPreview ? t("非表示","Hidden") :
          a.disabledInPreview ? t("無効","Disabled") : t("有効","Enabled")) + "<br>" : "";
        return item + event + " → " + name + "<br>" + match + a.conditions.map(test => "<br>" + condition(c,e,test)).join("");
      });
      if (typeof e.properties.href === "string") {
        triggers.push(t("リンク先 ", "Link to ") + esc(e.properties.href) + citation(c, e, e.propertyLocations.href?.[0]?.line));
      } else if (e.type === "Link") triggers.push(t("リンク先の指定なし", "No href specified"));
      if (!p.triggers.length && !e.properties.action && (e.type === "Link" || e.type === "Button"))
        triggers.push(t("操作の指定なし", "No action specified"));
      const owner = p.dialog ? c.ref(p.dialog,p.dialog.id) : "";
      const row = [title + (label && label !== e.id ? "<br>" + esc(label) : ""),
        ["<b>" + status + "</b>",reason,...p.conditions.map(x => condition(c,e,x))].filter(Boolean).join("<br>"),
        [trail(p.path),owner].filter(Boolean).join(" › "),triggers.join("<br>")];
      if (s === surface && !p.display && targets.has(e.id + ".error")) fieldTargets.add(row);
      rows.push(row);
    }
    for (const host of readerPartialViews(model,s)) {
      if (!host.visibleInPreview || !host.target) continue;
      const child = model.documents.get(host.file)!;
      walk(child,host.target,trail(host.path) + " › " + esc(host.ref.id) + " (" + esc(host.state?.name ?? "—") + ") › ");
    }
  }
  walk(c.doc,surface,"");
  // Compare only columns shown here. Never reuse drawings, bindings, sample
  // values or branch effects on the basis of matching placement summaries.
  const differences = rows.filter((row,i) => row[3] || fieldTargets.has(row) || !baseline || row.some((value,j) => baseline.rows[i]?.[j] !== value));
  const note = baseline && differences.length !== rows.length ?
    '<p class="meta">' + t("操作と変更箇所を掲載。その他の項目の表示・条件は ","Controls and changes shown. For unchanged appearance and conditions see ") +
      baseline.label + t(" の配置表を参照。","." ) + '</p>' : "";
  const html = note + table([t("項目・定義上の名称や文言","Item / name or text in definition"),t("図の表示・項目の条件","Appearance / own conditions"),
    t("親の配置・条件","Parent path / conditions"),t("操作・開始条件","Trigger / start")],differences,[23,24,26,27]);
  return { html, rows };
}

export function renderFigures(c: HandoffContext) {
  const { doc, t } = c;
  const copy = <T extends Marked>(item: T): T => item.documentRole !== "template" ? item : {
    ...item, documentRole: undefined, properties: { ...item.properties, marker: badge(c, item) }
  };
  const result = { ...doc.composed,
    elements: doc.composed.elements.map(copy), layoutGroups: doc.composed.layoutGroups.map(copy),
    formGroups: doc.composed.formGroups.map(copy), actions: doc.composed.actions.map(copy)
  };
  registerPartialPreviews(result,new Map(c.model.partialsFor(doc.file)),new Map());
  const base = new Map<string | undefined, { rows: string[][]; label: string }>();
  return doc.views.map(({ documentPreview: s },i) => {
    const v = s.view;
    const fig = figureId(c,i);
    const placement = placements(c,s,base.get(v.viewport));
    if (!base.has(v.viewport) && !v.scenario) base.set(v.viewport,{ rows: placement.rows, label: link(fig,figureName(c,i)) });
    const sample = v.scenario ? result.previewScenarios.find(x => x.name === v.title) : undefined;
    const name = [figureName(c,i),result.screen.id,v.viewport,v.stateName,
      v.scenario ? t("表示例 ","Example ") + v.title : t("標準図","Standard view")].filter(Boolean).join(" · ");
    const wire = drawing(renderWireframeFor(result,v.viewport,v.stateName,false,undefined,
      v.modelValues,v.viewValues,v.displayEffects,v.scenarioSamples,v.scenarioRoute,true,true));
    const cases = doc.cases.filter(x => x.scenario === sample).map(x =>
      c.ref(x.reference,x.reference.raw) + " → " + (x.status === "resolved"
        ? c.ref(x.candidates[0],t("処理分岐","Branch")) : t("参照未確定","Unresolved")));
    const data = [...v.scenarioSamples.map(x => c.ref(x,x.elementId + " = " + (x.value ?? t("表","Rows")))),
      ...v.scenarioRoute.map(x => c.ref(x,x.key + " = " + x.value))];
    function scopedRef(value: string) {
      if (!/^(?:L|P)-/u.test(value)) return c.refs(value);
      // A neutral slot is shadowed only by an override for that same slot.
      const slots = result.slotContents.filter(slot => slot.viewport === v.viewport ||
        (!slot.viewport && !result.slotContents.some(other => other.name === slot.name && other.viewport === v.viewport)));
      const layouts = [...result.layoutGroups.filter(g => g.viewport === v.viewport), ...slots.flatMap(slot => slot.layoutGroups)]
        .filter(g => g.id === value);
      return layouts.map(g => c.ref(g, value + (layouts.length > 1 ? " · L" + g.location.line : ""))).join(" / ")
        || esc(value) + " (" + t("この画面幅で未解決","Unresolved in this viewport") + ")";
    }
    function explain(effect: typeof v.displayEffects[number], insertion?: Element) {
      const source = effect.message ?? effect.element ?? effect.partial ?? effect.content;
      const text = insertion ? drawnText(insertion, effect) : [];
      const shown = text.length ? " · " + t("図の文言","Shown ") +
        text.map(part => t("「","“") + esc(part) + t("」","”")).join(" / ") : "";
      return c.ref(effect,t("表示指定","Display instruction")) + " " + scopedRef(effect.target ?? t("重ねて表示","Overlay")) +
        " ← " + scopedRef(source ?? "—") + shown;
    }
    const effects = v.displayEffects.map((effect,index) => {
      // Each targetless command produces its own overlay. A normal placement
      // with the same element ID does not count, nor can an overlay count twice.
      const overlay = !effect.target && effect.element ? wire.overlays.findIndex(x => x.id === effect.element) : -1;
      const insertion = overlay >= 0 ? wire.overlays.splice(overlay,1)[0].node : wire.applied.get(index);
      return explain(effect,insertion) + (!insertion ? ' <span class="warn">' +
        t("図での位置・内容は未確認","Position and content not verified in drawing") + "</span>" : "");
    });
    // An outcome returning to the base state does not apply its effect
    // to every visit to that state. Link to the particular occurrence.
    if (!v.scenario && v.stateName) for (const action of doc.actions) {
      function show(owner: ReaderStep["direct"] | ReaderBranch, step?: ReaderStep) {
        const effect = owner.explicitDisplay?.command;
        if (!effect) return;
        const branch = "outcome" in owner ? (owner as ReaderBranch).outcome : undefined;
        const noDestination = !(branch ?? step?.step)?.to && !owner.transitions.length;
        const startsHere = branch?.from ? branch.from === v.stateName : action.starts.some(start => start.name === v.stateName);
        if (noDestination ? !startsHere : !owner.transitions.some(edge =>
          edge.to === v.stateName && !edge.raw.startsWith("navigate:"))) return;
        effects.push(t("標準図には未適用 ","Not applied to the standard view ") +
          c.ref(branch ?? step!.step, [action.id,step?.step.marker,branch?.result].filter(Boolean).join(" · ")) +
          (noDestination ? t("（遷移指定なし）"," (no transition specified)") : "") + "　" + explain(effect));
      }
      for (const step of action.steps) {
        show(step.direct,step);
        for (const branch of step.branches) show(branch,step);
      }
      for (const branch of action.otherwise) show(branch);
    }
    const others = doc.views.flatMap(({view},j) => i !== j && view.viewport === v.viewport && view.stateName === v.stateName ?
      [link(figureId(c,j),figureName(c,j) + " " + (view.scenario ? view.title : t("標準図","Standard")))] : []);
    const notices = [
      result.screen.template ? t("T· はテンプレートの記号または ID","T· denotes a template marker or ID") : "",
      sample ? c.ref(sample,t("表示例の定義","Example definition")) : "",
      cases.length ? t("起点 ","Origin ") + esc(v.sourceStateId ?? t("未確定","Unknown")) + " · " + cases.join(" / ") : "",
      data.length ? t("表示例の指定値 ","Example inputs ") + data.join(" / ") : "",
      ...effects, ...v.scenarioOverview.map(esc), ...v.scenarioNotes.map(esc)
    ].filter(Boolean);
    return `<h3 id="${fig}">${esc(name)}</h3>` +
      (notices.length ? '<p class="note">' + notices.join("<br>") + "</p>" : "") +
      `<figure class="drawing"><figcaption>${esc(name)} · ${t("枠／項目／操作の記号は下表を参照","Layout, item and action keys below")}</figcaption><div inert>${wire.html}</div></figure>` +
      (others.length ? '<p>' + t("同じ状態 ","Same state ") + others.join(" · ") + "</p>" : "") +
      placement.html + '<p class="back">' + link(c.prefix,t("概要に戻る","Back to overview")) + " · " +
      link(c.prefix + "-actions",t("処理・分岐","Actions and outcomes")) + "</p>";
  }).join("");
}
