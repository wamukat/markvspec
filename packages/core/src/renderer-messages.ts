export type MarkVSpecLocale = "en" | "ja";

export type MessageKey =
  | "action"
  | "actionStartState"
  | "elementLabel"
  | "formName"
  | "formSubmission"
  | "actionDetails"
  | "actionTransitions"
  | "actionable"
  | "autoUpdate"
  | "autoUpdatePreview"
  | "actions"
  | "all"
  | "any"
  | "always"
  | "author"
  | "availability"
  | "basicInfo"
  | "businessRule"
  | "businessRules"
  | "case"
  | "check"
  | "clientCrossFieldValidations"
  | "clientFieldValidations"
  | "columns"
  | "condition"
  | "conditionAnd"
  | "conditionDisabledShort"
  | "conditionEnabledShort"
  | "conditionHiddenShort"
  | "conditionNot"
  | "conditions"
  | "conditionOr"
  | "conditionNotEvaluated"
  | "conditionVisibleShort"
  | "conditionWhenShort"
  | "content"
  | "controlledActiveInThisState"
  | "controlledBy"
  | "controlledContent"
  | "controlledInactiveInThisState"
  | "contents"
  | "contentsEmpty"
  | "contentsError"
  | "contentsLoading"
  | "constraints"
  | "date"
  | "default"
  | "defaultValue"
  | "definitionContent"
  | "definitionDefinitions"
  | "diagnostics"
  | "description"
  | "disabledWhen"
  | "display"
  | "displayLayoutOnlyChanged"
  | "displayCondition"
  | "displayContentSpec"
  | "displayLocation"
  | "displayReceives"
  | "displaySource"
  | "displayUpdates"
  | "displayValue"
  | "displayedAt"
  | "displayedMessages"
  | "element"
  | "elementSummary"
  | "elements"
  | "embeddedPreview"
  | "enabledWhen"
  | "error"
  | "errorCode"
  | "errorCodes"
  | "feedback"
  | "field"
  | "fields"
  | "format"
  | "formGroups"
  | "formControls"
  | "fragmentContent"
  | "from"
  | "history"
  | "hideContents"
  | "id"
  | "initial"
  | "initialValueSource"
  | "input"
  | "inputFormSpec"
  | "inputRequired"
  | "inputSpec"
  | "inputs"
  | "items"
  | "kind"
  | "label"
  | "labelSrc"
  | "layout"
  | "layouts"
  | "level"
  | "line"
  | "locale"
  | "loaded"
  | "marker"
  | "markerVisibility"
  | "mermaidHideSource"
  | "mermaidUnavailable"
  | "mermaidRenderFailed"
  | "mermaidRendering"
  | "diagramZoomOut"
  | "diagramZoomIn"
  | "diagramFitWidth"
  | "mermaidShowSource"
  | "markers"
  | "message"
  | "missing"
  | "model"
  | "name"
  | "navigation"
  | "noVisibleElements"
  | "notPlacedInCurrentLayout"
  | "none"
  | "notes"
  | "freeFormSections"
  | "object"
  | "options"
  | "other"
  | "otherMetadata"
  | "outcome"
  | "overview"
  | "owner"
  | "partial"
  | "partialReferences"
  | "partialUpdates"
  | "path"
  | "preview"
  | "previewUpdate"
  | "process"
  | "processContent"
  | "processContinue"
  | "processDescription"
  | "processDisplay"
  | "processEffect"
  | "processElement"
  | "processMessage"
  | "processFragment"
  | "processGroup"
  | "processMode"
  | "processModalOverlay"
  | "processNavigateTo"
  | "processOverlay"
  | "processParallelGroup"
  | "branchName"
  | "branchResponse"
  | "branchValidation"
  | "branchDispatch"
  | "branchCases"
  | "processReceive"
  | "processRequest"
  | "responseSource"
  | "responseCondition"
  | "processResponse"
  | "processServer"
  | "processSetState"
  | "processSkipWhen"
  | "processStop"
  | "processToastOverlay"
  | "processUpdate"
  | "processWhen"
  | "project"
  | "projectOverview"
  | "projectNotes"
  | "projectTransitionDiagram"
  | "projectTransitions"
  | "properties"
  | "purpose"
  | "parameters"
  | "params"
  | "required"
  | "requiredNo"
  | "requiredYes"
  | "request"
  | "references"
  | "readonly"
  | "refresh"
  | "refreshPreview"
  | "responses"
  | "result"
  | "repeated"
  | "rootLayouts"
  | "route"
  | "routeParameters"
  | "run"
  | "rows"
  | "rule"
  | "rules"
  | "ruleText"
  | "setting"
  | "settingItems"
  | "settings"
  | "screen"
  | "screens"
  | "screenTransitions"
  | "severity"
  | "sample"
  | "scenarioSamples"
  | "scenarioSampleRowsUnit"
  | "scope"
  | "sideEffects"
  | "showRepeatedContent"
  | "showContents"
  | "sourceJumpHint"
  | "sourceJumpUnavailable"
  | "slot"
  | "slots"
  | "src"
  | "state"
  | "stateChanges"
  | "stateComparison"
  | "comparisonGuide"
  | "comparisonOpen"
  | "comparisonSelected"
  | "repeatedGuide"
  | "stateFlow"
  | "stateTransitionAxisDescription"
  | "stateTransitionTableReference"
  | "stateTransitionNotes"
  | "stateViews"
  | "states"
  | "status"
  | "statusIdMismatch"
  | "statusWrongType"
  | "submit"
  | "systemEvents"
  | "target"
  | "targetType"
  | "template"
  | "templates"
  | "templateReference"
  | "textValue"
  | "title"
  | "to"
  | "toggleContents"
  | "toggleMarker"
  | "tone"
  | "trigger"
  | "triggeredBy"
  | "transitions"
  | "triggeredActions"
  | "type"
  | "update"
  | "url"
  | "validation"
  | "validationRules"
  | "value"
  | "valueModel"
  | "version"
  | "view"
  | "viewContext"
  | "viewContexts"
  | "viewContextSamples"
  | "viewport"
  | "when"
  | "visibleWhen"
  | "wireframe";

