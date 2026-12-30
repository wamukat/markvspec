import {
  grammarActionProcessDetailItems,
  grammarActionTopLevelItems,
  grammarItems,
  grammarSections,
  grammarStructuredItem as findGrammarItem,
  type GrammarItemClassification,
  type GrammarSectionKind,
  type GrammarStructuredItemContext
} from "./grammar-runtime.js";
import type { MarkVSpecDiagnosticSeverity } from "./types.js";

export {
  commonElementPropertyKeys,
  grammarAllowedStructuredItemKeys,
  grammarSectionForTitle,
  grammarSectionOrderRank,
  grammarSectionOrderText,
  grammarStructuredItemContexts,
  isGrammarStructuredItemCanonical,
  layoutGroupMetadataPropertyKeys,
  nonCanonicalProcessBlockKeys,
  normalizeGrammarKey,
  processDetailBlockKeys,
  processSyntaxOnlyBlockKeys,
  slotDefinitionPropertyKeys
} from "./grammar-runtime.js";
export type { GrammarItemClassification, GrammarSectionKind, GrammarStructuredItemContext } from "./grammar-runtime.js";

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

const sectionHeadingPatterns: Record<GrammarSectionKind, string> = {
  States: "\"States\"",
  Layout: "\"Layout\" | \"Layout:\" , viewport",
  Slot: "\"Slot:\" , slot_name , [ \":\" , viewport ]",
  Slots: "\"Slots\"",
  Elements: "\"Elements\"",
  FormGroups: "\"Form Groups\"",
  EntryPoints: "\"Entry Points\"",
  Events: "\"Events\"",
  Actions: "\"Actions\"",
  ScreenData: "\"Screen Data\"",
  ViewContext: "\"View Context\"",
  ViewContextSamples: "\"View Context Samples\"",
  PreviewScenarios: "\"Preview Scenarios\"",
  FieldValidations: "\"Field Validations\"",
  CrossFieldValidations: "\"Cross-field Validations\"",
  Validations: "\"Validations\"",
  BusinessRules: "\"Business Rules\"",
  ErrorCodes: "\"Error Codes\"",
  HistoryFields: "\"History Fields\"",
  History: "\"History\"",
};

type CatalogEntries<Items extends readonly unknown[], Entry> = { readonly [Index in keyof Items]: Entry };

export const grammarSectionDefinitions = grammarSections.map((section) => {
  const pattern = sectionHeadingPatterns[section.kind];
  return { ...section, heading: { pattern, en: pattern, ja: pattern } };
}) as unknown as CatalogEntries<typeof grammarSections, GrammarSectionDefinition>;

type Description = GrammarStructuredItemDefinition["description"];
type ContextDescriptions = { default?: Description; items?: Record<string, Description> };

