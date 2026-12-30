import type { MarkVSpecDiagnostic, MarkVSpecDiagnosticSeverity } from "./types.js";

export type MarkVSpecDiagnosticCode =
  | "frontMatter.missingYaml"
  | "frontMatter.missingRequired"
  | "section.recommendedOrder"
  | "ruleCheck.emptyFirstViolation"
  | "ruleCheck.duplicateFirstViolation"
  | "ruleCheck.selfFirstViolation"
  | "ruleCheck.missingFirstViolation"
  | "ruleCheck.nestedFirstViolation"
  | "ruleCheck.missingCheckRule"
  | "ruleCheck.missingIncludedRule"
  | "ruleCheck.includesWithoutReceive"
  | "ruleCheck.ambiguousIncludedCheck"
  | "ruleCheck.missingIncludedCheck"
  | "condition.commaSeparatedStates"
  | "layout.missingViewport"
  | "layout.groupIgnoredWithoutViewport"
  | "layout.invalidWrap"
  | "layout.unsupportedItemsEntry"
  | "layout.wrapRequiresMetadata"
  | "layout.wrapRequiresRow"
  | "repeat.missingSource"
  | "repeat.nestedLayout"
  | "repeat.invalidProperty"
  | "choiceGroup.missingMode"
  | "choiceGroup.invalidOptions"
  | "choiceGroup.duplicateOptionId"
  | "choiceGroup.multipleSelected"
  | "previewScenario.samplesMissingLayout"
  | "previewScenario.samplesNonRepeatingLayout"
  | "previewScenario.invalidRepeatRows"
  | "element.unknownType"
  | "action.missingTrigger"
  | "action.invalidTrigger"
  | "action.rowFrom.placement"
  | "action.rowFrom.duplicate"
  | "action.rowFrom.elementId"
  | "action.rowFrom.receive"
  | "action.rowFrom.undefinedElement"
  | "action.rowFrom.wrongAction"
  | "action.rowFrom.outsideRepeat"
  | "action.rowFrom.ambiguous"
  | "action.rowFrom.scope"
  | "action.request.supersedePlacement"
  | "action.request.supersedeDuplicate"
  | "action.request.supersedeMultipleRequests"
  | "action.request.supersedeLayoutId"
  | "action.request.supersedeMissingLayout"
  | "action.process.multipleExecutionDetails"
  | "action.process.mixesExecutionDetailAndImmediateEffects"
  | "action.process.mixesResultClassificationAndImmediateEffects"
  | "action.parallelProcess.caseShouldNotSetStateOrNavigate"
  | "action.process.inlineDisplay"
  | "action.process.missingElementBullet"
  | "action.process.updateElement"
  | "action.process.caseResponseWithoutReceive"
  | "unrepresented-source-text"
  | "partial.referenceMissing"
  | "validation.ruleMissingElement"
  | "validation.invalidRun"
  | "validation.duplicateRun"
  | "fieldValidation.placement"
  | "fieldValidation.fieldId"
  | "fieldValidation.firstViolationPlacement"
  | "fieldValidation.duplicateFirstViolation"
  | "fieldValidation.firstViolationValue"
  | "fieldValidation.missingFirstViolation"
  | "fieldValidation.emptyFirstViolation"
  | "fieldValidation.validationId"
  | "fieldValidation.duplicateField"
  | "fieldValidation.undefinedField"
  | "fieldValidation.nonInputField"
  | "fieldValidation.duplicateValidation"
  | "fieldValidation.undefinedValidation"
  | "previewScenario.missingState"
  | "previewScenario.samplesMissingElement";

type DiagnosticParams = Record<string, string | number | boolean>;
type DiagnosticTemplate = (params: DiagnosticParams) => string;
type DiagnosticTranslations = { en: DiagnosticTemplate; ja: DiagnosticTemplate };