const en: Record<MessageKey, string> = {
  action: "Action",
  actionDetails: "Action Details",
  actionTransitions: "State Transitions",
  actionable: "Actionable",
  author: "Author",
  autoUpdate: "Auto update",
  autoUpdatePreview: "Toggle auto preview update",
  actions: "Actions",
  all: "All",
  any: "Any",
  always: "always",
  availability: "Availability",
  basicInfo: "Basic Info",
  businessRule: "Business Rule",
  businessRules: "Business Rules",
  case: "Case",
  check: "Check",
  clientCrossFieldValidations: "Client Cross-field Validations",
  clientFieldValidations: "Client Field Validations",
  columns: "Columns",
  condition: "Condition",
  conditionAnd: "and",
  conditionDisabledShort: "disabled",
  conditionEnabledShort: "enabled",
  conditionHiddenShort: "hidden",
  conditionNot: "not",
  conditions: "Conditions",
  conditionOr: "or",
  conditionNotEvaluated: "[not evaluated in preview]",
  conditionVisibleShort: "visible",
  conditionWhenShort: "when",
  content: "Content",
  controlledActiveInThisState: "active in this state",
  controlledBy: "controlled by",
  controlledContent: "controlled content",
  controlledInactiveInThisState: "inactive in this state",
  contents: "Contents",
  contentsEmpty: "No sections.",
  contentsError: "Unable to build contents.",
  contentsLoading: "Building contents...",
  constraints: "Constraints",
  date: "Date",
  default: "Default",
  defaultValue: "Default Value",
  definitionContent: "Content",
  definitionDefinitions: "Definitions",
  diagnostics: "Diagnostics",
  description: "Description",
  disabledWhen: "Disabled When",
  display: "Display",
  displayLayoutOnlyChanged: "Only repeated specifications are hidden.",
  displayCondition: "Condition",
  displayContentSpec: "Display Content Spec",
  displayLocation: "Location",
  displayReceives: "receives",
  displaySource: "Source",
  displayUpdates: "Display updates",
  displayValue: "Content",
  displayedAt: "Displayed at",
  displayedMessages: "Displayed messages",
  element: "Element",
  elementSummary: "Element Summary",
  elements: "Elements",
  embeddedPreview: "Embedded preview",
  enabledWhen: "Enabled When",
  error: "Error",
  errorCode: "Error Code",
  errorCodes: "Error Codes",
  feedback: "Status Display",
  field: "Field",
  fields: "Fields",
  format: "Format",
  formGroups: "Form Groups",
  formControls: "Form Controls",
  fragmentContent: "Fragment / Content",
  actionStartState: "Start state",
  elementLabel: "Element label",
  formName: "Form name",
  formSubmission: "Form submission",
  from: "From",
  history: "History",
  hideContents: "Hide contents",
  id: "ID",
  initial: "initial",
  initialValueSource: "Value",
  input: "Input",
  inputFormSpec: "Input Form Spec",
  inputRequired: "Required",
  inputSpec: "Spec",
  inputs: "Inputs",
  items: "Items",
  kind: "Kind",
  label: "Label",
  labelSrc: "Label Source",
  layout: "Layout",
  layouts: "Layouts",
  level: "Level",
  line: "Line",
  locale: "Locale",
  loaded: "loaded",
  marker: "Marker",
  markerVisibility: "Marker visibility",
  mermaidHideSource: "Hide source",
  mermaidUnavailable: "Mermaid is unavailable.",
  mermaidRenderFailed: "Unable to render Mermaid diagram.",
  mermaidRendering: "Rendering Mermaid diagram...",
  diagramZoomOut: "Zoom out",
  diagramZoomIn: "Zoom in",
  diagramFitWidth: "Fit width",
  mermaidShowSource: "Show source",
  markers: "Markers",
  message: "Message",
  missing: "missing",
  model: "Model",
  name: "Name",
  navigation: "Navigation",
  noVisibleElements: "No visible elements",
  notPlacedInCurrentLayout: "not placed in current layout",
  none: "None.",
  notes: "Notes",
  freeFormSections: "Free-form Sections",
  object: "Object",
  options: "Options",
  other: "Other",
  otherMetadata: "Other Metadata",
  outcome: "Outcome",
  overview: "Overview",
  owner: "Owner",
  partial: "Partial",
  partialReferences: "Partial References",
  partialUpdates: "Partial Updates",
  path: "Path",
  preview: "Preview",
  previewUpdate: "Preview update",
  process: "Process",
  processContent: "content",
  processContinue: "continue process",
  processDescription: "description",
  processDisplay: "display",
  processEffect: "effect",
  processElement: "element",
  processMessage: "message",
  processFragment: "fragment",
  processGroup: "group",
  processMode: "mode",
  processModalOverlay: "modal overlay",
  processNavigateTo: "navigate to",
  processOverlay: "overlay",
  processParallelGroup: "Parallel group",
  branchName: " “{name}”",
  branchResponse: "Branch on the response from {source}",
  branchValidation: "Branch on the result of {source}",
  branchDispatch: "Dispatch results",
  branchCases: "Cases for {source}",
  processReceive: "receive",
  processRequest: "request",
  responseSource: "Response source",
  responseCondition: "Response condition",
  processResponse: "response",
  processServer: "server",
  processSetState: "set state",
  processSkipWhen: "skip when",
  processStop: "stop process",
  processToastOverlay: "toast overlay",
  processUpdate: "update",
  processWhen: "when",
  properties: "Properties",
  project: "Project",
  projectOverview: "Project Overview",
  projectNotes: "Project Notes",
  projectTransitionDiagram: "Project Transition Diagram",
  projectTransitions: "Project Transitions",
  purpose: "Purpose",
  parameters: "Parameters",
  params: "Params",
  required: "Required",
  requiredNo: "no",
  requiredYes: "yes",
  request: "Request",
  references: "References",
  readonly: "Read-only",
  refresh: "Refresh",
  refreshPreview: "Refresh preview",
  responses: "Responses",
  result: "Result",
  repeated: "Repeated",
  rootLayouts: "Root Layouts",
  route: "Route",
  routeParameters: "Route Parameters",
  run: "Run",
  rows: "Rows",
  rule: "Rule",
  rules: "Rules",
  ruleText: "Rule Text",
  setting: "Setting",
  settingItems: "Setting/Items",
  settings: "Settings",
  screen: "Screen",
  screens: "Screens",
  screenTransitions: "Screen Transitions",
  severity: "Severity",
  sample: "Sample",
  scenarioSamples: "Scenario Preview Data",
  scenarioSampleRowsUnit: "rows",
  scope: "Scope",
  sideEffects: "Side effects",
  showRepeatedContent: "Show repeated content",
  showContents: "Show contents",
  sourceJumpHint: "Double-click or press Enter to jump to source",
  sourceJumpUnavailable: "Source location unavailable",
  slot: "Slot",
  slots: "Slots",
  src: "Source",
  state: "State",
  stateChanges: "State Changes",
  stateComparison: "State comparison",
  comparisonSelected: "selected",
  repeatedGuide: "Previously documented rows, markers and automatic events are hidden throughout this document.",
  comparisonOpen: "open",
  comparisonGuide: "Changing placements in the default preview. — No listed elements. ↳ Scenario. See each view for display updates.",
  stateFlow: "State Flow",
  stateTransitionAxisDescription: "Rows are From states; columns are To states.",
  stateTransitionTableReference: "See State Transitions for details.",
  stateTransitionNotes: "State Notes",
  stateViews: "State Views",
  states: "States",
  status: "Status",
  statusIdMismatch: "id mismatch",
  statusWrongType: "wrong type",
  submit: "Submit",
  systemEvents: "System Events",
  target: "Target",
  targetType: "Target Type",
  template: "Template",
  templates: "Templates",
  templateReference: "Template",
  textValue: "Text / Value",
  title: "Title",
  to: "To",
  toggleContents: "Toggle contents",
  toggleMarker: "Toggle markers",
  tone: "Tone",
  trigger: "Trigger",
  triggeredBy: "Triggered by",
  transitions: "Transitions",
  triggeredActions: "Triggered Actions",
  type: "Type",
  update: "Update",
  url: "URL",
  validation: "Validation",
  validationRules: "Validations",
  value: "Value",
  valueModel: "Value / Source",
  version: "Version",
  view: "View",
  viewContext: "View Context",
  viewContexts: "View Context",
  viewContextSamples: "View Context Samples",
  viewport: "Viewport",
  when: "When",
  visibleWhen: "Condition",
  wireframe: "Wireframe"
};

