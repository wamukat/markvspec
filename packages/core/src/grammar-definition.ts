import type { MarkVSpecDiagnosticSeverity } from "./types.js";

export type GrammarItemClassification = "canonical" | "represented-extension" | "non-canonical" | "unsupported";

export interface GrammarStructuredItemDefinition {
  key: string;
  classification: GrammarItemClassification;
  represented: boolean;
  diagnosticSeverity?: MarkVSpecDiagnosticSeverity;
  description: {
    en: string;
    ja: string;
  };
}

export type GrammarStructuredItemContext =
  | "action.top-level"
  | "action.process-detail"
  | "action.process-syntax"
  | "element.common-property"
  | "layout.metadata"
  | "slot.definition"
  | "form-group.property"
  | "view-context.property"
  | "view-context-sample.property"
  | "preview-scenario.property"
  | "preview-scenario.route-property"
  | "preview-scenario.sample-property"
  | "validation.property"
  | "business-rule.property"
  | "error-code.property"
  | "element.tab-item.property"
  | "element.accordion-item.property"
  | "element.action-menu-item.property"
  | "element.display-value-property"
  | "element.display-value-metadata"
  | "history-field.property"
  | "history-entry.property";

export interface GrammarStructuredItemQueryResult extends GrammarStructuredItemDefinition {
  context: GrammarStructuredItemContext;
  known: boolean;
}

export interface GrammarHardCodeInventoryEntry {
  source: string;
  owner: string;
  targetTicket: number;
  scope: string;
  note: string;
}

export interface GrammarSectionDefinition {
  kind: GrammarSectionKind;
  title: string;
  order: number;
  heading: {
    pattern: string;
    en: string;
    ja: string;
  };
}

export type GrammarSectionKind =
  | "States"
  | "Layout"
  | "Slot"
  | "Slots"
  | "Elements"
  | "FormGroups"
  | "Events"
  | "EntryPoints"
  | "Actions"
  | "ScreenData"
  | "ViewContext"
  | "ViewContextSamples"
  | "PreviewScenarios"
  | "Validations"
  | "FieldValidations"
  | "CrossFieldValidations"
  | "BusinessRules"
  | "ErrorCodes"
  | "HistoryFields"
  | "History";

export const grammarSectionDefinitions = [
  section("States", "States", 1, "\"States\""),
  section("Layout", "Layout", 2, "\"Layout\" | \"Layout:\" viewport"),
  section("Slot", "Slot", 2, "\"Slot:\" slot_name [\":\" viewport]"),
  section("Slots", "Slots", 3, "\"Slots\""),
  section("Elements", "Elements", 4, "\"Elements\""),
  section("FormGroups", "Form Groups", 5, "\"Form Groups\""),
  section("EntryPoints", "Entry Points", 6, "\"Entry Points\""),
  section("Events", "Events", 6, "\"Events\""),
  section("Actions", "Actions", 7, "\"Actions\""),
  section("ScreenData", "Screen Data", 8, "\"Screen Data\""),
  section("ViewContext", "View Context", 9, "\"View Context\""),
  section("ViewContextSamples", "View Context Samples", 10, "\"View Context Samples\""),
  section("PreviewScenarios", "Preview Scenarios", 11, "\"Preview Scenarios\""),
  section("FieldValidations", "Field Validations", 12, "\"Field Validations\""),
  section("CrossFieldValidations", "Cross-field Validations", 13, "\"Cross-field Validations\""),
  section("Validations", "Validations", 14, "\"Validations\""),
  section("BusinessRules", "Business Rules", 15, "\"Business Rules\""),
  section("ErrorCodes", "Error Codes", 16, "\"Error Codes\""),
  section("HistoryFields", "History Fields", 17, "\"History Fields\""),
  section("History", "History", 18, "\"History\"")
] as const satisfies readonly GrammarSectionDefinition[];

export const grammarSectionOrderText = "States, Layout:<viewport>/Slot:<name>, Slots, Elements, Form Groups, Entry Points, Events, Actions, Screen Data, View Context, View Context Samples, Preview Scenarios, Field Validations, Cross-field Validations, Validations, Business Rules, Error Codes, History Fields, History";