// Reference descriptions accompany the public grammar catalog. The parser uses
// the same grammar items without loading the explanations used to generate docs.
const referenceDescriptions: Record<GrammarStructuredItemContext, ContextDescriptions> = {
  "action.top-level": {
    items: {
      "#### Data": { en: "Screen data declarations.", ja: "画面データ宣言。" },
      "#### From": { en: "Action source states subsection.", ja: "操作を開始できる状態。" },
      "#### Pn: Process": { en: "Marked process step subsection.", ja: "マーカー付きの工程。" },
      "#### Otherwise": { en: "Fallback outcome subsection.", ja: "どの分岐にも当てはまらない場合の結果。" },
      "Triggered": { en: "Legacy trigger wrapper. Use Element action or Events.", ja: "操作のきっかけをまとめる旧記法。要素の `action` または `Events` を使います。" },
    },
  },
  "action.process-detail": {
    default: { en: "Old process wrapper label.", ja: "工程の項目をまとめる旧記法。" },
    items: {
      "request": { en: "HTTP request block.", ja: "HTTP リクエストの内容。" },
      "supersede requests in": { en: "Optional Layout ID for requests that supersede one another. Write it directly under `request`, once per block.", ja: "先行要求を中止する範囲の Layout ID。指定する場合は `request` の直下に1回だけ書きます。" },
      "receive": { en: "External result block.", ja: "外部から受け取る結果。" },
      "sync": { en: "Synchronous service or calculation detail.", ja: "同期処理で行うサービス呼び出しや計算。" },
      "server": { en: "Server-side service call detail. HTTP method/path belongs under request.", ja: "サーバー側のサービス呼び出し。HTTP メソッドとパスは `request` に書きます。" },
      "response": { en: "Response classification detail.", ja: "応答の分類。" },
      "validation": { en: "Validation process detail.", ja: "検証の内容。" },
      "validations for field": { en: "Input element ID (E-*) with an independent validation list directly under a Process. Specify each field once per Process.", ja: "工程直下で独立した検査リストを持つ入力要素 ID（E-*）。同じ工程で各欄を1回指定できます。" },
      "when": { en: "Process guard.", ja: "工程を実行する条件。" },
      "skip when": { en: "Skip guard.", ja: "工程を飛ばす条件。" },
      "row from": { en: "One triggering Element ID (E-*) placed in a repeated Layout. Declare it directly under the Process that uses the clicked row.", ja: "反復 Layout に配置した発火元の要素 ID（E-*）を1件指定します。押した行を使う工程の直下に書きます。" },
      "check": { en: "Reference to a local Business Rule directly under a Process or case.", ja: "工程直下または case 内で同一文書の Business Rule を参照します。" },
      "parallel": { en: "Parallel process group.", ja: "並列に実行する工程のグループ。" },
      "resolve": { en: "Resolve process group.", ja: "並列処理の結果を集約するグループ。" },
      "case": { en: "Process result branch.", ja: "工程の結果による分岐。" },
      "includes violation": { en: "Reference to a Business Rule violation as one possible cause of a receiving case.", ja: "受信側の case に至り得る原因の一つとして Business Rule の違反を参照します。" },
      "state": { en: "Immediate state transition effect.", ja: "直ちに切り替える状態。" },
      "navigate": { en: "Immediate navigation effect.", ja: "直ちに移動する画面。" },
      "display": { en: "Display effect block.", ja: "表示先と表示する内容。" },
      "update": { en: "Partial update effect block.", ja: "部分更新の内容。" },
      "model": { en: "Structured model side effect.", ja: "画面データの変更。" },
      "view": { en: "Structured view side effect.", ja: "表示用の値の変更。" },
      "stop": { en: "Process case flow directive.", ja: "分岐後の処理の進め方。" },
      "save": { en: "Case transfer.", ja: "ケース別データ受渡し。" },
      "restore": { en: "Case transfer.", ja: "ケース別データ受渡し。" },
      "consume": { en: "Case transfer.", ja: "ケース別データ受渡し。" },
      "discard": { en: "Case transfer.", ja: "ケース別データ受渡し。" },
      "send when": { en: "Guard one request parameter.", ja: "送信項目単位の条件。" },
      "after initial display": { en: "Start an action once after initial display.", ja: "初回表示後に一度だけ後続を起動。" },
      "continue": { en: "Process case flow directive.", ja: "分岐後の処理の進め方。" },
      "Effects": { en: "Legacy effect wrapper.", ja: "処理の結果をまとめる旧記法。" },
    },
  },
  "action.process-syntax": {
    default: { en: "Action process syntax-only block label.", ja: "Action process syntax-only block label。" },
  },
  "action.display-property": {
    default: { en: "Display effect property.", ja: "表示効果の属性。" },
    items: {
      "match by": { en: "Match the sampled Validation violation key to the same key on each repeated field-error row.", ja: "検査の違反キー例と、反復内のエラー表示先の各行にある同じキーを照合します。" },
    },
  },
  "action.check-property": {
    items: {
      "when": { en: "Description of when the rule is checked.", ja: "ルールを判定する時点の説明。" },
      "passed": { en: "Description of what happens if the rule passes.", ja: "判定通過時の処理の説明。" },
      "violation": { en: "Description of what happens if the rule is violated.", ja: "ルール違反時の処理の説明。" },
    },
  },
  "action.field-validation-property": {
    items: {
      "first violation": { en: "Value-less list of local Validation IDs (V-*) in order. The first violation ends the checks for this field.", ja: "同一文書の検査 ID（V-*）を順に並べる、値なしの項目。最初の違反でその欄の検査を打ち切ります。" },
    },
  },
  "element.common-property": {
    default: { en: "Common element property.", ja: "要素に共通する属性。" },
  },
  "layout.metadata": {
    default: { en: "Layout group metadata property.", ja: "Layout group metadata property。" },
    items: {
      "repeat": { en: "Repeat an L-* Layout and its children for each example row. Nest src under repeat.", ja: "L-* の Layout と配下の項目をサンプルの行ごとに繰り返します。repeat の下に src を書きます。" },
      "wrap": { en: "Allows row items to wrap onto a new line. Accepts true or false and defaults to true.", ja: "row の項目を次の行に折り返すか指定します。true または false を指定でき、既定値は true です。" },
    },
  },
  "layout.repeat-property": {
    items: {
      "src": { en: "Source collection. Preview reads rows from a scenario sample keyed by the Layout ID.", ja: "反復元のコレクション。プレビューは Layout ID に対応するシナリオのサンプル行を使います。" },
    },
  },
  "element.choice-group-property": {
    items: {
      "multiple when": { en: "Required row condition. True selects multiple-choice controls and false selects single-choice controls.", ja: "必須の行条件。true なら複数選択、false なら単一選択で表示します。" },
      "options": { en: "Map the option source and candidate properties for each repeated row.", ja: "各行の候補の取得元と、候補内の属性を指定します。" },
    },
  },
  "element.choice-group-option-property": {
    items: {
      "src": { en: "Required option collection reference from the current row.", ja: "必須。現在の行から候補一覧を参照します。" },
      "label": { en: "Required property name for the candidate label.", ja: "必須。候補の表示名を持つ属性名を書きます。" },
      "value": { en: "Required property name for the candidate ID.", ja: "必須。候補 ID を持つ属性名を書きます。" },
      "selected": { en: "Optional property name for the candidate's boolean selection sample.", ja: "候補の選択状態を真偽値で示す属性名を書きます。省略できます。" },
    },
  },
  "slot.definition": {
    default: { en: "Slot definition property.", ja: "Slot definition property。" },
  },
  "form-group.property": {
    default: { en: "Form Group property.", ja: "フォームグループの属性。" },
  },
  "view-context.property": {
    default: { en: "View Context property.", ja: "表示用の値の属性。" },
  },
  "view-context-sample.property": {
    items: {
      "view context key": { en: "Sample value keyed by View Context definition.", ja: "`View Context` で宣言した名前をキーとするサンプル値。" },
    },
  },
  "preview-scenario.property": {
    default: { en: "Preview Scenario property.", ja: "表示シナリオの属性。" },
  },
  "preview-scenario.route-property": {
    items: {
      "route parameter key": { en: "Route sample value keyed by screen route parameters.", ja: "画面のルートパラメーター名をキーとするサンプル値。" },
    },
  },
  "preview-scenario.sample-property": {
    items: {
      "element id": { en: "Sample value keyed by Element id.", ja: "要素 ID をキーとするサンプル値。" },
      "layout id": { en: "Rows sample keyed by a repeating Layout ID (L-*).", ja: "反復する Layout ID（L-*）をキーとするサンプル行。" },
      "validation id": { en: "Violation-key rows keyed by a Validation ID (V-*) used by match by.", ja: "match by が参照する検査 ID（V-*）をキーとする違反キーのサンプル行。" },
      "rows": { en: "List of sample rows. An explicit [] overrides inherited rows with zero rows.", ja: "サンプル行の一覧。[] を明示すると継承値を上書きして0件にします。" },
      "row": { en: "One row of sample fields. A field in a repeating Layout sample can contain candidate rows.", ja: "サンプルの1行。反復 Layout の行内のキーには候補行の一覧を書けます。" },
      "source row key": { en: "Sample row value keyed by source data columns.", ja: "元データの列名をキーとするサンプル行の値。" },
    },
  },
  "validation.property": {
    default: { en: "Validation property.", ja: "検証の属性。" },
    items: {
      "run": { en: "Optional execution location. Specify client or server once, or omit it to leave the location unspecified.", ja: "検査を行う場所。client または server を1回指定できます。省略すると未指定になります。" },
    },
  },
  "business-rule.property": {
    default: { en: "Business Rule property.", ja: "業務規則の属性。" },
    items: {
      "first violation": { en: "Ordered list of local Business Rules. The first violation ends the check.", ja: "同一文書の Business Rule を順に判定し、最初の違反で判定を打ち切ります。" },
    },
  },
  "error-code.property": {
    default: { en: "Error Code property.", ja: "エラーコードの属性。" },
  },
  "element.tab-item.property": {
    default: { en: "Tabs item property.", ja: "タブごとの属性。" },
  },
  "element.accordion-item.property": {
    default: { en: "Accordion item property.", ja: "折りたたみ項目ごとの属性。" },
  },
  "element.action-menu-item.property": {
    default: { en: "ActionMenu item property.", ja: "操作メニューの項目ごとの属性。" },
  },
  "element.display-value-property": {
    default: { en: "Display value property.", ja: "表示する値の属性。" },
  },
  "element.display-value-metadata": {
    default: { en: "Display value metadata property.", ja: "表示する値の種類・取得元・書式。" },
  },
  "history-field.property": {
    default: { en: "History Field property.", ja: "履歴に記録する項目の属性。" },
  },
  "history-entry.property": {
    items: {
      "field key": { en: "History entry metadata keyed by History Fields.", ja: "`History Fields` で定義した項目に記録する値。" },
    },
  },
};