const ja: Record<MessageKey, string> = {
  action: "アクション",
  actionDetails: "アクション詳細",
  actionTransitions: "状態遷移表",
  actionable: "操作要素",
  author: "作成者",
  autoUpdate: "自動更新",
  autoUpdatePreview: "プレビューの自動更新を切り替え",
  actions: "アクション",
  all: "すべて",
  any: "いずれか",
  always: "常に",
  availability: "有効条件",
  basicInfo: "基本情報",
  businessRule: "業務ルール",
  businessRules: "業務ルール",
  case: "ケース",
  check: "チェック",
  clientCrossFieldValidations: "クライアント複合項目検証",
  clientFieldValidations: "クライアント単項目検証",
  columns: "列",
  condition: "条件",
  conditionAnd: "かつ",
  conditionDisabledShort: "無効",
  conditionEnabledShort: "有効",
  conditionHiddenShort: "非表示",
  conditionNot: "not",
  conditions: "条件",
  conditionOr: "または",
  conditionNotEvaluated: "［プレビュー未評価］",
  conditionVisibleShort: "表示",
  conditionWhenShort: "条件",
  content: "コンテンツ",
  controlledActiveInThisState: "この状態で有効",
  controlledBy: "制御元",
  controlledContent: "制御コンテンツ",
  controlledInactiveInThisState: "この状態で非有効",
  contents: "目次",
  contentsEmpty: "表示できる章がありません。",
  contentsError: "目次を生成できませんでした。",
  contentsLoading: "目次を生成しています...",
  constraints: "制約",
  date: "日付",
  default: "デフォルト",
  defaultValue: "デフォルト値",
  definitionContent: "差し込み内容",
  definitionDefinitions: "定義",
  diagnostics: "診断",
  description: "説明",
  disabledWhen: "無効条件",
  display: "表示",
  displayLayoutOnlyChanged: "既出の仕様のみ非表示",
  displayCondition: "表示条件",
  displayContentSpec: "表示内容仕様",
  displayLocation: "表示箇所",
  displayReceives: "受け取る",
  displaySource: "取得元",
  displayUpdates: "表示更新",
  displayValue: "表示内容",
  displayedAt: "表示先",
  displayedMessages: "表示メッセージ",
  element: "画面要素",
  elementSummary: "画面要素サマリー",
  elements: "画面要素",
  embeddedPreview: "埋め込みプレビュー",
  enabledWhen: "有効条件",
  error: "エラー",
  errorCode: "エラーコード",
  errorCodes: "エラーコード",
  feedback: "状態表示",
  field: "項目",
  fields: "項目",
  format: "表示形式",
  formGroups: "フォームグループ",
  formControls: "フォーム要素",
  fragmentContent: "差し替え内容",
  actionStartState: "開始状態",
  elementLabel: "要素の表示名",
  formName: "フォーム名",
  formSubmission: "フォーム送信",
  from: "遷移元",
  history: "変更履歴",
  hideContents: "目次を隠す",
  id: "ID",
  initial: "初期",
  initialValueSource: "値",
  input: "入力",
  inputFormSpec: "入力フォーム仕様",
  inputRequired: "必須",
  inputSpec: "仕様",
  inputs: "入力",
  items: "項目",
  kind: "種別",
  label: "表示名",
  labelSrc: "表示名参照元",
  layout: "レイアウト",
  layouts: "レイアウト",
  level: "レベル",
  line: "行",
  locale: "ロケール",
  loaded: "読み込み済み",
  marker: "番号",
  markerVisibility: "マーカー表示",
  mermaidHideSource: "ソースを隠す",
  mermaidUnavailable: "Mermaid を読み込めませんでした。",
  mermaidRenderFailed: "Mermaid 図を描画できませんでした。",
  mermaidRendering: "Mermaid 図を描画しています...",
  diagramZoomOut: "縮小",
  diagramZoomIn: "拡大",
  diagramFitWidth: "幅に合わせる",
  mermaidShowSource: "ソースを表示",
  markers: "マーカー",
  message: "メッセージ",
  missing: "未検出",
  model: "モデル",
  name: "名前",
  navigation: "ナビゲーション",
  noVisibleElements: "表示される要素はありません",
  notPlacedInCurrentLayout: "現在のレイアウトに未配置",
  none: "なし。",
  notes: "備考",
  freeFormSections: "自由記述セクション",
  object: "対象",
  options: "選択肢",
  other: "その他",
  otherMetadata: "その他メタ情報",
  outcome: "結果",
  overview: "概要",
  owner: "担当",
  partial: "partial",
  partialReferences: "Partial参照",
  partialUpdates: "部分更新",
  path: "パス",
  preview: "プレビュー",
  previewUpdate: "プレビュー更新",
  process: "処理",
  processContent: "内容",
  processContinue: "処理を継続",
  processDescription: "説明",
  processDisplay: "表示",
  processEffect: "効果",
  processElement: "要素",
  processMessage: "メッセージ",
  processFragment: "フラグメント",
  processGroup: "グループ",
  processMode: "モード",
  processModalOverlay: "モーダルオーバーレイ",
  processNavigateTo: "画面遷移",
  processOverlay: "オーバーレイ",
  processParallelGroup: "並列グループ",
  branchName: "「{name}」",
  branchResponse: "{source}の応答で分岐",
  branchValidation: "{source}の結果で分岐",
  branchDispatch: "送信結果で分岐",
  branchCases: "{source}のケース",
  processReceive: "受信",
  processRequest: "リクエスト",
  responseSource: "受信元",
  responseCondition: "応答条件",
  processResponse: "レスポンス",
  processServer: "サーバ",
  processSetState: "状態更新",
  processSkipWhen: "スキップ条件",
  processStop: "処理を停止",
  processToastOverlay: "トースト表示領域",
  processUpdate: "更新",
  processWhen: "実行条件",
  properties: "属性",
  project: "プロジェクト",
  projectOverview: "プロジェクト概要",
  projectNotes: "プロジェクト備考",
  projectTransitionDiagram: "プロジェクト遷移図",
  projectTransitions: "プロジェクト遷移",
  purpose: "目的",
  parameters: "パラメータ",
  params: "パラメータ",
  required: "必須",
  requiredNo: "いいえ",
  requiredYes: "はい",
  request: "リクエスト",
  references: "参照設計書",
  readonly: "読み取り専用",
  refresh: "更新",
  refreshPreview: "プレビューを更新",
  responses: "レスポンス",
  result: "結果",
  repeated: "既出",
  rootLayouts: "ルートレイアウト",
  route: "ルート",
  routeParameters: "ルートパラメータ",
  run: "実行",
  rows: "行数",
  rule: "ルール",
  rules: "ルール",
  ruleText: "ルール内容",
  setting: "設定",
  settingItems: "設定/項目",
  settings: "設定",
  screen: "画面",
  screens: "画面",
  screenTransitions: "画面遷移",
  severity: "重要度",
  sample: "サンプル",
  scenarioSamples: "シナリオプレビューデータ",
  scenarioSampleRowsUnit: "行",
  scope: "範囲",
  sideEffects: "副作用",
  showRepeatedContent: "既出を表示",
  showContents: "目次を表示",
  sourceJumpHint: "ダブルクリックまたは Enter でソースへ移動",
  sourceJumpUnavailable: "ソース位置を利用できません",
  slot: "スロット",
  slots: "スロット",
  src: "参照元",
  state: "状態",
  stateChanges: "状態変更",
  stateComparison: "状態比較",
  comparisonSelected: "選択中",
  repeatedGuide: "文書全体で既出の仕様行・番号・自動イベントを省略しています。",
  comparisonOpen: "展開",
  comparisonGuide: "既定のプレビューで配置が変わる領域を示します。— は対象要素なし、↳ はシナリオです。display による更新は各ビューで確認できます。",
  stateFlow: "状態遷移図",
  stateTransitionAxisDescription: "行は From 状態、列は To 状態です。",
  stateTransitionTableReference: "詳細は状態遷移表を参照",
  stateTransitionNotes: "状態補足",
  stateViews: "状態ビュー",
  states: "状態",
  status: "ステータス",
  statusIdMismatch: "ID不一致",
  statusWrongType: "種別不一致",
  submit: "送信",
  systemEvents: "自動イベント",
  target: "対象",
  targetType: "対象種別",
  template: "テンプレート",
  templates: "テンプレート",
  templateReference: "テンプレート",
  textValue: "テキスト / 値",
  title: "タイトル",
  to: "遷移先",
  toggleContents: "目次を切り替え",
  toggleMarker: "マーカーを切り替え",
  tone: "意味",
  trigger: "トリガー",
  triggeredBy: "発生元",
  transitions: "遷移",
  triggeredActions: "関連アクション",
  type: "種別",
  update: "更新",
  url: "URL",
  validation: "検証",
  validationRules: "Validations",
  value: "値",
  valueModel: "値 / 参照元",
  version: "バージョン",
  view: "表示",
  viewContext: "View Context",
  viewContexts: "View Context",
  viewContextSamples: "View Context Samples",
  viewport: "ビューポート",
  when: "条件",
  visibleWhen: "条件",
  wireframe: "ワイヤーフレーム"
};