export const actionTopLevelItemDefinitions = [
  item("#### Data", "canonical", true, "Screen data declarations.", "画面データ宣言。"),
  item("#### From", "canonical", true, "Action source states subsection.", "操作を開始できる状態。"),
  item("#### Pn: Process", "canonical", true, "Marked process step subsection.", "マーカー付きの工程。"),
  item("#### Otherwise", "canonical", true, "Fallback outcome subsection.", "どの分岐にも当てはまらない場合の結果。"),
  item("Triggered", "non-canonical", false, "Legacy trigger wrapper. Use Element action or Events.", "操作のきっかけをまとめる旧記法。要素の `action` または `Events` を使います。")
] as const satisfies readonly GrammarStructuredItemDefinition[];

export const actionProcessDetailItemDefinitions = [
  item("request", "canonical", true, "HTTP request block.", "HTTP リクエストの内容。"),
  item("receive", "canonical", true, "External result block.", "外部から受け取る結果。"),
  item("sync", "canonical", true, "Synchronous service or calculation detail.", "同期処理で行うサービス呼び出しや計算。"),
  item("server", "canonical", true, "Server-side service call detail. HTTP method/path belongs under request.", "サーバー側のサービス呼び出し。HTTP メソッドとパスは `request` に書きます。"),
  item("response", "canonical", true, "Response classification detail.", "応答の分類。"),
  item("validation", "canonical", true, "Validation process detail.", "検証の内容。"),
  item("when", "canonical", true, "Process guard.", "工程を実行する条件。"),
  item("skip when", "canonical", true, "Skip guard.", "工程を飛ばす条件。"),
  item("parallel", "canonical", true, "Parallel process group.", "並列に実行する工程のグループ。"),
  item("resolve", "canonical", true, "Resolve process group.", "並列処理の結果を集約するグループ。"),
  item("case", "canonical", true, "Process result branch.", "工程の結果による分岐。"),
  item("state", "canonical", true, "Immediate state transition effect.", "直ちに切り替える状態。"),
  item("navigate", "canonical", true, "Immediate navigation effect.", "直ちに移動する画面。"),
  item("display", "canonical", true, "Display effect block.", "表示先と表示する内容。"),
  item("update", "canonical", true, "Partial update effect block.", "部分更新の内容。"),
  item("model", "canonical", true, "Structured model side effect.", "画面データの変更。"),
  item("view", "canonical", true, "Structured view side effect.", "表示用の値の変更。"),
  item("stop", "canonical", true, "Process case flow directive.", "分岐後の処理の進め方。"),
  ...["save", "restore", "consume", "discard"].map(key => item(key, "canonical", true, "Case transfer.", "ケース別データ受渡し。")),
  item("send when", "canonical", true, "Guard one request parameter.", "送信項目単位の条件。"),
  item("after initial display", "canonical", true, "Start an action once after initial display.", "初回表示後に一度だけ後続を起動。"),
  item("continue", "canonical", true, "Process case flow directive.", "分岐後の処理の進め方。"),
  item("Effects", "non-canonical", false, "Legacy effect wrapper.", "処理の結果をまとめる旧記法。"),
  item("input", "non-canonical", false, "Old process wrapper label.", "工程の項目をまとめる旧記法。"),
  item("inputs", "non-canonical", false, "Old process wrapper label.", "工程の項目をまとめる旧記法。"),
  item("condition", "non-canonical", false, "Old process wrapper label.", "工程の項目をまとめる旧記法。"),
  item("conditions", "non-canonical", false, "Old process wrapper label.", "工程の項目をまとめる旧記法。"),
  item("cases", "non-canonical", false, "Old process wrapper label.", "工程の項目をまとめる旧記法。")
] as const satisfies readonly GrammarStructuredItemDefinition[];

export const processDetailBlockKeys = new Set(["request", "server", "sync", "response", "validation"]);
export const processSyntaxOnlyBlockKeys = new Set(["content", "display", "input", "params", "receive", "result", "update"]);
export const nonCanonicalProcessBlockKeys = new Set(
  actionProcessDetailItemDefinitions
    .filter((definition) => definition.classification === "non-canonical")
    .map((definition) => normalizeGrammarKey(definition.key))
);

export const commonElementPropertyKeys = [
  "marker",
  "label",
  "label src",
  "placeholder src",
  "description",
  "help",
  "help src",
  "hint",
  "message",
  "message src",
  "sample",
  "source",
  "purpose",
  "text",
  "value",
  "src",
  "format",
  "initial value",
  "required",
  "readonly",
  "optional",
  "visible when",
  "hidden when",
  "disabled when",
  "variant",
  "tone",
  "validation",
  "input rule",
  "error text",
  "action",
  "action event"
] as const;