function describeItems<Items extends readonly (typeof grammarItems)[GrammarStructuredItemContext][number][]>(
  context: GrammarStructuredItemContext,
  items: Items
): CatalogEntries<Items, GrammarStructuredItemDefinition> {
  const descriptions = referenceDescriptions[context];
  return items.map((item) => {
    const description = descriptions.items?.[item.key] ?? descriptions.default;
    if (!description) throw new Error(`Missing grammar reference description for ${context}: ${item.key}.`);
    return { ...item, description: { ...description } };
  }) as unknown as CatalogEntries<Items, GrammarStructuredItemDefinition>;
}

export const actionTopLevelItemDefinitions = describeItems("action.top-level", grammarActionTopLevelItems);
export const actionProcessDetailItemDefinitions = describeItems("action.process-detail", grammarActionProcessDetailItems);
export const grammarStructuredItemDefinitionsByContext: Partial<Record<GrammarStructuredItemContext, readonly GrammarStructuredItemDefinition[]>> = {
  ...Object.fromEntries(Object.entries(grammarItems).map(([key, items]) => {
    const context = key as GrammarStructuredItemContext;
    return [context, describeItems(context, items)];
  })),
  "action.top-level": actionTopLevelItemDefinitions,
  "action.process-detail": actionProcessDetailItemDefinitions
};

export const grammarDefinitionHardCodeInventory: readonly GrammarHardCodeInventoryEntry[] = [];

export function grammarStructuredItem(
  definitions: readonly GrammarStructuredItemDefinition[],
  key: string
): GrammarStructuredItemDefinition | undefined {
  return findGrammarItem(definitions, key);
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
