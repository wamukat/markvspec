import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  actionProcessDetailItemDefinitions,
  actionTopLevelItemDefinitions,
  commonElementPropertyKeys,
  grammarSectionDefinitions,
  grammarSectionOrderText,
  grammarStructuredItemDefinitionsByContext,
  layoutGroupMetadataPropertyKeys,
  slotDefinitionPropertyKeys
} from "../packages/core/dist/grammar-definition.js";

const rootDir = dirname(dirname(fileURLToPath(import.meta.url)));
const check = process.argv.includes("--check");

const targets = [
  { locale: "en", path: "docs/en/reference/grammar.md", site: false },
  { locale: "ja", path: "docs/ja/reference/grammar.md", site: false }
];

const mismatches = [];
for (const target of targets) {
  const content = grammarPage(target.locale, target.site);
  const absolutePath = join(rootDir, target.path);
  if (check) {
    const current = readFileSync(absolutePath, "utf8");
    if (current !== content) {
      mismatches.push(target.path);
    }
    continue;
  }
  writeFileSync(absolutePath, content);
}

if (mismatches.length > 0) {
  console.error(`Grammar docs are not generated from the current grammar definition:\n${mismatches.map((path) => `- ${path}`).join("\n")}`);
  process.exit(1);
}

function grammarPage(locale, site) {
  const ja = locale === "ja";
  const fence = site ? "text" : "ebnf";
  const title = site
    ? "---\ntitle: \"Grammar\"\n---\n\n"
    : "# Grammar\n\n<!-- markvspec-coverage:reference.page.grammar -->\n\n";
  return `${title}${intro(ja)}

## EBNF Notation

${notation(ja)}

## Lexical Tokens

\`\`\`${fence}
letter = "A" | ... | "Z" | "a" | ... | "z" ;
digit = "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" ;
name_char = letter | digit | "-" | "_" ;
name = name_char , { name_char } ;

screen_id = "SCR-" , name ;
layout_id = "L-" , name ;
panel_id = "P-" , name ;
element_id = "E-" , name ;
action_id = "A-" , name ;
rule_id = "R-" , name ;
validation_id = "V-" , name ;
form_group_id = "F-" , name ;
partial_id = "PRT-" , name ;
template_id = "TPL-" , name ;
error_code = "ERR-" , name ;
object_id = screen_id | layout_id | panel_id | element_id | action_id | rule_id
          | validation_id | form_group_id | partial_id | template_id | error_code ;

marker = name ;
viewport = name ;
state_name = name ;
slot_name = name ;
process_marker = "P" , digit , { digit } ;
http_method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE" ;
property_key = letter , { letter | digit | "-" | "_" | " " } ;
h1 = ? Markdown level-1 heading block ? ;
h2 = ? Markdown level-2 heading block ? ;
h3 = ? Markdown level-3 heading block ? ;
h4 = ? Markdown level-4 heading block ? ;
bullet = ? Markdown bullet list item at the current semantic nesting level ? ;
heading = h1 | h2 | h3 | h4 | ? Markdown heading level 5 or 6 ? ;
list = ? Markdown list block ? ;
table = ? Markdown table block ? ;
inline_text = ? non-empty Markdown inline text after trimming ? ;
prose_line = ? Markdown paragraph text not consumed as a structured item ? ;
markdown_block = heading | list | table | prose_line | ? fenced code, block quote, or other preserved Markdown block ? ;
section_block = entity_heading | named_heading | subsection_heading | bullet | markdown_block ;
section_prose = prose_line | markdown_block ;
entity_prose = prose_line | markdown_block ;
expression = ? non-empty semantic expression text ? ;
reference = object_id , [ "." , name , { "." , name } ] ;
value_ref = element_id , ".value" ;
key_value = property_key , ":" , inline_text ;
outcome_item = bullet , key_value ;
request_item = bullet , http_method , inline_text
             | bullet , "params:" , { bullet , key_value }
             | bullet , key_value ;
sync_detail = service_call | expression ;
service_call = service_name , [ "(" , [ inline_text ] , ")" ] ;
service_name = name , { "." , name } ;
\`\`\`

${ja
    ? "\`panel_id\` は配置専用です。Layout や Slot のグループ見出しと \`Items\` の子参照に使えます。マーカーや操作の \`target\` が必要な領域には \`layout_id\` を使います。[グループの使い分け](layout.md#groups)を参照してください。"
    : "Use \`panel_id\` only for placement in Layout or Slot group headings and child references under \`Items\`. Use \`layout_id\` for a marker or an action \`target\`. See [Layout groups](layout.md#groups)."}

## Document

\`\`\`${fence}
document = [ front_matter ] , screen_heading , { top_level_block } ;
front_matter = "---" , yaml_mapping , "---" ;
yaml_mapping = ? YAML mapping used only for document metadata ? ;
screen_heading = h1 , screen_id , [ inline_text ] ;

top_level_block = section | prose_line ;
section = recognized_section | unknown_section ;
unknown_section = h2 , inline_text , { markdown_block } ;
\`\`\`

${ja
    ? "`unknown_section` は可能な範囲で source text として保持されますが、canonical render model や validation model には入りません。"
    : "`unknown_section` is preserved as source text where possible, but it does not enter the canonical render model or validation model."}

## Recognized Sections

\`\`\`${fence}
recognized_section = ${grammarSectionDefinitions.map((section) => `${snake(section.kind)}_section`).join("\n                   | ")} ;

${grammarSectionDefinitions.map((section) => `${snake(section.kind)}_section = h2 , ( ${section.heading.pattern} ) , { section_block } ;`).join("\n")}
\`\`\`

${ja ? "推奨 section order は次の通りです。" : "The recommended section order is:"}

\`${grammarSectionOrderText}\`

## Entity Headings

\`\`\`${fence}
entity_heading = h3 , [ marker , ":" ] , object_id , [ inline_text ] ;
named_heading = h3 , name , [ inline_text ] ;
subsection_heading = h4 , inline_text ;
\`\`\`

${ja
    ? "marker prefix は任意です。preview や generated reference views に短い marker を表示したい場合に使います。"
    : "The marker prefix is optional. It is used when previews or generated reference views should display a short marker."}

## Structured Item Classification

${ja
    ? "[要素型](./elements.md#common-types)が未知の `Widget` なら警告です。既知の要素で未定義の属性（例 `customFlag: true`）は拡張項目として出力に残り、info が出ます。標準の表示効果は保証されません。Process 直下の `- raw note` のように `unrepresented-source-text` の警告が出た行はファイルにだけ残ります。説明なら Notes に、仕様なら対応する属性に移してください。"
    : "An unknown [element type](./elements.md#common-types) such as `Widget` triggers a warning. An undefined property such as `customFlag: true` on a known element survives in the output as an extension with an info diagnostic. It has no guaranteed visual effect. A line flagged with the `unrepresented-source-text` warning, such as `- raw note` directly under a Process, remains only in the source. Move commentary to Notes or use a supported property for a requirement."}

${ja
    ? "この節は `packages/core/src/grammar-definition.ts` から生成されます。definition coverage は全 structured section を対象にします。semantic parser の移行は段階的に進めており、移行済み範囲は同じ definition を参照します。"
    : "This section is generated from `packages/core/src/grammar-definition.ts`. Definition coverage spans every structured section. Semantic parser migration is incremental; migrated scopes use the same definition."}

### Action Top-Level Items

${itemTable(actionTopLevelItemDefinitions, ja)}

### Action Process Items

${itemTable(actionProcessDetailItemDefinitions, ja)}

### Element Structured Properties

${keyList(commonElementPropertyKeys)}

${ja
    ? "Element type 固有 property は `elementTypeRegistry` とこの grammar definition から扱います。未定義 property は保持される extension item として information diagnostic の対象です。"
    : "Element type-specific properties are handled from `elementTypeRegistry` together with this grammar definition. Undefined properties are preserved extension items and receive information diagnostics."}

### Layout Metadata Properties

${ja
    ? "次のキーは \`#### Items\` より前に書きます。[配置モード](layout.md#modes)は単独の箇条書きです。[属性の値](layout.md#properties)、[親子の条件](layout.md#conditions)、[ビューポートの省略による警告](layout.md#viewport)も参照してください。"
    : "Write these keys before \`#### Items\`. A [layout mode](layout.md#modes) occupies its own bullet. See [property values](layout.md#properties), [parent and child conditions](layout.md#conditions) and [warnings for missing viewports](layout.md#viewport)."}

${keyList(layoutGroupMetadataPropertyKeys)}

${ja
    ? "未定義 layout metadata は保持される extension item として information diagnostic の対象です。"
    : "Undefined layout metadata is a preserved extension item and receives an information diagnostic."}

### Slot Definition Properties

${keyList(slotDefinitionPropertyKeys)}

${ja
    ? "未定義 slot definition property は render model に入らないため warning diagnostic の対象です。"
    : "Undefined slot definition properties do not enter the render model and receive warning diagnostics."}

### Section Structured Items

${contextTables(ja)}

## Action Grammar

${ja
    ? "[工程の分岐](./actions.md#case-and-otherwise)では stop と continue の一方だけを case の末尾に置けます。Otherwise では使えません。[並列工程](./actions.md#parallel-and-resolve)の集約には Resolve で始まる工程名を使います。"
    : "In a [process branch](./actions.md#case-and-otherwise), only one of stop and continue may appear, last in the case. Neither applies to Otherwise. Start the collecting step’s name with Resolve for [parallel steps](./actions.md#parallel-and-resolve)."}

\`\`\`${fence}
actions_section = h2 , "Actions" , { action_entity | section_prose } ;
action_entity = action_heading , { action_item | entity_prose } ;
action_heading = h3 , [ marker , ":" ] , action_id , [ inline_text ] ;

action_item = data_block | from_block | process_block | otherwise_block ;
data_block = h4 , "Data" , { bullet , data_declaration } ;
from_block = h4 , "From" , { bullet , state_name } ;
otherwise_block = h4 , "Otherwise" , { outcome_item } ;

process_block = h4 , process_marker , ":" , "Process" , inline_text ,
                { process_item | process_case | immediate_effect } ;
process_item = request_block | receive_block | sync_block | server_block
             | when_item | skip_when_item | parallel_group | resolve_group ;
request_block = bullet , "request:" , { request_item } ;
receive_block = bullet , "receive:" , { bullet , key_value | bullet , reference } ;
sync_block = bullet , "sync:" , { bullet , sync_detail | bullet , key_value } ;
server_block = bullet , "server:" , { bullet , service_call | bullet , key_value } ;
when_item = bullet , "when:" , expression ;
skip_when_item = bullet , "skip when:" , expression ;
parallel_group = bullet , "parallel:" , name ;
resolve_group = bullet , "resolve:" , name ;
process_case = bullet , "case:" , name , { outcome_item } , [ flow_directive ] ;
flow_directive = bullet , "stop" | bullet , "continue" ;
immediate_effect = bullet , ( "state:" | "navigate:" | "display:" | "update:" | "model:" | "view:" ) , expression ;
\`\`\`

## Non-Canonical Forms

${nonCanonicalList(ja)}

## Semantic Constraints

${semanticConstraints(ja)}

## Sync Diagnostics

${ja
    ? "`sync:` はこの grammar と Actions reference の canonical syntax です。`sync:` 配下の value-less service / calculation entry と key/value entry は standard process detail であり、extension item information diagnostic の対象にしません。canonical Action EBNF 外の未知 process detail block は、引き続き extension data として保持し、information diagnostic を出力できます。"
    : "`sync:` is canonical in this grammar and in the Actions reference. Value-less service or calculation entries and key/value entries under `sync:` are standard process details, not extension item information diagnostics. Unknown process detail blocks outside the canonical Action EBNF may still be retained as extension data with information diagnostics."}
`;
}