const diagnosticMessageTemplates: Record<MarkVSpecDiagnosticCode, DiagnosticTranslations> = {
  "repeat.missingSource": {
    en: (p) => `Layout ${param(p, "layoutId")} requires src under repeat.`,
    ja: (p) => `Layout ${param(p, "layoutId")} の repeat に src を指定してください。`
  },
  "repeat.nestedLayout": {
    en: (p) => `Layout ${param(p, "layoutId")} repeats inside repeating Layout ${param(p, "parentId")}. Only one level of Layout repetition is supported.`,
    ja: (p) => `Layout ${param(p, "layoutId")} は反復する Layout ${param(p, "parentId")} の内側で反復しています。Layout の反復は1段まで指定できます。`
  },
  "repeat.invalidProperty": {
    en: (p) => `Layout ${param(p, "layoutId")} has an invalid repeat entry: ${param(p, "property")}. Write repeat: before Items on an L-* Layout and nest one src: under it.`,
    ja: (p) => `Layout ${param(p, "layoutId")} の repeat の指定が無効です（${param(p, "property")}）。L-* の Items の前に repeat: を書き、その下に src: を1つ指定してください。`
  },
  "choiceGroup.missingMode": {
    en: (p) => `ChoiceGroup ${param(p, "elementId")} requires multiple when with a row condition.`,
    ja: (p) => `ChoiceGroup ${param(p, "elementId")} の multiple when に行条件を指定してください。`
  },
  "choiceGroup.invalidOptions": {
    en: (p) => `ChoiceGroup ${param(p, "elementId")} has an invalid options entry: ${param(p, "property")}. Write the row collection under src and candidate field names under label, value, and optional selected.`,
    ja: (p) => `ChoiceGroup ${param(p, "elementId")} の options の指定が無効です（${param(p, "property")}）。src に行内の候補一覧、label、value、必要に応じて selected に候補内の属性名を書いてください。`
  },
  "choiceGroup.duplicateOptionId": {
    en: (p) => `ChoiceGroup ${param(p, "elementId")} in Layout ${param(p, "layoutId")} repeats candidate ID ${param(p, "candidateId")} in one row.`,
    ja: (p) => `Layout ${param(p, "layoutId")} の ChoiceGroup ${param(p, "elementId")} の同じ行で、候補 ID ${param(p, "candidateId")} が重複しています。`
  },
  "choiceGroup.multipleSelected": {
    en: (p) => `Single-choice ChoiceGroup ${param(p, "elementId")} in Layout ${param(p, "layoutId")} has more than one selected candidate in a row.`,
    ja: (p) => `Layout ${param(p, "layoutId")} の単一選択の ChoiceGroup ${param(p, "elementId")} で、同じ行に選択済みの候補が複数あります。`
  },
  "previewScenario.samplesMissingLayout": {
    en: (p) => `Preview Scenario ${param(p, "scenario")} references missing sample Layout ${param(p, "layoutId")}.`,
    ja: (p) => `Preview Scenario ${param(p, "scenario")} のサンプルが参照する Layout ${param(p, "layoutId")} は定義されていません。`
  },
  "previewScenario.samplesNonRepeatingLayout": {
    en: (p) => `Preview Scenario ${param(p, "scenario")} sample target ${param(p, "layoutId")} requires a repeating Layout.`,
    ja: (p) => `Preview Scenario ${param(p, "scenario")} のサンプル対象 ${param(p, "layoutId")} は反復する Layout を指定してください。`
  },
  "previewScenario.invalidRepeatRows": {
    en: (p) => `Preview Scenario ${param(p, "scenario")} sample for ${param(p, "layoutId")} has an invalid row entry: ${param(p, "entry")}. Use rows: [] for zero rows or list row: entries under rows:.`,
    ja: (p) => `Preview Scenario ${param(p, "scenario")} の ${param(p, "layoutId")} のサンプル行の指定が無効です（${param(p, "entry")}）。0件は rows: []、行がある場合は rows: の下に row: を並べます。`
  },
  "frontMatter.missingYaml": {
    en: () => "Missing YAML Front Matter.",
    ja: () => "YAML Front Matter がありません。ファイル先頭に --- で囲んだ id/type/title を追加してください。"
  },
  "frontMatter.missingRequired": {
    en: (params) => `Missing required Front Matter field: ${param(params, "field")}.`,
    ja: (params) => `必須 Front Matter field ${param(params, "field")} がありません。YAML Front Matter に ${param(params, "field")}: ... を追加してください。`
  },
  "section.recommendedOrder": {
    en: (params) => `Section ## ${param(params, "section")} appears after a later section. Recommended order is ${param(params, "order")}.`,
    ja: (params) => `Section ## ${param(params, "section")} が推奨順より後にあります。推奨順は ${param(params, "order")} です。`
  },
  "ruleCheck.emptyFirstViolation": {
    en: (params) => `Rule ${param(params, "ruleId")} first violation must list at least one individual rule.`,
    ja: (params) => `ルール ${param(params, "ruleId")} の first violation に個別ルールを1件以上指定してください。`
  },
  "ruleCheck.duplicateFirstViolation": {
    en: (params) => `Rule ${param(params, "ruleId")} first violation repeats ${param(params, "targetId")}.`,
    ja: (params) => `ルール ${param(params, "ruleId")} の first violation に ${param(params, "targetId")} が重複しています。`
  },
  "ruleCheck.selfFirstViolation": {
    en: (params) => `Rule ${param(params, "ruleId")} cannot list itself in first violation.`,
    ja: (params) => `ルール ${param(params, "ruleId")} は自身を first violation に指定できません。`
  },
  "ruleCheck.missingFirstViolation": {
    en: (params) => `Rule ${param(params, "ruleId")} first violation references undefined rule ${param(params, "targetId")} in this document.`,
    ja: (params) => `ルール ${param(params, "ruleId")} の first violation が参照するルール ${param(params, "targetId")} は、この文書に定義されていません。`
  },
  "ruleCheck.nestedFirstViolation": {
    en: (params) => `Rule ${param(params, "ruleId")} first violation cannot list ${param(params, "targetId")}, which also declares first violation.`,
    ja: (params) => `ルール ${param(params, "ruleId")} の first violation に、first violation を持つ ${param(params, "targetId")} は指定できません。`
  },
  "ruleCheck.missingCheckRule": {
    en: (params) => `Check references undefined rule ${param(params, "ruleId")} in this document.`,
    ja: (params) => `check が参照するルール ${param(params, "ruleId")} は、この文書に定義されていません。`
  },
  "ruleCheck.missingIncludedRule": {
    en: (params) => `Includes violation references undefined rule ${param(params, "ruleId")} in this document.`,
    ja: (params) => `includes violation が参照するルール ${param(params, "ruleId")} は、この文書に定義されていません。`
  },
  "ruleCheck.includesWithoutReceive": {
    en: () => "Includes violation requires a case in a Process with receive.response.",
    ja: () => "includes violation は receive.response を持つ Process の case に置いてください。"
  },
  "ruleCheck.ambiguousIncludedCheck": {
    en: (params) => `Includes violation for ${param(params, "ruleId")} cannot identify a unique check in the source named by receive.response.`,
    ja: (params) => `includes violation の ${param(params, "ruleId")} に対応する check を receive.response の参照先で一意に特定できません。`
  },
  "ruleCheck.missingIncludedCheck": {
    en: (params) => `Includes violation for ${param(params, "ruleId")} has no matching check in the source named by receive.response.`,
    ja: (params) => `includes violation の ${param(params, "ruleId")} に対応する check が receive.response の参照先にありません。`
  },
  "condition.commaSeparatedStates": {
    en: (params) => `Preview cannot evaluate the comma-separated states in "${param(params, "condition")}". Repeat "${param(params, "key")}" on a separate line for each state.`,
    ja: (params) => `「${param(params, "condition")}」のように状態名をカンマで区切ると、プレビューで条件を評価できません。状態ごとに「${param(params, "key")}」を別の行に書いてください。`
  },
  "layout.missingViewport": {
    en: () => "Layout section must specify a viewport, for example ## Layout: mobile.",
    ja: () => "Layout section に viewport がありません。## Layout: mobile のように viewport を指定してください。"
  },
  "layout.groupIgnoredWithoutViewport": {
    en: () => "Layout group is ignored because its Layout section has no viewport.",
    ja: () => "Layout section に viewport がないため、この Layout group は無視されます。親 section を ## Layout: mobile のように直してください。"
  },
  "layout.unsupportedItemsEntry": {
    en: (params) => `Layout ${param(params, "layoutId")} has unsupported Items entry: ${param(params, "entry")}.`,
    ja: (params) => `Layout ${param(params, "layoutId")} の Items entry ${param(params, "entry")} はサポートされていません。Items には L-* または E-* を指定してください。`
  },
  "layout.invalidWrap": {
    en: (params) => `Layout ${param(params, "layoutId")} wrap must be true or false.`,
    ja: (params) => `Layout ${param(params, "layoutId")} の wrap には true または false を指定してください。`
  },
  "layout.wrapRequiresMetadata": {
    en: (params) => `Layout ${param(params, "layoutId")} must declare wrap before #### Items.`,
    ja: (params) => `Layout ${param(params, "layoutId")} の wrap は #### Items より前に書いてください。`
  },
  "layout.wrapRequiresRow": {
    en: (params) => `Layout ${param(params, "layoutId")} can use wrap only with row.`,
    ja: (params) => `Layout ${param(params, "layoutId")} で wrap を指定できるのは row の場合だけです。`
  },
  "element.unknownType": {
    en: (params) => `Unknown element type: ${param(params, "type")}.`,
    ja: (params) => `Element type ${param(params, "type")} は未定義です。Button/Input/Text/Table などのサポート済み type を使ってください。`
  },
  "action.missingTrigger": {
    en: (params) => `Action ${param(params, "actionId")} has no trigger. Add Element action:, a ## Events entry with page.load or partial.render, or receive A-ActionId.P-marker.response.`,
    ja: (params) => `Action ${param(params, "actionId")} に trigger がありません。Element action:、## Events の page.load / partial.render、または receive A-ActionId.P-marker.response を追加してください。`
  },
  "action.invalidTrigger": {
    en: (params) => `Action ${param(params, "actionId")} has invalid trigger ${param(params, "trigger")}. Expected Element action:, ## Events page.load or partial.render, or A-ActionId.P-marker.response.`,
    ja: (params) => `Action ${param(params, "actionId")} の trigger ${param(params, "trigger")} は不正です。Element action:、## Events の page.load / partial.render、または A-ActionId.P-marker.response のいずれかにしてください。`
  },
  "action.rowFrom.placement": {
    en: () => `Write row from: as a single bullet directly under a Process heading.`,
    ja: () => `row from: は工程見出しの直下に子項目のない箇条書きで書いてください。`
  },
  "action.rowFrom.duplicate": {
    en: () => `Declare row from: only once per Process.`,
    ja: () => `row from: は工程ごとに1件だけ指定してください。`
  },
  "action.rowFrom.elementId": {
    en: () => `Specify exactly one Element ID (E-*) after row from:.`,
    ja: () => `row from: の後に要素 ID（E-*）を1件指定してください。`
  },
  "action.rowFrom.receive": {
    en: () => `A receiving Process cannot use row from:. Use data supplied with the response.`,
    ja: () => `受信する工程では row from: を使えません。応答で受け取ったデータを使ってください。`
  },
  "action.rowFrom.undefinedElement": {
    en: (p) => `Element ${param(p, "elementId")} referenced by row from: is undefined.`,
    ja: (p) => `row from: が参照する要素 ${param(p, "elementId")} は未定義です。`
  },
  "action.rowFrom.wrongAction": {
    en: (p) => `Element ${param(p, "elementId")} does not trigger ${param(p, "actionId")}.`,
    ja: (p) => `要素 ${param(p, "elementId")} は ${param(p, "actionId")} を発火しません。`
  },
  "action.rowFrom.outsideRepeat": {
    en: (p) => `Element ${param(p, "elementId")} has no placement within a repeating Layout${param(p, "viewports") ? ` in ${param(p, "viewports")}` : ""}.`,
    ja: (p) => `要素 ${param(p, "elementId")} は${param(p, "viewports") ? ` ${param(p, "viewports")} で` : ""}反復 Layout 内に配置されていません。`
  },
  "action.rowFrom.ambiguous": {
    en: (p) => `Element ${param(p, "elementId")} has multiple placements in ${param(p, "viewports")}. The clicked row is ambiguous.`,
    ja: (p) => `要素 ${param(p, "elementId")} が ${param(p, "viewports")} に複数配置され、押した行の反復元を特定できません。`
  },
  "action.rowFrom.scope": {
    en: (p) => `${param(p, "value")} requires row from: in the same Process.`,
    ja: (p) => `${param(p, "value")} を使う工程の直下に row from: を指定してください。`
  },
  "action.request.supersedePlacement": {
    en: () => "Write supersede requests in: directly under the Process request:, at the same depth as method: and path:. Use a single bullet with no nested entries.",
    ja: () => "supersede requests in: は Process の request: 直下で、method: や path: と同じ深さに、子項目のない箇条書きとして1行で書いてください。"
  },
  "action.request.supersedeDuplicate": {
    en: () => "Write supersede requests in: only once under each request:.",
    ja: () => "同じ request: の直下に supersede requests in: は1行だけ書いてください。"
  },
  "action.request.supersedeMultipleRequests": {
    en: () => "A Process with supersede requests in: can contain only one request: block. Put each request in a separate Process.",
    ja: () => "supersede requests in: を使う Process には request: を1つだけ書けます。要求ごとに Process を分けてください。"
  },
  "action.request.supersedeLayoutId": {
    en: () => "Specify exactly one Layout ID (L-*) after supersede requests in:.",
    ja: () => "supersede requests in: の後に Layout ID（L-*）を1件指定してください。"
  },
  "action.request.supersedeMissingLayout": {
    en: (params) => `Layout ${param(params, "layoutId")} referenced by supersede requests in: is undefined in this document.`,
    ja: (params) => `supersede requests in: が参照する Layout ${param(params, "layoutId")} はこの文書に定義されていません。`
  },
  "action.process.multipleExecutionDetails": {
    en: (params) => `Action ${param(params, "actionId")} process step ${param(params, "stepLabel")} contains multiple execution detail blocks (${param(params, "details")}). Split them into separate Process steps.`,
    ja: (params) => `Action ${param(params, "actionId")} の Process step ${param(params, "stepLabel")} に複数の実行 detail (${param(params, "details")}) があります。別々の Process step に分けてください。`
  },
  "action.process.mixesExecutionDetailAndImmediateEffects": {
    en: (params) => `Action ${param(params, "actionId")} process step ${param(params, "stepLabel")} mixes an execution detail with direct immediate effects. Move effects under a case or split the Process.`,
    ja: (params) => `Action ${param(params, "actionId")} の Process step ${param(params, "stepLabel")} で、実行 detail と直接の immediate effect が混在しています。effect は case 配下へ移すか、Process を分けてください。`
  },
  "action.process.mixesResultClassificationAndImmediateEffects": {
    en: (params) => `Action ${param(params, "actionId")} process step ${param(params, "stepLabel")} mixes result classification with direct immediate effects. Put effects under the classified case.`,
    ja: (params) => `Action ${param(params, "actionId")} の Process step ${param(params, "stepLabel")} で、result 分類と直接の immediate effect が混在しています。effect は分類された case 配下へ移してください。`
  },
  "action.parallelProcess.caseShouldNotSetStateOrNavigate": {
    en: (params) => `Action ${param(params, "actionId")} parallel process step ${param(params, "stepName")} case ${param(params, "result")} should not set state or navigate. Use a Resolve step for final transitions.`,
    ja: (params) => `Action ${param(params, "actionId")} の parallel Process step ${param(params, "stepName")} case ${param(params, "result")} では state や navigate を設定しないでください。最終遷移は Resolve step に任せてください。`
  },
  "action.process.inlineDisplay": {
    en: (params) => `Unexpected text follows "display:" in action ${param(params, "actionId")}, step ${param(params, "step")}, case ${param(params, "result")}. Put "- target:" and one of "- element:", "- message:" or "- partial:" on separate lines below "display:".`,
    ja: (params) => `${param(params, "actionId")} の ${param(params, "step")}、case ${param(params, "result")}。display: の後に文章は書けません。display: の下に「- target:」と「- element:」「- message:」「- partial:」のいずれか1つを別の行に書いてください。`
  },
  "action.process.missingElementBullet": {
    en: (params) => params.hasContent
      ? `The list marker before "element:" is missing in action ${param(params, "actionId")}, step ${param(params, "step")}, case ${param(params, "result")}. Under "display:", keep "- target:" and exactly one content bullet. Remove the extra line.`
      : `The list marker before "element:" is missing in action ${param(params, "actionId")}, step ${param(params, "step")}, case ${param(params, "result")}. Align "- element:" with "- target:" under "display:".`,
    ja: (params) => params.hasContent
      ? `${param(params, "actionId")} の ${param(params, "step")}、case ${param(params, "result")}。この element: は箇条書きになっていません。display: の下には「- target:」と表示内容を1つだけ残し、不要な行を削除してください。`
      : `${param(params, "actionId")} の ${param(params, "step")}、case ${param(params, "result")}。element: の前に「- 」がありません。display: の下で「- target:」と同じ深さに「- element:」を書いてください。`
  },
  "action.process.updateElement": {
    en: (params) => `The "update:" block cannot contain "element:" in action ${param(params, "actionId")}, step ${param(params, "step")}, case ${param(params, "result")}. To show an element, use a "display:" block with separate "- target:" and "- element:" bullets.`,
    ja: (params) => `${param(params, "actionId")} の ${param(params, "step")}、case ${param(params, "result")}。update: では element: を使えません。要素を表示するには display: の下に「- target:」と「- element:」を別の行に書いてください。`
  },
  "action.process.caseResponseWithoutReceive": {
    en: (params) => `Action ${param(params, "actionId")} process step ${param(params, "stepLabel")} case ${param(params, "result")} uses response without receiving a response. Use description for validation, branching, sent, send-failed, or other non-response case explanations.`,
    ja: (params) => `Action ${param(params, "actionId")} の Process step ${param(params, "stepLabel")} case ${param(params, "result")} は response を受信していないのに response を使っています。validation、branching、sent、send-failed など response 以外の説明には description を使ってください。`
  },
  "unrepresented-source-text": {
    en: (params) => `This source line is not represented in MarkVSpec output: ${param(params, "text")}. Move it to Notes/overview or a supported property, or add DSL support for this kind of text.`,
    ja: (params) => `この source line は MarkVSpec の出力に表現されていません: ${param(params, "text")}。Notes/overview またはサポート済み property に移すか、この種類の text に対する DSL support を追加してください。`
  },
  "partial.referenceMissing": {
    en: (params) => `Partial reference ${param(params, "partialId")} is not defined in Front Matter references.partials.`,
    ja: (params) => `Partial reference ${param(params, "partialId")} が Front Matter references.partials に定義されていません。references.partials に ${param(params, "partialId")}: <path> を追加してください。`
  },
  "validation.invalidRun": {
    en: (params) => `Validation ${param(params, "validationId")} run ${JSON.stringify(param(params, "value"))} is invalid. Use one value, client or server.`,
    ja: (params) => `検査 ${param(params, "validationId")} の run に ${JSON.stringify(param(params, "value"))} は指定できません。client または server を1つ指定してください。`
  },
  "validation.duplicateRun": {
    en: (params) => `Specify run: only once in Validation ${param(params, "validationId")}.`,
    ja: (params) => `検査 ${param(params, "validationId")} の run は1行だけ指定してください。`
  },
  "fieldValidation.placement": {
    en: () => "Write validations for field: directly under a Process.",
    ja: () => "validations for field: は工程の直下に書いてください。"
  },
  "fieldValidation.fieldId": {
    en: () => "Specify one input element ID (E-*) after validations for field:.",
    ja: () => "validations for field: の後に入力要素 ID（E-*）を1件指定してください。"
  },
  "fieldValidation.firstViolationPlacement": {
    en: () => "Write first violation: directly under validations for field:.",
    ja: () => "first violation: は validations for field: の直下に書いてください。"
  },
  "fieldValidation.duplicateFirstViolation": {
    en: (params) => `Specify first violation: only once for input ${param(params, "fieldId")}.`,
    ja: (params) => `入力欄 ${param(params, "fieldId")} の first violation: は1つだけ指定してください。`
  },
  "fieldValidation.firstViolationValue": {
    en: () => "Leave first violation: without an inline value and list Validation IDs underneath it.",
    ja: () => "first violation: の行には値を書かず、その下の箇条書きに検査 ID を並べてください。"
  },
  "fieldValidation.missingFirstViolation": {
    en: (params) => `Add a first violation: list under validations for field: ${param(params, "fieldId")}.`,
    ja: (params) => `validations for field: ${param(params, "fieldId")} の直下に first violation: のリストを追加してください。`
  },
  "fieldValidation.emptyFirstViolation": {
    en: () => "List at least one Validation ID under first violation:.",
    ja: () => "first violation: の下に検査 ID を1件以上書いてください。"
  },
  "fieldValidation.validationId": {
    en: () => "Write one Validation ID (V-*) per bullet directly under first violation:.",
    ja: () => "first violation: の直下に1行につき検査 ID（V-*）を1件書いてください。"
  },
  "fieldValidation.duplicateField": {
    en: (params) => `Input ${param(params, "fieldId")} already has a validations for field: list in this Process.`,
    ja: (params) => `この工程には入力欄 ${param(params, "fieldId")} の validations for field: がすでにあります。`
  },
  "fieldValidation.undefinedField": {
    en: (params) => `Input ${param(params, "fieldId")} is undefined in this document.`,
    ja: (params) => `入力欄 ${param(params, "fieldId")} はこの文書に定義されていません。`
  },
  "fieldValidation.nonInputField": {
    en: (params) => `Element ${param(params, "fieldId")} must be an input control to be used with validations for field:.`,
    ja: (params) => `validations for field: の ${param(params, "fieldId")} には入力できる要素を指定してください。`
  },
  "fieldValidation.duplicateValidation": {
    en: (params) => `The first violation: list for ${param(params, "fieldId")} already contains ${param(params, "validationId")}.`,
    ja: (params) => `入力欄 ${param(params, "fieldId")} の first violation: に検査 ${param(params, "validationId")} が重複しています。`
  },
  "fieldValidation.undefinedValidation": {
    en: (params) => `Validation ${param(params, "validationId")} is undefined in this document.`,
    ja: (params) => `検査 ${param(params, "validationId")} はこの文書に定義されていません。`
  },
  "validation.ruleMissingElement": {
    en: (params) => `Validation ${param(params, "validationId")} rule ${param(params, "ruleName")} references missing element ${param(params, "elementId")}.`,
    ja: (params) => `Validation ${param(params, "validationId")} の rule ${param(params, "ruleName")} が存在しない element ${param(params, "elementId")} を参照しています。target を既存の E-* に直してください。`
  },
  "previewScenario.missingState": {
    en: (params) => `Preview Scenario ${param(params, "scenario")} must specify state.`,
    ja: (params) => `Preview Scenario ${param(params, "scenario")} に state がありません。- state: <state-name> を追加してください。`
  },
  "previewScenario.samplesMissingElement": {
    en: (params) => `Preview Scenario ${param(params, "scenario")} samples references missing element ${param(params, "elementId")}.`,
    ja: (params) => `Preview Scenario ${param(params, "scenario")} の samples が存在しない element ${param(params, "elementId")} を参照しています。samples の対象を既存の E-* に直してください。`
  }
};