export const layoutGroupMetadataPropertyKeys = [
  "active when",
  "align",
  "columns",
  "description",
  "disabled when",
  "enabled when",
  "gap",
  "hidden when",
  "justify",
  "marker",
  "overlay",
  "partial",
  "purpose",
  "selected when",
  "variant",
  "visible when",
  "wrap",
] as const;

export const slotDefinitionPropertyKeys = ["required", "default", "purpose", "description"] as const;

export const grammarStructuredItemDefinitionsByContext: Partial<Record<GrammarStructuredItemContext, readonly GrammarStructuredItemDefinition[]>> = {
  "action.top-level": actionTopLevelItemDefinitions,
  "action.process-detail": actionProcessDetailItemDefinitions,
  "action.process-syntax": canonicalItems(
    ["content", "display", "input", "params", "receive", "result", "update"],
    "Action process syntax-only block label.",
    "Action process syntax-only block label。"
  ),
  "element.common-property": commonElementPropertyKeys.map((key) =>
    item(key, "canonical", true, "Common element property.", "要素に共通する属性。")
  ),
  "layout.metadata": layoutGroupMetadataPropertyKeys.map((key) =>
    key === "wrap"
      ? item(key, "canonical", true, "Allows row items to wrap onto a new line. Accepts true or false and defaults to true.", "row の項目を次の行に折り返すか指定します。true または false を指定でき、既定値は true です。")
      : item(key, "canonical", true, "Layout group metadata property.", "Layout group metadata property。")
  ),
  "slot.definition": slotDefinitionPropertyKeys.map((key) =>
    item(key, "canonical", true, "Slot definition property.", "Slot definition property。")
  ),
  "form-group.property": canonicalItems(
    ["marker", "description", "purpose", "fields", "submit"],
    "Form Group property.",
    "フォームグループの属性。"
  ),
  "view-context.property": canonicalItems(
    ["type", "values"],
    "View Context property.",
    "表示用の値の属性。"
  ),
  "view-context-sample.property": [
    item("view context key", "represented-extension", true, "Sample value keyed by View Context definition.", "`View Context` で宣言した名前をキーとするサンプル値。")
  ],
  "preview-scenario.property": canonicalItems(
    ["state", "model", "view", "route", "samples", "before", "cases"],
    "Preview Scenario property.",
    "表示シナリオの属性。"
  ),
  "preview-scenario.route-property": [
    item("route parameter key", "represented-extension", true, "Route sample value keyed by screen route parameters.", "画面のルートパラメーター名をキーとするサンプル値。")
  ],
  "preview-scenario.sample-property": [
    item("element id", "represented-extension", true, "Sample value keyed by Element id.", "要素 ID をキーとするサンプル値。"),
    item("source row key", "represented-extension", true, "Sample row value keyed by source data columns.", "元データの列名をキーとするサンプル行の値。")
  ],
  "validation.property": canonicalItems(
    ["marker", "description", "target", "scope", "run", "inputs", "rules", "constraints", "check", "when", "message", "messages", "error code"],
    "Validation property.",
    "検証の属性。"
  ),
  "business-rule.property": canonicalItems(
    ["marker", "description", "when", "effect", "message", "messages", "appliesTo", "priority"],
    "Business Rule property.",
    "業務規則の属性。"
  ),
  "error-code.property": canonicalItems(
    ["marker", "business rule", "target", "message", "display", "tone", "description"],
    "Error Code property.",
    "エラーコードの属性。"
  ),
  "element.tab-item.property": canonicalItems(
    ["panel", "action", "active when"],
    "Tabs item property.",
    "タブごとの属性。"
  ),
  "element.accordion-item.property": canonicalItems(
    ["panel", "action", "open when"],
    "Accordion item property.",
    "折りたたみ項目ごとの属性。"
  ),
  "element.action-menu-item.property": canonicalItems(
    ["action", "tone", "disabled when"],
    "ActionMenu item property.",
    "操作メニューの項目ごとの属性。"
  ),
  "element.display-value-property": canonicalItems(
    ["value", "label", "placeholder", "text", "message", "hint", "href", "src", "alt"],
    "Display value property.",
    "表示する値の属性。"
  ),
  "element.display-value-metadata": canonicalItems(
    ["kind", "source", "format"],
    "Display value metadata property.",
    "表示する値の種類・取得元・書式。"
  ),
  "history-field.property": canonicalItems(
    ["label", "required", "type"],
    "History Field property.",
    "履歴に記録する項目の属性。"
  ),
  "history-entry.property": [
    item("field key", "represented-extension", true, "History entry metadata keyed by History Fields.", "`History Fields` で定義した項目に記録する値。")
  ]
};