function intro(ja) {
  return ja
    ? `MarkVSpec は Markdown を見出し、リスト、表、段落に分けてから、見出しの深さ、節名、箇条書きの内容と入れ子を解釈します。字下げや改行、行内の装飾は Markdown の規則に従います。

- **ID を読む**　[字句](#lexical-tokens)で \`element_id\` を探します。\`"E-" , name\` は、固定の接頭辞に名前が続く形です。[ID とマーカー](ids.md)に使用例があります。
- **節の位置を調べる**　[文書](#document)から[認識される節](#recognized-sections)へ進み、[節の推奨順](sections.md)と照合します。
- **処理を調べる**　[アクションの文法](#action-grammar)と[使用例](actions.md)を見比べます。解析できても警告が出る場合は[旧記法などの扱い](#non-canonical-forms)と[意味上の制約](#semantic-constraints)を確認します。

このページは解析と検証の基準です。文法定義 \`packages/core/src/grammar-definition.ts\` と生成スクリプトから作成します。`
    : `MarkVSpec reads headings, lists, tables and paragraphs after Markdown parsing. Heading levels, section titles, list text and nesting determine their meaning. Markdown handles indentation, line wrapping and inline formatting.

- **Read an ID.** Find \`element_id\` under [lexical tokens](#lexical-tokens). The sequence \`"E-" , name\` means a fixed prefix followed by a name. See [IDs and markers](ids.md) for examples.
- **Place a section.** Follow [document](#document) to [recognized sections](#recognized-sections) and compare the [recommended order](sections.md).
- **Check a process.** Compare [action grammar](#action-grammar) with [action examples](actions.md). For syntax that parses with a warning, check [non-canonical forms](#non-canonical-forms) and [semantic constraints](#semantic-constraints).

This reference for parsing and validation is generated from \`packages/core/src/grammar-definition.ts\` and the documentation generator.`;
}

