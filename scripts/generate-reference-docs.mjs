import { grammarItemNotesEn } from "./grammar-item-notes-en.mjs";
import { grammarItemNotesJa } from "./grammar-item-notes-ja.mjs";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  grammarSectionDefinitions,
  grammarSectionOrderText,
  grammarStructuredItemDefinitionsByContext
} from "../packages/core/dist/grammar-definition.js";

const rootDir = dirname(dirname(fileURLToPath(import.meta.url)));
const check = process.argv.includes("--check");

const targets = [
  { locale: "en", path: "docs/en/reference/actions.md", markers: ["reference-actions"] },
  { locale: "ja", path: "docs/ja/reference/actions.md", markers: ["reference-actions"] },
  { locale: "en", path: "docs/en/reference/elements.md", markers: ["reference-elements"] },
  { locale: "ja", path: "docs/ja/reference/elements.md", markers: ["reference-elements"] },
  { locale: "en", path: "docs/en/reference/sections.md", markers: ["reference-sections"] },
  { locale: "ja", path: "docs/ja/reference/sections.md", markers: ["reference-sections"] },
  { locale: "en", path: "docs/en/reference/validations.md", markers: ["reference-validations"] },
  { locale: "ja", path: "docs/ja/reference/validations.md", markers: ["reference-validations"] },
  { locale: "en", path: "docs/en/reference/rules.md", markers: ["reference-rules"] },
  { locale: "ja", path: "docs/ja/reference/rules.md", markers: ["reference-rules"] }
];

const renderers = {
  "reference-actions": renderActions,
  "reference-elements": renderElements,
  "reference-sections": renderSections,
  "reference-validations": renderValidations,
  "reference-rules": renderRules
};

const mismatches = [];
for (const target of targets) {
  const absolutePath = join(rootDir, target.path);
  const current = readFileSync(absolutePath, "utf8");
  const next = target.markers.reduce((content, marker) => {
    return replaceGeneratedBlock(content, marker, renderers[marker](target.locale === "ja"));
  }, current);

  if (check) {
    if (current !== next) {
      mismatches.push(target.path);
    }
    continue;
  }

  writeFileSync(absolutePath, next);
}

if (mismatches.length > 0) {
  console.error(`Reference docs are not generated from the current grammar definition:\n${mismatches.map((path) => `- ${path}`).join("\n")}`);
  process.exit(1);
}

function replaceGeneratedBlock(content, marker, generated) {
  const start = `<!-- markvspec-generated:${marker}:start -->`;
  const end = `<!-- markvspec-generated:${marker}:end -->`;
  const pattern = new RegExp(`${escapeRegExp(start)}[\\s\\S]*?${escapeRegExp(end)}`, "u");
  if (!pattern.test(content)) {
    throw new Error(`Missing generated block markers for ${marker}`);
  }
  return content.replace(pattern, `${start}\n${generated.trim()}\n${end}`);
}

function renderActions(ja) {
  return `${generatedNotice()}

${ja ? "<div id=\"action-直下の-structured-item\"></div>\n\n### 操作の直下に書く項目" : "### Action Top-Level Structured Items"}

${itemTable(grammarStructuredItemDefinitionsByContext["action.top-level"], ja)}

${ja ? "<div id=\"process-配下の-structured-item\"></div>\n\n### 工程に書く項目\n\n表には工程直下と、その下に字下げする項目を含みます。工程直下の `result:` には、要求などの結果を一段下げて列挙します。[Login の受信元と応答条件](#receive-and-result)、[欄ごとの検査順](#field-validation-order)、[文法](grammar.md#action-grammar)も参照してください。" : "### Process Structured Items"}

${itemTable(grammarStructuredItemDefinitionsByContext["action.process-detail"], ja, ja ? {
    response: "`receive` の下で受信元を、`case` の下で応答条件を指定します。",
    validation: "`receive` の下に `V-LoginForm.result` などの検証結果を書きます。",
    stop: "`case` の最後に置き、処理を止めます。",
    continue: "`case` の最後に置き、次の工程に進みます。",
    "send when": "`request` → `params` → 送信項目の下に一つだけ置きます。",
    "after initial display": "初回表示を決める `case` の最後に置き、表示後に一度だけ後続を起動します。"
  } : {
    response: "Source under `receive` or response condition under `case`.",
    validation: "Read a result such as `V-LoginForm.result` under `receive`.",
    stop: "End the case with this directive to stop processing.",
    continue: "End the case with this directive to advance to the next step.",
    "send when": "Use once under an individual `request` parameter in `params`.",
    "after initial display": "End the initial display case with this directive to start a follow-up action once."
  })}

${ja ? "#### 入力欄ごとの検査に書く項目" : "#### Field Validation Items"}

${itemTable(grammarStructuredItemDefinitionsByContext["action.field-validation-property"], ja)}

${ja ? "#### 表示に書く項目" : "#### Display Items"}

${itemTable(grammarStructuredItemDefinitionsByContext["action.display-property"], ja, {
    target: ja ? "表示先の要素、項目エラー、または領域を指定します。" : "Element, field error or region receiving the content.",
    element: ja ? "表示する要素の ID。" : "ID of the element to display.",
    message: ja
      ? "検証に定義した文言は `V-*.messages`、業務ルールに定義した文言は `R-*.messages` で参照します。文言を直接書くと警告が出て、`--fail-on-warnings` を指定した検証は失敗します。"
      : "Reference wording defined in a validation with `V-*.messages` or in a business rule with `R-*.messages`. Literal text produces a warning and causes validation with `--fail-on-warnings` to fail.",
    partial: ja ? "表示する部分仕様の ID。" : "ID of the partial to display.",
    "match by": ja
      ? "[反復行を照合する属性名](#match-by)。`message` には `V-*.messages` を指定します。"
      : "[Row property used to match repeated fields](#match-by). Requires a `V-*.messages` reference in `message`."
  })}`;
}

