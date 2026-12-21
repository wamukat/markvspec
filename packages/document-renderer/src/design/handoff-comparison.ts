import { figureKeys, type FigureKeys } from "./handoff-keys.js";
import {
  elementKindForType, primaryDisplayState,
  type ReaderDocument, type ReaderAncestor, type ReaderPlacement, type ReaderSurface
} from "@markvspec/core";
import { esc, figureId, figureName, link, table, type HandoffContext } from "./handoff-common.js";

import { triggerStart } from "./handoff-evidence.js";

type Row = { heading: string; records: object[]; cells: Map<number,string> };

// Keep source occurrences rather than rendered IDs. The same child can be
// reached via different hosts and the same ID can occur twice in one layout.
function collect(c: HandoffContext, surface: ReaderSurface, index: number, rows: Map<string,Row>) {
  const { t } = c;
  const counts = new Map<string,number>();
  let unknown = false;
  function record(doc: ReaderDocument, keys: FigureKeys, labels: string[], path: ReaderAncestor[], visible: boolean, p?: ReaderPlacement, mapping?: string) {
    const tail = path.at(-1);
    const owners = path.flatMap(a => a.controller ? [a.controller,a.layout] : [a.layout]);
    if (p?.dialog) owners.push(p.dialog);
    if (p) owners.push(p.element);
    const key = JSON.stringify([owners.map(c.id),path.map(a => a.item?.location.line),p?.item?.location.line]);
    const ordinal = (counts.get(key) ?? 0) + 1;
    counts.set(key,ordinal);
    const id = key + ":" + ordinal;
    let row = rows.get(id);
    if (!row) {
      const name = p?.item?.type === "field" ? p.item.label : p?.element.properties.label;
      const label = typeof name === "string" ? esc(name) : "";
      const refs = [...labels];
      if (p?.dialog) refs.push(c.ref(p.dialog,keys.label(p.dialog)));
      if (p) refs.push(c.ref(p.element,keys.label(p.element,p)));
      const owner = refs.pop()!;
      const trail = refs.join(" › ");
      const heading = [label,owner,trail && '<span class="meta">' + trail + "</span>"].filter(Boolean).join("<br>");
      row = { heading, records: owners, cells: new Map() };
      rows.set(id,row);
    }
    const conditions = path.flatMap(a => [...a.conditions,...a.controllerConditions ?? []]);
    if (p) conditions.push(...p.conditions,...p.panels.flatMap(panel => panel.conditions),...p.menuConditions);
    const parts = [visible ? t("表示","Visible") : t("非表示","Hidden")];
    if (visible && p) {
      const e = p.element;
      const status = p.controlStatus;
      const parents = path.flatMap(a => [
        ...(a.layoutDisabled ? [a.layout.id] : []),
        ...(a.controllerDisabled && a.controller ? [a.controller.id] : [])
      ]);
      if (p.triggers.length || ["action","controlled-panel","choice-control","form-control"].includes(elementKindForType(e.type))) {
        parts.push(p.disabledInPreview ? t("無効","disabled") : t("有効","enabled"));
        if (status.disabled) parts.push(t("自身","own condition"));
        if (parents.length) parts.push((p.disabledInPreview ? t("親 ","parent ") :
          t("親は無効・図の操作には未反映 ","parent disabled separately in drawing ")) + parents.join(" / "));
      }
      function identified(items: { label: string; action?: string }[], i: number) {
        const item = items[i];
        const suffix = [t("項目 ","item ") + (i+1),item.action].filter(Boolean).join(" · ");
        return item.label + " (" + suffix + ")";
      }
      function panelName(label: string) {
        const items = e.type === "Tabs" ? e.tabs : e.accordionItems;
        if (p?.selectedPanelIndex === undefined || items.filter(item => item.label === label).length < 2) return label;
        return identified(items,p.selectedPanelIndex) + t(" が該当。図では同名見出しも強調",
          " matches. Other headings with this label are also highlighted in the drawing");
      }
      if (status.tab) parts.push(t("選択 ","selected ") + panelName(status.tab));
      if (status.accordion) parts.push(t("展開 ","expanded ") + panelName(status.accordion));
      else if (e.type === "Accordion") parts.push(t("折りたたみ","collapsed"));
      if (e.type === "Disclosure" || e.type === "ActionMenu")
        parts.push(status.open ? t("展開","open") : t("閉じる","closed"));
      for (const i of p.disabledMenuIndexes) parts.push(identified(e.actionMenuItems,i) + t(" 無効"," disabled"));
    } else if (visible && tail) {
      if (tail.layoutDisabled) parts.push(t("無効","disabled"));
      if (tail.controllerDisabled && tail.controller) parts.push(t("制御元が無効 ","disabled controller ") + tail.controller.id);
      if (tail.conditions.some(x => x.key === "selected when" && x.matched)) parts.push(t("選択","selected"));
      if (tail.conditions.some(x => x.key === "active when" && x.matched)) parts.push(t("アクティブ","active"));
      if (mapping) parts.push(mapping);
    }
    if (conditions.some(x => x.unevaluated)) {
      parts.push(t("未評価あり","not evaluated in full"));
      unknown = true;
    }
    const lines = [esc(parts.join(" · "))];
    if (p) {
      for (const trigger of p.triggers) {
        const { name, match } = triggerStart(c,doc,trigger,keys.prefix);
        const item = trigger.label ? esc(trigger.label) + " · " + (!visible || !trigger.visibleInPreview
          ? t("非表示","Hidden") : trigger.disabledInPreview ? t("無効","disabled") : t("有効","enabled")) + " · " : "";
        lines.push(item + name + " · " + match);
      }
      const e = p.element;
      if (typeof e.properties.href === "string") lines.push(t("リンク先 ","Link to ") + esc(e.properties.href));
      if (!p.triggers.length && !e.properties.action && (e.type === "Button" || e.type === "Link"))
        lines.push(t("操作の指定なし","No action specified"));
    }
    row.cells.set(index,lines.join("<br>"));
  }

  function walk(doc: ReaderDocument, s: ReaderSurface, prefix: ReaderAncestor[], shown: boolean, keys: FigureKeys, trail: string[]) {
    function labels(path: ReaderAncestor[]) {
      return trail.concat(path.flatMap(a => [
        ...(a.controller ? [c.ref(a.controller,keys.label(a.controller))] : []),
        c.ref(a.layout,keys.label(a.layout,a))
      ]));
    }
    for (const local of s.layoutPaths) {
      const last = local.at(-1)!;
      const path = [...prefix,...local];
      const child = keys.children.get(local);
      const host = child?.host;
      if (last.conditions.length || last.controller || host) {
        const mapping = host && [child!.keys.prefix + " " + host.ref.id,host.state?.name].filter(Boolean).join(" → ");
        record(doc,keys,labels(local),path,shown && last.visibleInPreview,undefined,mapping);
      }
      if (child && host?.target) walk(c.model.documents.get(host.file)!,host.target,path,shown && host.visibleInPreview,
        child.keys,[...labels(local),child.keys.prefix + " " + esc(host.ref.id)]);
    }
    for (const p of [...s.placements,...s.previewOverlays])
      record(doc,keys,labels(p.path),[...prefix,...p.path],shown && p.visibleInPreview,p);
  }
  walk(c.doc,surface,[],true,figureKeys(c,surface),[]);
  return unknown;
}