function notation(ja) {
  return ja
    ? `このページの production はすべて EBNF で書きます。

- \`=\` は production の定義です。
- \`;\` は production の終端です。
- \`"literal"\` は Markdown block parsing 後の正確な文字列です。
- \`|\` は alternative です。
- \`[ x ]\` は optional です。
- \`{ x }\` は zero or more repetitions です。
- parentheses は alternatives の grouping です。

\`inline_text\` や \`prose_line\` のような token は natural-language token です。
文字単位の lexer ではなく、Markdown block parsing と後述の semantic rules によって
境界づけます。`
    : `All productions on this page use EBNF:

- \`=\` defines a production.
- \`;\` ends a production.
- \`"literal"\` is exact source text after Markdown block parsing.
- \`|\` separates alternatives.
- \`[ x ]\` means optional.
- \`{ x }\` means zero or more repetitions.
- Parentheses group alternatives.

Tokens such as \`inline_text\` and \`prose_line\` are natural-language tokens.
They are intentionally bounded by Markdown block parsing and the semantic rules
below, rather than by a character-level lexer.`;
}

function itemTable(items, ja) {
  const rows = items.map((item) => `| \`${item.key}\` | ${item.classification} | ${item.represented ? "yes" : "no"} | ${item.diagnosticSeverity ?? "-"} | ${item.description[ja ? "ja" : "en"]} |`);
  return `${ja ? "| item | classification | output | diagnostic | 説明 |" : "| Item | Classification | Output | Diagnostic | Description |"}
| --- | --- | --- | --- | --- |
${rows.join("\n")}`;
}