function renderElements(ja) {
  return `${generatedNotice()}

${itemTable(grammarStructuredItemDefinitionsByContext["element.common-property"], ja, {
    ...(ja ? grammarItemNotesJa : grammarItemNotesEn)["element.common-property"],
    variant: (ja ? "優先度" : "Priority") + " — `primary`, `secondary`, `tertiary`",
    tone: (ja ? "意味" : "Intent") + " — `neutral`, `info`, `success`, `warning`, `danger`"
  })}

${ja ? "要素の種類ごとに、次のキーを使えます。" : "Element type-specific item properties are defined by these contexts."}

${contextSummaryTable(
    [
      "element.tab-item.property",
      "element.accordion-item.property",
      "element.action-menu-item.property",
      "element.display-value-property",
      "element.display-value-metadata"
    ],
    ja
  )}`;
}

function renderSections(ja) {
  const rows = grammarSectionDefinitions.map((section) => [
    `\`## ${section.title}\``,
    `\`${section.heading.pattern}\``,
    String(section.order)
  ]);
  return `${generatedNotice()}

${table(ja ? ["節", "見出しの書き方", "順序"] : ["Section", "Heading Pattern", "Order"], rows)}

${ja ? "節の推奨順" : "Recommended section order:"} \`${grammarSectionOrderText}\`

${ja
    ? "`## Notes` と `## Open Questions` は自由記述の節です。画面の図には反映されませんが、HTML 設計書の補足に掲載されます。"
    : "`## Notes` and `## Open Questions` contain free-form prose. They appear as supplementary text in HTML, outside the wireframe."}`;
}

function renderValidations(ja) {
  const notes = ja ? {
    ...grammarItemNotesJa["validation.property"],
    "error code": "未定義の [Error Codes](rules.md#error-codes) 参照はエラー。",
    target: "[検証対象](#targets)を省略するとエラー。例 `target: E-EmailInput`"
  } : {
    ...grammarItemNotesEn["validation.property"],
    "error code": "Undefined [error code](rules.md#error-codes) references are errors.",
    target: "A missing [target](#targets) is an error."
  };
  return `${generatedNotice()}

${itemTable(grammarStructuredItemDefinitionsByContext["validation.property"], ja, notes)}`;
}

function renderRules(ja) {
  return `${generatedNotice()}

${ja ? "<div id=\"business-rule-property\"></div>\n\n#### 業務ルールの属性" : "#### Business Rule Properties"}

${itemTable(grammarStructuredItemDefinitionsByContext["business-rule.property"], ja, (ja ? grammarItemNotesJa : grammarItemNotesEn)["business-rule.property"])}

${ja ? "<div id=\"error-code-property\"></div>\n\n#### エラーコードの属性" : "#### Error Code Properties"}

${itemTable(grammarStructuredItemDefinitionsByContext["error-code.property"], ja, (ja ? grammarItemNotesJa : grammarItemNotesEn)["error-code.property"])}`;
}

function contextSummaryTable(contexts, ja) {
  return table(
    ja ? ["使用箇所", "キー"] : ["Context", "Keys"],
    contexts.map((context) => [
      `\`${context}\``,
      grammarStructuredItemDefinitionsByContext[context].map((definition) => `\`${definition.key}\``).join(", ")
    ])
  );
}

function itemTable(definitions, ja, notes = {}) {
  return table(
    ja ? ["項目", "分類", "出力", "診断", "説明"] : ["Item", "Classification", "Output", "Diagnostic", "Description"],
    definitions.map((definition) => [
      `\`${definition.key}\``,
      `\`${definition.classification}\``,
      definition.represented ? (ja ? "出力対象" : "represented") : (ja ? "出力対象外" : "not represented"),
      definition.diagnosticSeverity ? `\`${definition.diagnosticSeverity}\`` : "-",
      notes[definition.key] ?? (ja ? definition.description.ja : definition.description.en)
    ])
  );
}

function table(headers, rows) {
  return [
    `| ${headers.map(tableCell).join(" | ")} |`,
    `| ${headers.map(() => "---").join(" | ")} |`,
    ...rows.map((row) => `| ${row.map(tableCell).join(" | ")} |`)
  ].join("\n");
}

function tableCell(value) {
  return String(value).replace(/\|/gu, "\\|");
}

function generatedNotice() {
  return "<!-- Generated from packages/core/src/grammar-definition.ts. Edit the definition and run npm run docs:reference. -->";
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");
}
