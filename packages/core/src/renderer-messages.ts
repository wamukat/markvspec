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
  | "businessRuleOrder"
  | "businessRuleOrderNote"
  | "businessRuleReferences"
  | "businessRuleReferencesNote"
  | "businessRuleCandidateNote"
  | "businessRuleOrdinal"
  | "businessRuleViolationCondition"
  | "businessRuleDefinedMessages"
  | "businessRuleNoMessage"
  | "businessRuleRelation"
  | "businessRuleDirectCheck"
  | "businessRuleCandidate"
  | "businessRuleViolationBranch"
  | "businessRuleIncludesViolation"
  | "businessRuleStepDirect"
  | "businessRuleCheckWhen"
  | "businessRuleCheckPassed"
  | "businessRuleCheckViolation"
  | "case"
  | "check"
  | "clientCrossFieldValidations"
  | "clientFieldValidations"
  | "crossFieldValidations"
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
  | "fieldValidations"
  | "fieldValidationSequence"
  | "fieldValidationSequenceNote"
  | "fieldValidationCandidateCodes"
  | "fieldValidationReferences"
  | "fieldValidationReferenceOrder"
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
  | "rowFromOrigin"
  | "rowFromClicked"
  | "rowFromUnplaced"
  | "rowFromOutside"
  | "rowFromAmbiguous"
  | "displayMatchBy"
  | "displayMatchNotSampled"
  | "displayMatchUnresolved"
  | "displayMatchNoViolationSample"
  | "displayMatchEmptyViolations"
  | "displayMatchNoRows"
  | "displayMatchUnknownRows"
  | "displayMatchNoTarget"
  | "displayMatchRow"
  | "requestSupersessionScope"
  | "requestSupersessionEarlier"
  | "requestSupersessionDispatch"
  | "requestSupersessionParticipants"
  | "requestSupersessionReceivers"
  | "requestSupersessionSources"
  | "requestSupersessionUnscoped"
  | "requestSupersessionResult"
  | "requestSupersessionSourceLine"
  | "requestSupersessionApplied"
  | "requestSupersessionIgnored"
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
  | "repeatSource"
  | "repeatRowsUnevaluated"
  | "repeatValueUnevaluated"
  | "repeatChoiceMode"
  | "repeatChoiceModeUnevaluated"
  | "repeatChoiceSelected"
  | "repeatChoiceUnselected"
  | "repeatOptionsUnevaluated"
  | "repeatSelection"
  | "repeatSelectionUnevaluated"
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
  | "validationRunClient"
  | "validationRunServer"
  | "validationRunUnspecified"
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