function keyList(keys) {
  return keys.map((key) => `- \`${key}\``).join("\n");
}

function contextTables(ja) {
  const labels = {
    "form-group.property": "Form Groups",
    "view-context.property": "View Context",
    "view-context-sample.property": "View Context Samples",
    "preview-scenario.property": "Preview Scenarios",
    "preview-scenario.route-property": "Preview Scenario Route Entries",
    "preview-scenario.sample-property": "Preview Scenario Sample Entries",
    "validation.property": "Validations",
    "business-rule.property": "Business Rules",
    "error-code.property": "Error Codes",
    "element.tab-item.property": "Element Tabs Items",
    "element.accordion-item.property": "Element Accordion Items",
    "element.action-menu-item.property": "Element ActionMenu Items",
    "element.display-value-property": "Element Display Value Properties",
    "element.display-value-metadata": "Element Display Value Metadata",
    "history-field.property": "History Fields",
    "history-entry.property": "History"
  };
  return Object.entries(labels)
    .map(([context, label]) => `#### ${label}\n\n${itemTable(grammarStructuredItemDefinitionsByContext[context] ?? [], ja)}`)
    .join("\n\n");
}

function nonCanonicalList(ja) {
  const lines = actionTopLevelItemDefinitions.concat(actionProcessDetailItemDefinitions)
    .filter((item) => item.classification === "non-canonical")
    .map((item) => `- \`${item.key}\`: ${item.description[ja ? "ja" : "en"]}`);
  const extra = ja
    ? [
      "- `server:` 配下の `POST /login` のような HTTP method/path entry。これは `request:` 配下に書きます。",
      "- authored DSL 内の htmx attributes などの raw framework attributes、CSS selectors、raw colors、widths、heights、classes、implementation-level styling。"
    ]
    : [
      "- HTTP method/path entries such as `POST /login` under `server:`. Put them under `request:`.",
      "- Raw framework attributes such as htmx attributes, CSS selectors, raw colors, widths, heights, classes, and implementation-level styling in authored DSL."
    ];
  return ja
    ? `以下は diagnostics または compatibility のために認識されるだけで、canonical grammar ではありません。\n\n${lines.concat(extra).join("\n")}`
    : `The following forms are recognized only for diagnostics or compatibility and are not canonical grammar:\n\n${lines.concat(extra).join("\n")}`;
}