export type RendererMessageKey = MessageKey;
export type RendererMessages = Record<RendererMessageKey, string>;

export interface RendererMessageDiagnostic {
  severity: "warning";
  message: string;
  sourcePath?: string;
  key?: string;
}

export interface ResolveRendererMessagesOptions {
  locale?: string;
  sourcePath?: string;
  explicitPath?: string;
  frontMatterPath?: string;
  searchBoundaryPath?: string;
  workspaceRoot?: string;
  readFile?: (path: string) => string | undefined;
  fileExists?: (path: string) => boolean;
}

export interface ResolvedRendererMessages {
  locale: MarkVSpecLocale;
  messages: RendererMessages;
  sourcePath?: string;
  diagnostics: RendererMessageDiagnostic[];
}

const dictionaries: Record<MarkVSpecLocale, RendererMessages> = { en, ja };
const supportedMessageKeys = new Set(Object.keys(en));
export function resolveLocale(locale: string | undefined): MarkVSpecLocale {
  return locale?.toLowerCase().startsWith("ja") ? "ja" : "en";
}

export function messagesForLocale(locale: string | undefined): RendererMessages {
  return dictionaries[resolveLocale(locale)];
}

export function supportedRendererMessageKeys(): RendererMessageKey[] {
  return [...supportedMessageKeys].sort() as RendererMessageKey[];
}