// Keep each translation beside its source and store the key only once.
// Materialize the same two mutable dictionaries in declaration order.
function buildDictionaries(): Record<MarkVSpecLocale, RendererMessages> {
  const pairs: Record<MessageKey, [en: string, ja: string]> = {
    rowFromOrigin: ["Clicked row origin", "押した行の起点"],
    rowFromClicked: ["clicked row", "押した行"],
    rowFromUnplaced: ["Trigger placement unverified", "起点の配置は未照合"],
    rowFromOutside: ["Trigger outside a repeating layout", "起点は反復 Layout の外"],
    rowFromAmbiguous: ["Ambiguous row origin", "行の起点を特定できません"],
    displayMatchBy: ["Match by", "行の照合キー"],
    displayMatchNotSampled: ["No scenario selects this display", "この表示を選ぶシナリオはありません"],
    displayMatchUnresolved: ["Repeating layout unresolved", "反復 Layout を特定できません"],
    displayMatchNoViolationSample: ["Violation keys unavailable", "違反キーは未提示または不明"],
    displayMatchEmptyViolations: ["No violation keys (0 rows)", "違反キーなし（0件）"],
    displayMatchNoRows: ["Display rows unavailable", "表示行は未提示"],
    displayMatchUnknownRows: ["Some display rows have unknown keys", "照合キーが不明な表示行があります"],
    displayMatchNoTarget: ["No matching row", "一致する表示行なし"],
    displayMatchRow: ["Row {row}", "{row}行目"],
    action: ["Action", "アクション"],
    actionDetails: ["Action Details", "アクション詳細"],
    actionTransitions: ["State Transitions", "状態遷移表"],
    actionable: ["Actionable", "操作要素"],
    author: ["Author", "作成者"],
    autoUpdate: ["Auto update", "自動更新"],
    autoUpdatePreview: ["Toggle auto preview update", "プレビューの自動更新を切り替え"],
    actions: ["Actions", "アクション"],
    all: ["All", "すべて"],
    any: ["Any", "いずれか"],
    always: ["always", "常に"],
    availability: ["Availability", "有効条件"],
    basicInfo: ["Basic Info", "基本情報"],
    businessRule: ["Business Rule", "業務ルール"],
    businessRules: ["Business Rules", "業務ルール"],
    businessRuleOrder: ["Check order", "判定順"],
    businessRuleOrderNote: ["Evaluate from top to bottom. The first violation ends the checks, and the applicable case determines what the action does next.", "上から順に判定し、最初の違反で残りの判定を打ち切ります。操作の後続処理は各分岐に従います。"],
    businessRuleReferences: ["Rule references", "参照元"],
    businessRuleReferencesNote: ["Checks identify where the rule can be evaluated. A listed case may receive the violation or be reached for other reasons.", "判定箇所はルールを適用し得る箇所です。記載された分岐には、違反のほかに別の原因からも到達し得ます。"],
    businessRuleCandidateNote: ["Candidate {order} in {rule}. A violation in any earlier check skips this candidate.", "{rule} の {order} 番目の判定候補です。先行する判定に違反があれば、この候補には進みません。"],
    businessRuleOrdinal: ["Order", "順序"],
    businessRuleViolationCondition: ["Violation condition", "違反条件"],
    businessRuleDefinedMessages: ["Defined messages", "定義メッセージ"],
    businessRuleNoMessage: ["None defined", "定義なし"],
    businessRuleRelation: ["Relationship", "関係"],
    businessRuleDirectCheck: ["Rule check", "業務ルールの判定"],
    businessRuleCandidate: ["Check candidate", "判定候補"],
    businessRuleViolationBranch: ["Possible violation branch", "違反が届き得る分岐"],
    businessRuleIncludesViolation: ["Includes violation", "違反を含み得る"],
    businessRuleStepDirect: ["Directly in step", "工程直下"],
    businessRuleCheckWhen: ["Check timing", "判定する時点"],
    businessRuleCheckPassed: ["If passed", "通過時"],
    businessRuleCheckViolation: ["If violated", "違反時"],
    case: ["Case", "ケース"],
    check: ["Check", "チェック"],
    clientCrossFieldValidations: ["Client Cross-field Validations", "クライアント複合項目検証"],
    clientFieldValidations: ["Client Field Validations", "クライアント単項目検証"],
    crossFieldValidations: ["Cross-field Validations", "複合項目検査"],
    columns: ["Columns", "列"],
    condition: ["Condition", "条件"],
    conditionAnd: ["and", "かつ"],
    conditionDisabledShort: ["disabled", "無効"],
    conditionEnabledShort: ["enabled", "有効"],
    conditionHiddenShort: ["hidden", "非表示"],
    conditionNot: ["not", "not"],
    conditions: ["Conditions", "条件"],
    conditionOr: ["or", "または"],
    conditionNotEvaluated: ["[not evaluated in preview]", "［プレビュー未評価］"],
    conditionVisibleShort: ["visible", "表示"],
    conditionWhenShort: ["when", "条件"],
    content: ["Content", "コンテンツ"],
    controlledActiveInThisState: ["active in this state", "この状態で有効"],
    controlledBy: ["controlled by", "制御元"],
    controlledContent: ["controlled content", "制御コンテンツ"],
    controlledInactiveInThisState: ["inactive in this state", "この状態で非有効"],
    contents: ["Contents", "目次"],
    contentsEmpty: ["No sections.", "表示できる章がありません。"],
    contentsError: ["Unable to build contents.", "目次を生成できませんでした。"],
    contentsLoading: ["Building contents...", "目次を生成しています..."],
    constraints: ["Constraints", "制約"],
    date: ["Date", "日付"],
    default: ["Default", "デフォルト"],
    defaultValue: ["Default Value", "デフォルト値"],
    definitionContent: ["Content", "差し込み内容"],
    definitionDefinitions: ["Definitions", "定義"],
    diagnostics: ["Diagnostics", "診断"],
    description: ["Description", "説明"],
    disabledWhen: ["Disabled When", "無効条件"],
    display: ["Display", "表示"],
    displayLayoutOnlyChanged: ["Only repeated specifications are hidden.", "既出の仕様のみ非表示"],
    displayCondition: ["Condition", "表示条件"],
    displayContentSpec: ["Display Content Spec", "表示内容仕様"],
    displayLocation: ["Location", "表示箇所"],
    displayReceives: ["receives", "受け取る"],
    displaySource: ["Source", "取得元"],
    displayUpdates: ["Display updates", "表示更新"],
    displayValue: ["Content", "表示内容"],
    displayedAt: ["Displayed at", "表示先"],
    displayedMessages: ["Displayed messages", "表示メッセージ"],
    element: ["Element", "画面要素"],
    elementSummary: ["Element Summary", "画面要素サマリー"],
    elements: ["Elements", "画面要素"],
    embeddedPreview: ["Embedded preview", "埋め込みプレビュー"],
    enabledWhen: ["Enabled When", "有効条件"],
    error: ["Error", "エラー"],
    errorCode: ["Error Code", "エラーコード"],
    errorCodes: ["Error Codes", "エラーコード"],
    feedback: ["Status Display", "状態表示"],
    field: ["Field", "項目"],
    fieldValidations: ["Field Validations", "単項目検査"],
    fieldValidationSequence: ["Input validation", "入力検査"],
    fieldValidationSequenceNote: ["Check each field up to its first violation. Checks for other fields continue independently.", "各欄で最初の違反まで検査します。他の欄の検査は引き続き行います。"],
    fieldValidationCandidateCodes: ["Possible error codes", "エラーコード候補"],
    fieldValidationReferences: ["Referenced by", "参照元"],
    fieldValidationReferenceOrder: ["Position {order}", "{order}番目"],
    fields: ["Fields", "項目"],
    format: ["Format", "表示形式"],
    formGroups: ["Form Groups", "フォームグループ"],
    formControls: ["Form Controls", "フォーム要素"],
    fragmentContent: ["Fragment / Content", "差し替え内容"],
    actionStartState: ["Start state", "開始状態"],
    elementLabel: ["Element label", "要素の表示名"],
    formName: ["Form name", "フォーム名"],
    formSubmission: ["Form submission", "フォーム送信"],
    from: ["From", "遷移元"],
    history: ["History", "変更履歴"],
    hideContents: ["Hide contents", "目次を隠す"],
    id: ["ID", "ID"],
    initial: ["initial", "初期"],
    initialValueSource: ["Value", "値"],
    input: ["Input", "入力"],
    inputFormSpec: ["Input Form Spec", "入力フォーム仕様"],
    inputRequired: ["Required", "必須"],
    inputSpec: ["Spec", "仕様"],
    inputs: ["Inputs", "入力"],
    items: ["Items", "項目"],
    kind: ["Kind", "種別"],
    label: ["Label", "表示名"],
    labelSrc: ["Label Source", "表示名参照元"],
    layout: ["Layout", "レイアウト"],
    layouts: ["Layouts", "レイアウト"],
    level: ["Level", "レベル"],
    line: ["Line", "行"],
    locale: ["Locale", "ロケール"],
    loaded: ["loaded", "読み込み済み"],
    marker: ["Marker", "番号"],
    markerVisibility: ["Marker visibility", "マーカー表示"],
    mermaidHideSource: ["Hide source", "ソースを隠す"],
    mermaidUnavailable: ["Mermaid is unavailable.", "Mermaid を読み込めませんでした。"],
    mermaidRenderFailed: ["Unable to render Mermaid diagram.", "Mermaid 図を描画できませんでした。"],
    mermaidRendering: ["Rendering Mermaid diagram...", "Mermaid 図を描画しています..."],
    diagramZoomOut: ["Zoom out", "縮小"],
    diagramZoomIn: ["Zoom in", "拡大"],
    diagramFitWidth: ["Fit width", "幅に合わせる"],
    mermaidShowSource: ["Show source", "ソースを表示"],
    markers: ["Markers", "マーカー"],
    message: ["Message", "メッセージ"],
    missing: ["missing", "未検出"],
    model: ["Model", "モデル"],
    name: ["Name", "名前"],
    navigation: ["Navigation", "ナビゲーション"],
    noVisibleElements: ["No visible elements", "表示される要素はありません"],
    notPlacedInCurrentLayout: ["not placed in current layout", "現在のレイアウトに未配置"],
    none: ["None.", "なし。"],
    notes: ["Notes", "備考"],
    freeFormSections: ["Free-form Sections", "自由記述セクション"],
    object: ["Object", "対象"],
    options: ["Options", "選択肢"],
    other: ["Other", "その他"],
    otherMetadata: ["Other Metadata", "その他メタ情報"],
    outcome: ["Outcome", "結果"],
    overview: ["Overview", "概要"],
    owner: ["Owner", "担当"],
    partial: ["Partial", "partial"],
    partialReferences: ["Partial References", "Partial参照"],
    partialUpdates: ["Partial Updates", "部分更新"],
    path: ["Path", "パス"],
    preview: ["Preview", "プレビュー"],
    previewUpdate: ["Preview update", "プレビュー更新"],
    process: ["Process", "処理"],
    processContent: ["content", "内容"],
    processContinue: ["continue process", "処理を継続"],
    processDescription: ["description", "説明"],
    processDisplay: ["display", "表示"],
    processEffect: ["effect", "効果"],
    processElement: ["element", "要素"],
    processMessage: ["message", "メッセージ"],
    processFragment: ["fragment", "フラグメント"],
    processGroup: ["group", "グループ"],
    processMode: ["mode", "モード"],
    processModalOverlay: ["modal overlay", "モーダルオーバーレイ"],
    processNavigateTo: ["navigate to", "画面遷移"],
    processOverlay: ["overlay", "オーバーレイ"],
    processParallelGroup: ["Parallel group", "並列グループ"],
    branchName: [" “{name}”", "「{name}」"],
    branchResponse: ["Response: {source}", "レスポンス：{source}"],
    branchValidation: ["Validation result: {source}", "検証結果：{source}"],
    branchDispatch: ["Dispatch results", "送信結果で分岐"],
    branchCases: ["Cases for {source}", "{source}のケース"],
    processReceive: ["receive", "受信"],
    processRequest: ["request", "リクエスト"],
    requestSupersessionScope: ["Request supersession scope", "競合範囲"],
    requestSupersessionEarlier: ["Earlier requests", "先行要求の扱い"],
    requestSupersessionDispatch: ["Starting a new request cancels the earlier in-flight request in the same scope. Apply only the last request's result. If the new operation stops before sending, the earlier request remains eligible.", "新しい要求の送信開始時に同じ範囲の先行通信を中止し、最後に送った要求の結果だけを反映します。新しい操作が送信前に止まった場合は先行要求が有効です。"],
    requestSupersessionParticipants: ["Requests in the same scope", "同じ範囲の操作"],
    requestSupersessionReceivers: ["Response handling", "応答処理"],
    requestSupersessionSources: ["Request sources", "送信元"],
    requestSupersessionUnscoped: ["No supersession scope declared", "競合範囲の指定なし"],
    requestSupersessionResult: ["Result to apply", "反映対象"],
    requestSupersessionSourceLine: ["line {line}", "{line}行"],
    requestSupersessionApplied: ["Apply only the result of the last request sent in each declared scope. Clear the waiting indicator when that result is applied. If it fails, keep earlier successes excluded.", "指定された範囲ごとに最後に送った要求の結果だけを反映し、その時点で待機表示を解除します。最後の要求が失敗しても、先行要求の成功結果は採用しません。"],
    requestSupersessionIgnored: ["Within a declared scope, discard earlier successes, failures, and cancellation notices before classifying the result. They leave the display, state, waiting indicator, URL, history, and scroll position as they are.", "指定された範囲内の先行要求の成功・失敗・中止通知は結果の分類前に除外します。表示・状態・待機表示・URL・履歴・スクロール位置は変わりません。"],
    responseSource: ["Response source", "受信元"],
    responseCondition: ["Response condition", "応答条件"],
    processResponse: ["response", "レスポンス"],
    processServer: ["server", "サーバ"],
    processSetState: ["set state", "状態更新"],
    processSkipWhen: ["skip when", "スキップ条件"],
    processStop: ["stop process", "処理を停止"],
    processToastOverlay: ["toast overlay", "トースト表示領域"],
    processUpdate: ["update", "更新"],
    processWhen: ["when", "実行条件"],
    properties: ["Properties", "属性"],
    project: ["Project", "プロジェクト"],
    projectOverview: ["Project Overview", "プロジェクト概要"],
    projectNotes: ["Project Notes", "プロジェクト備考"],
    projectTransitionDiagram: ["Project Transition Diagram", "プロジェクト遷移図"],
    projectTransitions: ["Project Transitions", "プロジェクト遷移"],
    purpose: ["Purpose", "目的"],
    parameters: ["Parameters", "パラメータ"],
    params: ["Params", "パラメータ"],
    required: ["Required", "必須"],
    requiredNo: ["no", "いいえ"],
    requiredYes: ["yes", "はい"],
    request: ["Request", "リクエスト"],
    repeatSource: ["Repeat source", "反復元"],
    repeatRowsUnevaluated: ["[rows not supplied]", "［行の提示なし］"],
    repeatValueUnevaluated: ["[value not evaluated]", "［値は未評価］"],
    repeatChoiceMode: ["Multiple selection when", "複数選択の条件"],
    repeatChoiceModeUnevaluated: ["[selection mode not evaluated]", "［選択方式は未評価］"],
    repeatChoiceSelected: ["Selected", "選択済み"],
    repeatChoiceUnselected: ["Unselected", "未選択"],
    repeatOptionsUnevaluated: ["[options not evaluated]", "［候補は未評価］"],
    repeatSelection: ["Selected field", "選択状態の項目"],
    repeatSelectionUnevaluated: ["[selection not evaluated]", "［選択状態は未評価］"],
    references: ["References", "参照設計書"],
    readonly: ["Read-only", "読み取り専用"],
    refresh: ["Refresh", "更新"],
    refreshPreview: ["Refresh preview", "プレビューを更新"],
    responses: ["Responses", "レスポンス"],
    result: ["Result", "結果"],
    repeated: ["Repeated", "既出"],
    rootLayouts: ["Root Layouts", "ルートレイアウト"],
    route: ["Route", "ルート"],
    routeParameters: ["Route Parameters", "ルートパラメータ"],
    run: ["Run", "実行"],
    rows: ["Rows", "行数"],
    rule: ["Rule", "ルール"],
    rules: ["Rules", "ルール"],
    ruleText: ["Rule Text", "ルール内容"],
    setting: ["Setting", "設定"],
    settingItems: ["Setting/Items", "設定/項目"],
    settings: ["Settings", "設定"],
    screen: ["Screen", "画面"],
    screens: ["Screens", "画面"],
    screenTransitions: ["Screen Transitions", "画面遷移"],
    severity: ["Severity", "重要度"],
    sample: ["Sample", "サンプル"],
    scenarioSamples: ["Scenario Preview Data", "シナリオプレビューデータ"],
    scenarioSampleRowsUnit: ["rows", "行"],
    scope: ["Scope", "範囲"],
    sideEffects: ["Side effects", "副作用"],
    showRepeatedContent: ["Show repeated content", "既出を表示"],
    showContents: ["Show contents", "目次を表示"],
    sourceJumpHint: ["Double-click or press Enter to jump to source", "ダブルクリックまたは Enter でソースへ移動"],
    sourceJumpUnavailable: ["Source location unavailable", "ソース位置を利用できません"],
    slot: ["Slot", "スロット"],
    slots: ["Slots", "スロット"],
    src: ["Source", "参照元"],
    state: ["State", "状態"],
    stateChanges: ["State Changes", "状態変更"],
    stateComparison: ["State comparison", "状態比較"],
    comparisonSelected: ["selected", "選択中"],
    repeatedGuide: ["Previously documented rows, markers and automatic events are hidden throughout this document.", "文書全体で既出の仕様行・番号・自動イベントを省略しています。"],
    comparisonOpen: ["open", "展開"],
    comparisonGuide: ["Changing placements in the default preview. — No listed elements. ↳ Scenario. See each view for display updates.", "既定のプレビューで配置が変わる領域を示します。— は対象要素なし、↳ はシナリオです。display による更新は各ビューで確認できます。"],
    stateFlow: ["State Flow", "状態遷移図"],
    stateTransitionAxisDescription: ["Rows are From states; columns are To states.", "行は From 状態、列は To 状態です。"],
    stateTransitionTableReference: ["See State Transitions for details.", "詳細は状態遷移表を参照"],
    stateTransitionNotes: ["State Notes", "状態補足"],
    stateViews: ["State Views", "状態ビュー"],
    states: ["States", "状態"],
    status: ["Status", "ステータス"],
    statusIdMismatch: ["id mismatch", "ID不一致"],
    statusWrongType: ["wrong type", "種別不一致"],
    submit: ["Submit", "送信"],
    systemEvents: ["System Events", "自動イベント"],
    target: ["Target", "対象"],
    targetType: ["Target Type", "対象種別"],
    template: ["Template", "テンプレート"],
    templates: ["Templates", "テンプレート"],
    templateReference: ["Template", "テンプレート"],
    textValue: ["Text / Value", "テキスト / 値"],
    title: ["Title", "タイトル"],
    to: ["To", "遷移先"],
    toggleContents: ["Toggle contents", "目次を切り替え"],
    toggleMarker: ["Toggle markers", "マーカーを切り替え"],
    tone: ["Tone", "意味"],
    trigger: ["Trigger", "トリガー"],
    triggeredBy: ["Triggered by", "発生元"],
    transitions: ["Transitions", "遷移"],
    triggeredActions: ["Triggered Actions", "関連アクション"],
    type: ["Type", "種別"],
    update: ["Update", "更新"],
    url: ["URL", "URL"],
    validation: ["Validation", "検証"],
    validationRules: ["Validations", "Validations"],
    validationRunClient: ["Client", "クライアント"],
    validationRunServer: ["Server", "サーバー"],
    validationRunUnspecified: ["Unspecified", "未指定"],
    value: ["Value", "値"],
    valueModel: ["Value / Source", "値 / 参照元"],
    version: ["Version", "バージョン"],
    view: ["View", "表示"],
    viewContext: ["View Context", "View Context"],
    viewContexts: ["View Context", "View Context"],
    viewContextSamples: ["View Context Samples", "View Context Samples"],
    viewport: ["Viewport", "ビューポート"],
    when: ["When", "条件"],
    visibleWhen: ["Condition", "条件"],
    wireframe: ["Wireframe", "ワイヤーフレーム"]
  };
  const en = {} as RendererMessages;
  const ja = {} as RendererMessages;
  for (const key of Object.keys(pairs) as MessageKey[]) {
    [en[key], ja[key]] = pairs[key];
  }
  return { en, ja };
}

const dictionaries = buildDictionaries();
const supportedMessageKeys = new Set(Object.keys(dictionaries.en));
export function resolveLocale(locale: string | undefined): MarkVSpecLocale {
  return locale?.toLowerCase().startsWith("ja") ? "ja" : "en";
}

export function messagesForLocale(locale: string | undefined): RendererMessages {
  return dictionaries[resolveLocale(locale)];
}

export function supportedRendererMessageKeys(): RendererMessageKey[] {
  return [...supportedMessageKeys].sort() as RendererMessageKey[];
}