export const grammarDefinitionHardCodeInventory: readonly GrammarHardCodeInventoryEntry[] = [];

export function normalizeGrammarKey(value: string): string {
  return value.trim().replace(/:$/, "").trim().toLowerCase();
}

export function grammarSectionForTitle(title: string): { kind: GrammarSectionKind; viewport?: string; slotName?: string } | undefined {
  const layout = /^Layout:\s*(.*?)\s*$/u.exec(title);
  if (layout) {
    return { kind: "Layout", viewport: layout[1].trim() };
  }

  const slot = /^Slot:\s*([^:]*?)(?:\s*:\s*(.*?))?\s*$/u.exec(title);
  if (slot) {
    const slotName = slot[1].trim();
    const viewport = slot[2]?.trim();
    return {
      kind: "Slot",
      slotName,
      ...(viewport ? { viewport } : {})
    };
  }

  const definition = grammarSectionDefinitions.find((candidate) => candidate.title === title);
  if (!definition && title === "履歴フィールド") {
    return { kind: "HistoryFields" };
  }
  return definition ? { kind: definition.kind } : undefined;
}

export function grammarSectionOrderRank(kind: string): number {
  return grammarSectionDefinitions.find((definition) => definition.kind === kind)?.order ?? 0;
}

export function grammarStructuredItem(
  definitions: readonly GrammarStructuredItemDefinition[],
  key: string
): GrammarStructuredItemDefinition | undefined {
  const normalized = normalizeGrammarKey(key);
  return definitions.find((definition) => normalizeGrammarKey(definition.key) === normalized);
}

export function grammarStructuredItemForContext(
  context: GrammarStructuredItemContext,
  key: string
): GrammarStructuredItemQueryResult {
  const definition = grammarStructuredItem(grammarStructuredItemDefinitionsByContext[context] ?? [], key);
  if (definition) {
    return { ...definition, context, known: true };
  }

  return {
    key,
    context,
    known: false,
    classification: "unsupported",
    represented: false,
    diagnosticSeverity: "warning",
    description: {
      en: `Unsupported structured item for ${context}.`,
      ja: `${context} では未対応の structured item。`
    }
  };
}

export function grammarAllowedStructuredItemKeys(context: GrammarStructuredItemContext): string[] {
  return [...(grammarStructuredItemDefinitionsByContext[context] ?? [])].map((definition) => definition.key);
}

export function grammarStructuredItemContexts(): GrammarStructuredItemContext[] {
  return Object.keys(grammarStructuredItemDefinitionsByContext) as GrammarStructuredItemContext[];
}

export function isGrammarStructuredItemCanonical(context: GrammarStructuredItemContext, key: string): boolean {
  return grammarStructuredItemForContext(context, key).classification === "canonical";
}

function section(kind: GrammarSectionKind, title: string, order: number, pattern: string): GrammarSectionDefinition {
  return {
    kind,
    title,
    order,
    heading: {
      pattern,
      en: pattern,
      ja: pattern
    }
  };
}

function item(
  key: string,
  classification: GrammarItemClassification,
  represented: boolean,
  en: string,
  ja: string
): GrammarStructuredItemDefinition {
  return {
    key,
    classification,
    represented,
    diagnosticSeverity: classification === "canonical" ? undefined : classification === "represented-extension" ? "info" : "warning",
    description: { en, ja }
  };
}

function canonicalItems(
  keys: readonly string[],
  en: string,
  ja: string
): GrammarStructuredItemDefinition[] {
  return keys.map((key) => item(key, "canonical", true, en, ja));
}

function inventory(
  source: string,
  owner: string,
  targetTicket: number,
  scope: string,
  note: string
): GrammarHardCodeInventoryEntry {
  return { source, owner, targetTicket, scope, note };
}