export function createMarkVSpecDiagnostic(
  severity: MarkVSpecDiagnosticSeverity,
  code: MarkVSpecDiagnosticCode,
  params: DiagnosticParams,
  line?: number
): MarkVSpecDiagnostic {
  return {
    severity,
    code,
    params,
    message: renderDiagnosticMessage(code, params, "en"),
    line
  };
}

export function renderDiagnosticMessageForLocale(diagnostic: MarkVSpecDiagnostic, locale: string | undefined): string {
  if (!isMarkVSpecDiagnosticCode(diagnostic.code)) {
    return diagnostic.message;
  }
  return renderDiagnosticMessage(diagnostic.code, diagnostic.params ?? {}, locale);
}

export function supportedDiagnosticMessageCodes(): MarkVSpecDiagnosticCode[] {
  return Object.keys(diagnosticMessageTemplates) as MarkVSpecDiagnosticCode[];
}

function renderDiagnosticMessage(code: MarkVSpecDiagnosticCode, params: DiagnosticParams, locale: string | undefined): string {
  return diagnosticMessageTemplates[code][locale === "ja" ? "ja" : "en"](params);
}

function isMarkVSpecDiagnosticCode(code: string | undefined): code is MarkVSpecDiagnosticCode {
  return Boolean(code && code in diagnosticMessageTemplates);
}

function param(params: DiagnosticParams, key: string): string {
  const value = params[key];
  return value === undefined ? "" : String(value);
}
