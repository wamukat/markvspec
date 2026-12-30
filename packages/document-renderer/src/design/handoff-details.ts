import { renderFieldValidationReferences, validationRunBadge } from "../field-validation-trace.js";
import { proseTables } from "./handoff-prose.js";
import type { ReaderSourceLine } from "@markvspec/core";
import { buildBusinessRuleTrace, buildFieldValidationTrace, displayReferences, messagesForLocale } from "@markvspec/core/browser";
import { renderBusinessRuleTrace, ruleTraceLabel } from "../business-rule-trace.js";
import { type HandoffContext, esc, link, table } from "./handoff-common.js";

const sectionNames: Record<string, string> = {
  States: "状態", Layout: "配置", Slot: "差し込み内容", Slots: "差し込み枠",
  Elements: "画面項目", Events: "イベント", "Form Groups": "フォーム",
  "Entry Points": "画面への入口", "Screen Data": "画面データ",
  "View Context": "表示データ", "View Contexts": "表示データ",
  "View Context Samples": "表示データの例", "Preview Scenarios": "表示例の条件",
  Validations: "入力検証", "Field Validations": "項目の検証",
  "Cross-field Validations": "項目間の検証", "Business Rules": "業務規則",
  "Error Codes": "エラーコード", "History Fields": "履歴の項目", History: "変更履歴",
  Notes: "補足", "Open Questions": "未決事項"
};
const attributes: Record<string, string> = {
  locale: "言語", template: "テンプレート", "default-state": "既定の状態",
  id: "識別子", type: "種別", title: "名称", marker: "記号", level: "階層", gap: "間隔",
  align: "整列", width: "幅", columns: "列", rows: "行", target: "対象", options: "選択肢",
  required: "必須", label: "表示名", text: "文言", value: "値", action: "操作", state: "状態",
  states: "状態の対応", variant: "優先度", tone: "意味", "initial value": "初期値",
  placeholder: "入力例", "visible when": "表示条件", "hidden when": "非表示条件",
  "disabled when": "無効条件", "required when": "必須条件", "open when": "開く条件",
  "active when": "選択状態の条件", "action event": "操作イベント", "business rule": "業務規則",
  description: "説明", message: "文言", messages: "文言", fields: "項目", inputs: "入力",
  submit: "送信", check: "判定", validation: "検証", constraints: "制約", format: "書式",
  display: "表示方法", cases: "適用分岐", before: "表示順の指定先（この前に表示）",
  samples: "表示例の値", sample: "例", partial: "部分画面", params: "引数", slot: "差し込み枠",
  source: "取得元", scope: "適用範囲", min: "最小", max: "最大", "on missing": "欠落時",
  "on blank": "空白時", author: "作成者", date: "日付", version: "版", route: "経路",
  href: "リンク先", overlay: "重ねる範囲", panel: "パネル", model: "モデル", view: "表示データ"
};
const kinds: Record<string, string> = {
  stack: "縦積み", row: "横並び", grid: "グリッド", Heading: "見出し", Input: "入力欄",
  Button: "ボタン", Text: "テキスト", Select: "選択欄", Banner: "バナー", Link: "リンク",
  Checkbox: "チェックボックス", Radio: "ラジオボタン", Paragraph: "段落", Dialog: "ダイアログ",
  Table: "表", Badge: "バッジ", Spinner: "処理中表示", Toast: "トースト", Image: "画像",
  Textarea: "複数行入力欄", List: "一覧"
};

function translated(c: HandoffContext, dictionary: Record<string, string>, key: string) {
  return Object.hasOwn(dictionary, key) ? c.t(dictionary[key], key) : key;
}

// Follow resolved paths, including paths through a template. A layout ID can
// occur in several viewports and is never sufficient to address its definition.
function parentLinks(c: HandoffContext) {
  const byLine = new Map<number, Set<string>>();
  for (const doc of c.model.documents.values()) {
    for (const view of doc.views) {
      for (const placement of [...view.placements, ...view.previewOverlays]) {
        const origin = c.model.origin(placement.element);
        if (origin?.file !== c.doc.file || !placement.path.length) continue;
        const at = origin.occurrence.line;
        const parents = byLine.get(at) ?? new Set<string>();
        const path = placement.path.map(({ layout }) => c.ref(layout, layout.id));
        parents.add([esc(view.view.viewport), ...path].filter(Boolean).join(" › "));
        byLine.set(at, parents);
      }
    }
  }
  return byLine;
}