export function comparison(c: HandoffContext) {
  const { t, doc, prefix } = c;
  const initial = primaryDisplayState(doc.composed);
  const widths = new Map<string,number[]>();
  doc.views.forEach(({ view },i) => {
    if (view.scenario || !view.stateName || doc.composed.states.some(x => x.name === view.stateName && x.preInitial)) return;
    const width = view.viewport || t("共通","Default");
    const group = widths.get(width) ?? [];
    group.push(i);
    widths.set(width,group);
  });
  if (![...widths.values()].some(indices => indices.length > 1)) return { html: "", link: "" };
  const title = t("状態比較表","State comparison");
  const parts = ['<h3 id="' + prefix + '-comparison">' + title + '</h3>'];
  parts.push('<p class="meta">' + t("標準図で表示や有効・無効、処理の開始状態との一致が変わる配置を示します。有効でも開始状態外の場合があります。一致しても実行は保証されません。★ は初期表示。未評価の条件によって実際の結果は変わり得ます。別の幅にしかない項目は省きます。",
    "Only changes in appearance, control status or start state match across standard views are shown. An enabled control may be outside its action’s start states. A match does not guarantee execution. ★ marks the initial view. Unevaluated conditions may change the outcome. Items exclusive to other viewports are omitted.") + '</p>');
  for (const [width,indices] of widths) {
    const target = prefix + "-comparison-" + indices[0];
    parts.push('<h4 id="' + target + '">' + esc(width) + '</h4>');
    if (indices.length < 2) {
      parts.push('<p>' + t("比較対象なし（標準状態が1つ）","No comparison available (one standard state)") + '</p>');
      continue;
    }
    const map = new Map<string,Row>();
    const unknown = indices.map(i => collect(c,doc.views[i].documentPreview,i,map)).some(Boolean);
    const cell = (row: Row,i: number) => row.cells.get(i) ?? t("未配置","Not placed");
    const rows = [...map.values()].filter(row => new Set(indices.map(i => cell(row,i))).size > 1);
    const copies = new Map<string,Row[]>();
    for (const row of rows) {
      const group = copies.get(row.heading) ?? [];
      group.push(row);
      copies.set(row.heading,group);
    }
    for (const group of copies.values()) if (group.length > 1) {
      group.forEach((row,i) => { row.heading += " · " + t("配置 ","placement ") + (i+1); });
    }
    const name = (i: number) => {
      const state = doc.views[i].view.stateName!;
      return (state === initial?.name ? "★ " : "") + state;
    };
    if (unknown) parts.push('<p class="warn">' + t("未評価の条件があります。各図の配置と条件を確認してください。",
      "Some conditions were not evaluated. Check the placement details in each figure.") + '</p>');
    if (!rows.length) {
      const result = unknown
        ? t("比較した項目に差は見られませんが、未評価の条件による違いは判断できません。",
          "The compared properties show no differences. The effects of unevaluated conditions are unknown.")
        : t("標準図の表示状態、有効・無効、開始状態との一致に差はありません。",
          "No differences in visibility, enabled status or start state matches in these standard views.");
      parts.push('<p>' + result + " " + indices.map(i =>
        link(figureId(c,i),name(i) + " · " + figureName(c,i))).join("　") + '</p>');
      continue;
    }
    const back = link(target,prefix.toUpperCase() + " · " + width + " · " + t("状態比較表","State comparison"));
    for (const row of rows) for (const record of row.records) c.addUse(record,back);
    // Repeat the initial column so each printed group stands on its own.
    for (let start = 1; start < indices.length; start += 2) {
      const group = [indices[0],...indices.slice(start,start+2)];
      const label = t("項目・親の経路","Item / parent path");
      const headers = group.map(i => name(i) + " · " + figureName(c,i));
      parts.push('<p class="meta">' + group.map((i,j) => link(figureId(c,i),headers[j])).join("　") + '</p>',
        table([label,...headers],rows.map(row => [row.heading,...group.map(i => cell(row,i))]),
          group.length === 2 ? [40,30,30] : [34,22,22,22]));
    }
  }
  return { html: parts.join(""), link: link(prefix + "-comparison",title) };
}