function semanticConstraints(ja) {
  const lines = ja
    ? [
      "1 document は 1 screen を表します。",
      "`*` で initial state として mark できる state は 1 つだけです。",
      "参照される `E-*`, `L-*`, `A-*`, `R-*`, `V-*`, `ERR-*`, `SCR-*` ID は、関連する document set 内に存在しているべきです。",
      "`Heading` は `level: 1` から `level: 6` を使います。",
      "`variant` は priority です。値は `primary`, `secondary`, `tertiary` です。",
      "`tone` は semantic intent です。値は `neutral`, `info`, `success`, `warning`, `danger` です。",
      "`display` と `update` は user-visible result と partial replacement semantics を表します。raw framework attributes ではありません。",
      "View Context definition は `boolean` または `enum` に限定します。",
      "`server:` は HTTP request を表しません。HTTP request は `request:` で表します。"
    ]
    : [
      "One document represents one screen.",
      "Only one state may be marked as initial with `*`.",
      "Referenced `E-*`, `L-*`, `A-*`, `R-*`, `V-*`, `ERR-*`, and `SCR-*` IDs should exist in the related document set.",
      "`Heading` uses `level: 1` through `level: 6`.",
      "`variant` is priority: `primary`, `secondary`, or `tertiary`.",
      "`tone` is semantic intent: `neutral`, `info`, `success`, `warning`, or `danger`.",
      "`display` and `update` describe user-visible results and partial replacement semantics, not raw framework attributes.",
      "View Context definitions are limited to `boolean` or `enum`.",
      "`server:` does not represent an HTTP request. HTTP requests are written under `request:`."
    ];
  return `${ja ? "以下の制約は EBNF body の外に置きます。" : "These constraints are intentionally outside the EBNF body:"}\n\n${lines.map((line) => `- ${line}`).join("\n")}`;
}

function snake(value) {
  return value.replace(/[A-Z]/g, (char, index) => `${index === 0 ? "" : "_"}${char.toLowerCase()}`);
}