export function definitionDetails(c: HandoffContext): string {
  const { doc, t } = c;
  const spec = doc.definition;
  const { lines } = doc.source;
  const traces = buildBusinessRuleTrace(spec);
  const fieldValidationTrace = buildFieldValidationTrace(spec);
  const validationByLine = new Map(spec.validations.map(validation => [validation.location.line, validation]));
  const messages = messagesForLocale(t("ja", "en"));
  const ruleByLine = new Map(spec.rules.map(rule => [rule.location.line, rule]));
  const ruleOrderLines = new Set(spec.rules.flatMap(rule => rule.firstViolation
    ? (rule.propertyLocations["first violation"] ?? []).map(location => location.line) : []));
  const layoutScopes = [spec.layoutGroups, ...spec.slotContents.map(slot => slot.layoutGroups)];
  const layouts = layoutScopes.flat();
  const declarations = new Map<number, object>();
  for (const group of [layouts, spec.elements, spec.formGroups, spec.validations, spec.rules,
    spec.errorCodes, spec.slotDefinitions, spec.slotContents, spec.previewScenarios,
    spec.viewContexts, spec.viewContextSamples, spec.historyEntries, spec.historyFields,
    spec.screenData ?? [], spec.entryPoints ?? []]) {
    for (const item of group) declarations.set("location" in item ? item.location.line : item.line, item);
  }
  const historyProperties = new Map(spec.historyFields.flatMap(field =>
    (field.propertyLines ?? []).map(line => [line, field] as const)));
  const states = new Map(spec.states.map(state => [state.location.line, state]));
  const elements = new Map(spec.elements.map(element => [element.location.line, element]));
  const layoutItems = new Map(layoutScopes.flatMap(scope => scope.flatMap(layout =>
    layout.items.map(item => [item.location.line, { layout, item, scope }] as const))));
  const scenarioCases = new Map(doc.cases.map(entry => [entry.reference.location.line, entry]));
  const parents = parentLinks(c);
  const extensions = new Map<number, string>();
  for (const diagnostic of spec.diagnostics) {
    if (diagnostic.line === undefined) continue;
    if (diagnostic.message.startsWith("Unknown structured item in ")) {
      extensions.set(diagnostic.line, t("未対応の指定（原文のみ）", "Unsupported setting (source only)"));
    } else if (diagnostic.message.startsWith("Extension item in ")) {
      extensions.set(diagnostic.line, t("拡張項目（値を保持）", "Extension field (value retained)"));
    }
  }
  const metadata = new Map(Object.entries(spec.screen.frontMatter).map(([key, value]) => [key + ": " + value, { key, value }]));
  const html: string[] = [];
  const rows: string[][] = [];
  let open = false;
  let title = t("文書情報", "Document information");
  function flush() {
    if (!rows.length) return;
    html.push(table([t("項目", "Field"), t("内容と参照先", "Details and references"), t("原文行", "Line")],
      rows.splice(0), [24, 64, 12]));
  }
  function uses(record: object | undefined) {
    const links = record && c.uses(record);
    return links ? '<div class="meta">' + t("利用箇所", "Used in") + "　" + links + "</div>" : "";
  }
  function anchor(line: number) {
    return '<span id="' + c.line(line) + '"></span>';
  }
  function sectionLabel(value: string) {
    const base = value.split(":")[0];
    return translated(c, sectionNames, base) + value.slice(base.length);
  }
  function attributeLabel(key: string, line: number) {
    return key === "first violation" && ruleOrderLines.has(line)
      ? t(messages.businessRuleOrder, key) : translated(c, attributes, key);
  }
  function valueOf(row: ReaderSourceLine) {
    const text = row.value ?? row.raw;
    const reference = scenarioCases.get(row.line);
    if (reference) {
      const links = reference.candidates.map(candidate => c.ref(candidate, t("分岐", "Case") + " · " + candidate.location?.line));
      const warning = reference.status === "ambiguous" ? t("候補が複数あります", "Ambiguous case")
        : reference.status === "missing" ? t("未定義", "Undefined") : "";
      return [esc(text), warning, ...links].filter(Boolean).join(" · ");
    }
    const entry = layoutItems.get(row.line);
    if (entry) {
      const { item, layout, scope } = entry;
      if (item.type === "contains") {
        const targets = scope.filter(x => x.viewport === layout.viewport && x.id === item.targetId);
        if (targets.length) return targets.map(x => c.ref(x, x.id)).join(" / ");
      }
      if (item.type === "flag" && layout.kind === item.value) return esc(translated(c, kinds, text));
    }
    if (row.sectionKind === "Unknown") return esc(text);
    if (row.key === "state" || row.key?.endsWith(" when")) {
      const state = spec.states.find(s => s.name === text);
      if (state) return c.ref(state, text);
    }
    return c.refs(text);
  }

  html.push('<h3>' + title + ' <span class="meta">' + esc(doc.file) + '</span></h3>');
  const grids = proseTables(c, false, historyProperties);
  // The occurrence inventory preserves repeated properties, custom sections
  // and prose that have no equivalent in the normalized definition.
  for (let index = 0; index < lines.length; index++) {
    const row = lines[index];
    if (row.kind === "comment" || row.kind === "blank") continue;
    if (row.sectionKind === "Actions") {
      if (spec.actions.length) continue; // Local actions have their own section.
      if (row.kind === "heading" && row.depth === 2) {
        // Retain the source destination without promoting an empty section.
        flush();
        html.push(anchor(row.line));
        continue;
      }
    }
    const at = row.line;
    const label = row.value ?? row.raw;
    const definition = declarations.get(at);
    // History field properties can be plain continuation lines or nested bullets.
    // Keep the declaring key visible even when printing splits the table.
    const historyField = historyProperties.get(at);
    if (historyField) {
      rows.push([anchor(at) + c.ref(historyField, historyField.key), esc(row.raw.trim()), String(at)]);
      continue;
    }
    if (row.kind === "heading" && (row.depth ?? 0) <= 3) {
      flush();
      const section = row.depth === 2;
      const heading = section ? "h3" : "h4";
      if (section) title = sectionLabel(label);
      const questions = section && !open && (label === "Open Questions" || label === "未決事項");
      if (questions) open = true;
      const element = elements.get(at);
      const type = element && translated(c, kinds, element.type);
      const name = section ? title : element && type !== element.type ? label + "（" + type + "）" : label;
      const path = parents.get(at);
      html.push('<' + heading + ' id="' + c.line(at) + '">' +
        (questions ? '<span id="' + c.prefix + '-open"></span>' : "") + esc(name) +
        ' <span class="meta">' + c.source({ line: at }) + '</span></' + heading + '>');
      if (element && !path) html.push('<p class="meta">' + t("図で親の配置を確認できません。", "No parent layout found in the figures.") + "</p>");
      if (path) html.push('<p class="note">' + t("親の配置と条件", "Parent layouts and conditions") +
        "　" + [...path].join("<br>") + "</p>");
      const links = uses(definition);
      if (links) html.push(links);
      const validation = validationByLine.get(at);
      if (validation) {
        html.push('<p>' + validationRunBadge(validation, key => messages[key]) + '</p>');
        html.push(renderFieldValidationReferences(fieldValidationTrace.byValidation.get(validation), key => messages[key],
          ({ reference }, name) => link(c.line(reference.line), name)));
      }
      const rule = ruleByLine.get(at);
      if (rule) html.push(renderBusinessRuleTrace(rule, traces.get(rule), {
        label: key => messages[key],
        insideRule: true,
        rule: target => c.ref(target, ruleTraceLabel(target)),
        ruleSource: (_, line) => link(c.line(line), "L" + line),
        action: (action, name) => c.ref(action, name),
        step: (_, step, name) => c.ref(step, name),
        actionSource: (_, line) => link(c.line(line), "L" + line),
        table
      }));
      continue;
    }
    if (row.kind === "frontMatter") {
      // Only promote exact, already parsed scalar declarations. Keep the
      // complete spelling and indentation of compound YAML in source order.
      const field = metadata.get(row.raw);
      const delimiter = at === 1 || lines[index + 1]?.kind !== "frontMatter";
      if (delimiter && row.raw === "---") {
        flush();
        html.push(anchor(at));
      } else if (field) {
        rows.push([anchor(at) + esc(translated(c, attributes, field.key)), esc(field.value), String(at)]);
      } else {
        rows.push([anchor(at) + t("原文", "Source"), '<span style="white-space:pre-wrap">' + esc(row.raw) + '</span>', String(at)]);
      }
      continue;
    }
    if (row.kind === "prose" || row.kind === "code" || row.kind === "unknown") {
      flush();
      const grid = grids.get(index);
      if (grid) {
        html.push(grid.html);
        index += grid.count - 1;
        continue;
      }
      const block = [row];
      while (lines[index + 1]?.kind === row.kind && lines[index + 1].line <= row.endLine && !historyProperties.has(lines[index + 1].line)) {
        if (grids.has(index + 1)) break;
        block.push(lines[++index]);
      }
      const tag = row.kind === "code" ? "pre" : "p";
      html.push('<' + tag + ' style="white-space:pre-wrap">' +
        block.map(line => anchor(line.line) + esc(line.raw)).join("\n") + '</' + tag + '>');
      continue;
    }
    const state = states.get(at);
    let field = "";
    let value = "";
    if (state) {
      field = state.preInitial ? t("初期表示前", "Before initial display")
        : state.initial ? t("初期", "Initial") : t("状態", "State");
      value = [esc(state.name), c.figures(state.name), uses(state)].filter(Boolean).join("　");
    } else if (row.kind === "heading") {
      field = esc(title);
      value = "<strong>" + esc(label === "Items" ? t("配置順", "Placement order") : label) + "</strong>";
    } else {
      const parent = row.parentLine ? lines[row.parentLine - 1] : undefined;
      const key = row.key ?? (parent?.kind === "heading" && parent.value === "Items" ? t("配置", "Placement") : "");
      const literal = row.sectionKind === "Unknown" || row.sectionKind === "ViewContextSamples" ||
        row.sectionKind === "History" || row.sectionKind === "States" || row.sectionKind === "Events" ||
        parent?.key === "route" || parent?.key === "states" || parent?.key === "samples" || parent?.key === "rows";
      field = literal ? c.refs(key) : esc(attributeLabel(key, at));
      value = valueOf(row);
      if (!field && !parent?.key) field = "•";
      if (parent?.key) {
        const name = row.sectionKind === "Unknown" ? parent.key : attributeLabel(parent.key, parent.line);
        field = [esc(name), field].filter(Boolean).join(" › ");
      }
      if (!value && row.endLine === at) value = t("空値", "Empty value");
    }
    const extension = extensions.get(at);
    if (extension) value += ' <span class="note">' + esc(extension) + '</span>';
    rows.push([anchor(at) + field, value + uses(definition), String(at)]);
  }
  flush();
  const references = displayReferences(spec);
  if (references.length) {
    html.push("<h3>" + t("表示式の評価（既定値）", "Display expressions with defaults") + "</h3>");
    html.push(table([t("項目", "Field"), t("式", "Expression"), t("評価結果と根拠", "Value and source")],
      references.map(({ id, property, expression, result, origin }) => [
        c.refs(id + "." + property), esc(expression),
        result.status === "known" ? esc(result.value === "" ? t("空文字", "Empty string") : String(result.value)) +
          (origin ? " (" + esc(origin) + ")" : "") : t("未評価", "Not evaluated") + " · " + esc(result.reason)
      ])));
  }
  return html.join("");
}
