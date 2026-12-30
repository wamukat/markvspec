import { grammarItemNotesEn } from "./grammar-item-notes-en.mjs";
import { grammarItemNotesJa } from "./grammar-item-notes-ja.mjs";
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
  const pageTitle = ja ? "文法（Grammar）" : "Grammar";
  const title = site
    ? `---\ntitle: "${pageTitle}"\n---\n\n`
    : `# ${pageTitle}\n\n<!-- markvspec-coverage:reference.page.grammar -->\n\n`;
  return `${title}${intro(ja)}

${heading(ja, "##", "EBNF Notation", "EBNF の読み方")}

${notation(ja)}

${heading(ja, "##", "Lexical Tokens", "字句")}

\`\`\`${fence}
letter = "A" | ... | "Z" | "a" | ... | "z" ;
digit = "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" ;
name_char = letter | digit | "-" | "_" ;
name = name_char , { name_char } ;
id_char = ? ${ja ? "Unicode の文字（L）・数字（N）または半角ハイフン" : "Unicode letter (L), number (N) or ASCII hyphen"} ? ;
id_name = id_char , { id_char } ;

screen_id = "SCR-" , name ;
layout_id = "L-" , id_name ;
panel_id = "P-" , id_name ;
element_id = "E-" , id_name ;
action_id = "A-" , id_name ;
rule_id = "R-" , id_name ;
validation_id = "V-" , id_name ;
form_group_id = "F-" , id_name ;
partial_id = "PRT-" , id_name ;
template_id = "TPL-" , name ;
error_code = "ERR-" , id_name ;
object_id = screen_id | layout_id | panel_id | element_id | action_id | rule_id
          | validation_id | form_group_id | partial_id | template_id | error_code ;

marker = ${ja ? "? 半角英数字で始まる1〜12文字。2文字目以降は半角英数字、下線、半角ハイフン ?" : "? 1–12 ASCII letters, digits, underscores or hyphens, starting with a letter or digit ?"} ;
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
outcome_item = bullet , ( key_value | display_block | update_block | params_block ) ;
params_block = "params:" , { bullet , ? ${ja ? "引数名" : "parameter name"} ? , ":" , expression } ;
display_block = "display:" , { display_item } ;
display_item = bullet , ( key_value | match_by_item ) ;
match_by_item = "match by:" , ? a single row property name ? ;
update_block = "update:" , ? indented list of update properties such as target, mode and fragment ? ;
request_item = bullet , http_method , inline_text
             | bullet , "params:" , { request_param }
             | bullet , ? ${ja ? "supersede requests in 以外の key_value" : "key_value other than supersede requests in"} ? ;
request_param = bullet , ? ${ja ? "送信キー" : "request key"} ? , ":" , expression , [ bullet , "send when:" , expression ] ;
sync_detail = service_call | expression ;
service_call = service_name , [ "(" , [ inline_text ] , ")" ] ;
service_name = name , { "." , name } ;
\`\`\`

${ja
    ? "`E-表題` は要素の見出しにも `Items` にも使えます。`id_name` に下線や空白は含められません。[宣言と参照の比較](ids.md#見出しと参照に使える文字)を参照してください。`screen_id` と `template_id` は推奨する書式です。文書 ID には同じ字句検査が一律にかかるわけではありません。\n\n\`panel_id\` は配置専用です。レイアウトやスロットのグループ見出しと \`Items\` の子参照に使えます。マーカーや操作の \`target\` が必要な領域には \`layout_id\` を使います。[グループの使い分け](layout.md#groups)を参照してください。"
    : "Use \`panel_id\` only for placement in Layout or Slot group headings and child references under \`Items\`. Use \`layout_id\` for a marker or an action \`target\`. See [Layout groups](layout.md#groups)."}

${heading(ja, "##", "Document", "文書")}
${ja ? "\n以下は画面（`type: screen`）の構造です。`[ front_matter ]` は省略しても本文を解析できるという意味です。[検証に必要な項目](file-format.md#front-matter)の `id`、`type`、`title` がなければエラーになります。\n\n共通枠、部分画面、プロジェクト索引の先頭見出しには、それぞれの[文書の種類に合う ID](file-format.md) を使います。\n" : "\nThis production covers screens. A body can be parsed without front matter, but validation requires `id`, `type` and `title`. See [file types](file-format.md) for template, partial and project IDs.\n"}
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
    ? "定義用の節として認識されない節（`unknown_section`）も、本文は可能な限りそのまま残します。画面の配置や動作には使いませんが、HTML 設計書の補足に掲載されます。"
    : "`unknown_section` is preserved as source text where possible, but it does not enter the canonical render model or validation model."}

${heading(ja, "##", "Recognized Sections", "認識される節")}

\`\`\`${fence}
recognized_section = ${grammarSectionDefinitions.map((section) => `${snake(section.kind)}_section`).join("\n                   | ")} ;

${grammarSectionDefinitions.filter((section) => section.kind !== "Actions")
    .map((section) => `${snake(section.kind)}_section = h2 , ( ${section.heading.pattern} ) , { ${section.kind === "BusinessRules" ? "section_prose | business_rule" : "section_block"} } ;`).join("\n")}
\`\`\`

${ja
    ? "`actions_section` の定義は[アクションの文法](#action-grammar)にあります。"
    : "See [Action Grammar](#action-grammar) for the definition of `actions_section`."}

${ja ? "節は次の順に書くことを推奨します。" : "The recommended section order is:"}

\`${grammarSectionOrderText}\`

${heading(ja, "##", "Entity Headings", "要素や操作を宣言する見出し")}

\`\`\`${fence}
business_rule = h3 , [ marker , ":" ] , rule_id , [ inline_text ] ,
                { rule_item } , [ first_violation , { rule_item } ] , { rule_subsection } ;
rule_item = ? ${ja ? "判定列を除くルール直下の属性または説明" : "a direct rule property other than first violation, or rule prose"} ? ;
rule_subsection = ? ${ja ? "Inputs または Results の見出しとその内容" : "an Inputs or Results heading and its contents"} ? ;
first_violation = bullet , "first violation:" , bullet , rule_id , { bullet , rule_id } ;
entity_heading = element_heading | action_heading | other_heading ;
element_heading = h3 , [ marker , ":" ] , element_id , inline_text ;
other_heading = ? ${ja ? "レイアウト、パネル、フォーム、検証、業務ルール、エラーコードの各節に従う見出し" : "section-specific heading for a layout, panel, form group, validation, business rule or error code"} ? ;
named_heading = h3 , name , [ inline_text ] ;
subsection_heading = h4 , inline_text ;
\`\`\`

${ja
    ? "ID の後の `inline_text` は、要素では型、操作では名前です。`### E-Email Input` の `Input` は入力欄の型、`### A-Save 保存` の「保存」は操作名です。\n\n`action_heading` の定義は[アクションの文法](#action-grammar)にあります。プレビューや出力した参照表に短いマーカーを表示したい場合は、ID の前にマーカーを付けます。省略もできます。"
    : "The `inline_text` after an element ID gives its type (`Input` in `### E-Email Input`). After an action ID it gives the action name (`Save` in `### A-Save Save`). Include both in their respective headings. See `action_heading` in [Action Grammar](#action-grammar). The marker prefix is optional. It is used when previews or generated reference views should display a short marker."}

${heading(ja, "##", "Structured Item Classification", "項目の分類と診断")}

${ja
    ? "ここでは、項目名がどの位置で認識されるかを調べます。見出しや箇条書きの入れ子を含む記述例は、[節の書き方](sections.md)、[要素](elements.md)、[操作](actions.md)、[履歴](history.md)で確認できます。\n\n表の分類は標準の項目（`canonical`）、標準外の記法（`non-canonical`）、出力に残る拡張項目（`represented-extension`）です。\n\n[要素型](./elements.md#common-types)が未知の `Widget` なら警告です。既知の要素で未定義の属性（例 `customFlag: true`）は拡張項目として出力に残り、情報（`info`）として通知されます。標準の表示効果は保証されません。工程（`Process`）の直下の `- raw note` のように `unrepresented-source-text` の警告が出た行はファイルにだけ残ります。説明なら `Notes` に、仕様なら対応する属性に移してください。"
    : "An unknown [element type](./elements.md#common-types) such as `Widget` triggers a warning. An undefined property such as `customFlag: true` on a known element survives in the output as an extension with an info diagnostic. It has no guaranteed visual effect. A line flagged with the `unrepresented-source-text` warning, such as `- raw note` directly under a Process, remains only in the source. Move commentary to Notes or use a supported property for a requirement."}
<!-- Generated from packages/core/src/grammar-definition.ts. Run npm run docs:grammar after editing the definition. -->

${heading(ja, "###", "Action Top-Level Items", "操作の直下に書く項目")}

${itemTable(actionTopLevelItemDefinitions, ja)}

${heading(ja, "###", "Action Process Items", "工程に書く項目")}

${ja
    ? "表には工程内の複数の階層の項目をまとめています。同期計算の項目は [sync の診断](#sync-diagnostics)も確認してください。`result:` は工程直下で結果を説明します。`response` は `receive` の下で受信元、`case` の下で応答条件を指定します。`stop` と `continue` は `case` の末尾、`send when` は `request` → `params` → 個々の送信項目の下に置きます。[Login の例](./actions.md#receive-and-result)では、工程の `receive:` の下に `validation: V-LoginForm.result` を一段下げて書きます。"
    : "In this table, `validation` supplies the result of an input check. In the [Login example](./actions.md#receive-and-result), indent `validation: V-LoginForm.result` one level under the step’s `receive:`."}

${itemTable(actionProcessDetailItemDefinitions, ja)}

${ja
    ? "[判定の説明](actions.md#rule-check)は工程直下または分岐内の \`check\` の下に置きます。\`includes violation\` は受信分岐に限ります。判定順は [Business Rules](rules.md#first-violation) の \`first violation\` で指定します。"
    : "Indent [check descriptions](actions.md#rule-check) under a step or case’s \`check\`. Only receiving cases take \`includes violation\`. Define the order with \`first violation\` in [Business Rules](rules.md#first-violation)."}

${itemTable(grammarStructuredItemDefinitionsByContext["action.check-property"], ja)}

${ja
    ? "[入力欄ごとの検査](actions.md#field-validation-order)は工程直下の `validations for field:` に書き、次の項目を一段下に置きます。"
    : "Write [ordered checks for an input field](actions.md#field-validation-order) directly under the step using `validations for field:` and nest the following item one level below it."}

${itemTable(grammarStructuredItemDefinitionsByContext["action.field-validation-property"], ja)}

${heading(ja, "###", "Element Structured Properties", "要素に共通する属性")}

${keyList(commonElementPropertyKeys)}

${ja
    ? "[共通の属性](elements.md#common-properties)で値の書き方を、[要素の一覧](elements.md#common-types)で型ごとに使える属性を確認できます。未定義の属性も拡張項目として出力に残り、情報（`info`）として通知されます。"
    : "Compare [type-specific keys](elements.md#common-types) with [common properties](elements.md#common-properties). Undefined properties are preserved extension items and receive information diagnostics."}

${heading(ja, "###", "Layout Metadata Properties", "レイアウトの属性")}

${ja
    ? "次のキーは \`#### Items\` より前に書きます。[配置モード](layout.md#modes)は単独の箇条書きです。[属性の値](layout.md#properties)、[親子の条件](layout.md#conditions)、[ビューポートの省略による警告](layout.md#viewport)も参照してください。"
    : "Write these keys before \`#### Items\`. A [layout mode](layout.md#modes) occupies its own bullet. See [property values](layout.md#properties), [parent and child conditions](layout.md#conditions) and [warnings for missing viewports](layout.md#viewport)."}

${keyList(layoutGroupMetadataPropertyKeys)}

${ja
    ? "レイアウトの未定義の属性も拡張項目として出力に残り、情報（`info`）として通知されます。"
    : "Undefined layout metadata is a preserved extension item and receives an information diagnostic."}

${heading(ja, "###", "Repeated layouts and dynamic options", "レイアウトの反復と動的な選択候補")}

${ja
    ? "[レイアウトを1段反復する](layout.md#repeat-layout)には、グループの直下で `repeat:` の下に `src:` を書きます。[選択方式が行によって変わる要素](elements.md#choice-group)では、要素の直下に `multiple when:` と `options:` を置きます。`options:` の子は、行から候補を得る `src:` と候補1件の属性名です。"
    : "To [repeat a layout once per row](layout.md#repeat-layout), put `repeat:` directly under the group and indent `src:` beneath it. Put `multiple when:` and `options:` directly under a [ChoiceGroup](elements.md#choice-group). Its option `src:` reads the current row. The other option keys name properties of an individual option."}

${heading(ja, "####", "Layout repeat source", "レイアウトの反復元")}

${itemTable(grammarStructuredItemDefinitionsByContext["layout.repeat-property"], ja)}

${heading(ja, "####", "ChoiceGroup properties", "ChoiceGroup の項目")}

${itemTable(grammarStructuredItemDefinitionsByContext["element.choice-group-property"], ja)}

${heading(ja, "####", "ChoiceGroup option mapping", "ChoiceGroup の候補属性")}

${itemTable(grammarStructuredItemDefinitionsByContext["element.choice-group-option-property"], ja)}

${heading(ja, "###", "Slot Definition Properties", "スロットの属性")}

${keyList(slotDefinitionPropertyKeys)}

${ja
    ? "[Slots と Slot の記入例](sections.md#slots)で、テンプレートの定義と画面側の指定を見比べます。スロットの定義で未定義の属性を使うと、表示用のデータに含まれず警告が出ます。"
    : "Compare [slot declarations and content](sections.md#slots). Undefined slot definition properties do not enter the render model and receive warning diagnostics."}

${ja ? '<div id="節別の項目"></div>\n\n' : ""}${heading(ja, "###", "Section Structured Items", "節別の項目名と診断")}

${ja ? "表の「診断」の `-` は、項目名を認識した段階では診断がないことを示します。項目の使い方や値の診断は「説明」で確認してください。\n\nForm Groups、Preview Scenarios、Business Rules の各定義の直下に、表にない `- customFlag: true` を書くと、`validate` は `Unknown structured item` と警告し、出力にはその指定が残りません。要素の拡張属性とは扱いが異なります。\n\n" : "A dash in Diagnostic means the key alone raises no diagnostic. Values and placement can still trigger diagnostics. In Field Validations, for example, explicitly writing `scope: field` raises a warning. Unknown keys directly under Form Groups, Preview Scenarios or Business Rules produce an `Unknown structured item` warning and are omitted from output.\n\n"}${contextTables(ja)}

${heading(ja, "##", "Action Grammar", "アクションの文法")}

${ja
    ? "[Data の宣言](./actions.md#action-data)は画面データと同じ書式です。[遷移の引数](actions.md#navigation)と[サーバー処理の引数](rules.md#action-result-cases)は `params_block` で表します。`case:` または `server:` の下に `- params:` を置き、引数の行をさらに一段下げます。HTTP 要求の `request:` では `request_param` の子に `send when` を一つだけ置けます。`result_block` は要求などの結果の説明で、応答の分類には `process_case` の中の `response` を使います。\n\n検証結果を読む場合、`process_item` は `receive_block`、その中の `key_value` が `validation: V-LoginForm.result` に当たります。工程直下に `validation: V-LoginForm` と書くと警告が出ます。`receive` の下では参照の誤りを検出できない場合があるので、[検証 ID と参照の末尾](./actions.md#receive-and-result)を確認してください。"
    : "Indent `params:` under a [navigation case](actions.md#navigation) or [server operation](rules.md#action-result-cases), then indent each argument one more level (`params_block`). Only HTTP request parameters (`request_param`) take a nested `send when`, at most once per parameter. A step’s `result:` lists expected results. Match responses with `response` under `case:`.\n\nTo read a validation result, use `receive_block` as the `process_item`. Inside it, `validation: V-LoginForm.result` is a `key_value`. Writing `validation: V-LoginForm` directly under the step triggers a warning. Under `receive`, some mistakes go undetected. [Check the ID and the result suffix](./actions.md#receive-and-result)."}

${ja
    ? "[工程の分岐](./actions.md#case-and-otherwise)では `stop` と `continue` の一方だけを `case` の末尾に置けます。`Otherwise` では使えません。[並列工程](./actions.md#parallel-and-resolve)の集約には `Resolve` で始まる工程名を使います。"
    : "In a [process branch](./actions.md#case-and-otherwise), only one of stop and continue may appear, last in the case. Neither applies to Otherwise. Start the collecting step’s name with Resolve for [parallel steps](./actions.md#parallel-and-resolve)."}

\`\`\`${fence}
actions_section = h2 , "Actions" , { action_entity | section_prose } ;
action_entity = action_heading , { action_item | entity_prose } ;
action_heading = h3 , [ marker , ":" ] , action_id , inline_text ;

action_item = data_block | from_block | process_block | otherwise_block ;
data_block = h4 , "Data" , { bullet , data_declaration } ;
data_declaration = ? ${ja ? "Action Data の名前・型とその下の source、scope、fields などの指定" : "action data name and type with nested source, scope or fields"} ? ;
from_block = h4 , "From" , { bullet , state_name } ;
otherwise_block = h4 , "Otherwise" , { outcome_item } ;

process_block = h4 , process_marker , ":" , "Process" , inline_text ,
                { process_item | process_case | immediate_effect } ;
process_item = request_block | receive_block | sync_block | server_block
             | rule_check | result_block | when_item | skip_when_item | parallel_group | resolve_group
             | field_validation_sequence | row_from_item ;
row_from_item = bullet , "row from:" , element_id ;
field_validation_sequence = bullet , "validations for field:" , element_id , field_first_violation ;
field_first_violation = bullet , "first violation:" , bullet , validation_id , { bullet , validation_id } ;
request_block = bullet , "request:" , { request_item } ,
                [ request_supersession , { request_item } ] ;
request_supersession = bullet , "supersede requests in:" , layout_id ;
result_block = bullet , "result:" , { bullet , inline_text } ;
receive_block = bullet , "receive:" , { bullet , key_value | bullet , reference } ;
sync_block = bullet , "sync:" , { bullet , sync_detail | bullet , key_value } ;
server_block = bullet , "server:" , { bullet , service_call | bullet , key_value | bullet , params_block } ;
when_item = bullet , "when:" , expression ;
skip_when_item = bullet , "skip when:" , expression ;
parallel_group = bullet , "parallel:" , name ;
resolve_group = bullet , "resolve:" , name ;
process_case = bullet , "case:" , letter , { name_char } , { outcome_item | rule_check | possible_violation } , [ flow_directive ] ;
rule_check = bullet , "check:" , rule_id , { check_note } ;
check_note = bullet , ( "when:" | "passed:" | "violation:" ) , inline_text ;
possible_violation = bullet , "includes violation:" , rule_id ;
flow_directive = bullet , "stop" | bullet , "continue" ;
immediate_effect = bullet , ( "state:" | "navigate:" | "model:" | "view:" ) , expression
                 | bullet , ( display_block | update_block ) ;
\`\`\`

${ja
    ? `- \`case:\` の名前は半角英字で始めます。2文字目以降は半角英数字、ハイフン、アンダースコアを使えます。たとえば \`case: first_attempt-2\` は有効です。
- \`supersede requests in:\` は \`request:\` の直下に置き、値にはその要求を記述した画面、共通枠、部分画面のファイルで定義した Layout ID を1件書きます。省略できます。空欄、未定義の ID、Layout 以外の ID、複数の ID、同じ \`request\` 内の重複、工程直下や \`case\` 内などへの誤配置は、該当行のエラーになります。\`request.params\` の同名キーは HTTP パラメーターです。\`result:\` 内や工程後のメモでは、同じ文字列を説明として扱います。[競合する要求と応答の扱い](./actions.md#request-supersession)を参照してください。
- \`process_item\` は繰り返せますが、競合範囲を指定した工程には \`request_block\` を1つだけ置けます。2つ目以降の \`request:\` 行でエラーになります。複数の要求は工程を分けてください。設計書形式で出力する場合は、競合指定のない工程でも複数の \`request:\` ブロックはエラーになります。
- \`row from:\` は行を使う工程の直下に1件だけ書きます。値はその操作を発火する \`E-*\` です。受信工程、ケース内、重複、未定義の ID、反復外や曖昧な配置は診断されます。[行を選ぶ例](actions.md#row-from)を参照してください。
- \`match by:\` は \`display:\` の直下に \`target: E-*.error\` と \`message: V-*.messages\` と並べ、行の属性名を1件だけ書きます。\`row.\` や参照式の括弧は付けません。重複、誤配置、未定義の検証、反復内の対象を特定できない場合は診断されます。[エラー表示の例](actions.md#match-by)で \`case\` の入れ子を確認できます。
- \`validations for field:\` は工程の直下に置き、同じ入力欄の ID は1工程で1回指定できます。その下に値なしの \`first violation:\` を1回だけ書き、同じファイルに定義した検証の ID を1件以上並べます。欄の未定義・非入力要素、検証の未定義・重複、誤配置はエラーです。欄内では参照順に検査します。
- \`check:\` は工程または \`case:\` の直下に置きます。その下に \`when:\`、\`passed:\`、\`violation:\` をそれぞれ1回まで書けます。値には説明を書きます。
- \`includes violation:\` は \`receive.response\` がある工程の \`case:\` の直下に置きます。箇条書きの子項目は持てません。送信側の工程で同じ ID の \`check:\` が1件だけ見つかると、その違反が受信分岐に至る原因候補として紐付きます。`
    : `- A \`case:\` name starts with an ASCII letter. Further characters can be ASCII letters, digits, hyphens or underscores. For example, \`case: first_attempt-2\` is valid.
- Write \`supersede requests in:\` directly under \`request:\` with one Layout ID defined in the same screen, template, or partial file as the request. The declaration is optional. An empty value, undefined ID, ID of another object type, multiple IDs, duplicate declaration within one request, or a declaration outside the request, such as directly under a step or under a \`case\`, triggers an error on the affected line. The same key in \`request.params\` is an HTTP parameter. The same text in a \`result:\` list or in the notes after a step’s structured content stays part of the description. See [competing requests and their responses](./actions.md#request-supersession).
- The \`process_item\` production can repeat. A step with a supersession declaration can contain only one \`request_block\`. Each additional \`request:\` line triggers an error. Put separate requests in separate steps. Handoff export rejects multiple \`request:\` blocks in one step even without a supersession declaration.
- Place \`row from:\` directly under the step that uses the row. Give it one \`E-*\` ID for the element that starts the action. A receive step, a declaration inside a case, a duplicate, an undefined ID or an invalid or ambiguous repeated placement triggers a diagnostic. See [the row-selection example](actions.md#row-from).
- Place \`match by:\` directly under \`display:\` beside \`target: E-*.error\` and \`message: V-*.messages\`. Give it one row property name, such as \`questionId\`. Duplicate or misplaced declarations, an undefined validation and an unresolved repeated target trigger diagnostics. See [the error display example](actions.md#match-by) for the nesting inside \`case\`.
- Place \`validations for field:\` directly under a step, once per input element ID. Nest one value-less \`first violation:\` list with at least one validation ID defined in the same file. Undefined or non-input elements, undefined or repeated validations, and invalid placement trigger errors. The reference order applies within that field.
- Place \`check:\` directly under a step or \`case:\`. Under each check, you can write \`when:\`, \`passed:\` and \`violation:\` once each. Their values are descriptions.
- Place \`includes violation:\` directly under a \`case:\` in a step with \`receive.response\`. It takes no nested bullets. MarkVSpec links the violation as a possible cause of the receiving case when the sending step contains exactly one \`check:\` with the same ID.`}

${heading(ja, "##", "Non-Canonical Forms", "旧記法などの扱い")}

${nonCanonicalList(ja)}

${heading(ja, "##", "Semantic Constraints", "意味上の制約")}

${semanticConstraints(ja)}

${ja ? '<div id="同期処理の診断"></div>\n\n' : ""}${heading(ja, "##", "Sync Diagnostics", "sync の下で拡張項目として通知されない記法")}

${ja
    ? "`sync:` は[アクション](actions.md)で使える標準の記法です。値を付けずに書いたサービス呼び出しや計算式も、キーと値の組も、`sync:` の下では標準の項目として扱うため、拡張項目の通知は出ません。工程内で文法にないブロックを使うと、拡張データとして保持され、情報（`info`）として通知されることがあります。"
    : "See [process steps](actions.md#blocks) for a `sync:` example. Value-less service or calculation entries and key/value entries under `sync:` are standard process details, not extension item information diagnostics. Unknown process detail blocks outside the canonical Action EBNF may still be retained as extension data with information diagnostics."}
`;
}

function intro(ja) {
  return ja
    ? `MarkVSpec は Markdown を見出し、リスト、表、段落に分けてから、見出しの深さ、節名、箇条書きの内容と入れ子を解釈します。字下げや改行、行内の装飾は Markdown の規則に従います。

- **ID を読む**　[字句](#lexical-tokens)で \`element_id\` を探します。\`"E-" , id_name\` は、固定の接頭辞に名前が続く形です。[ID とマーカー](ids.md)に使用例があります。
- **節の位置を調べる**　[文書](#document)から[認識される節](#recognized-sections)へ進み、[節の推奨順](sections.md)と照合します。
- **処理を調べる**　[アクションの文法](#action-grammar)と[使用例](actions.md)を見比べます。解析できても警告が出る場合は[旧記法などの扱い](#non-canonical-forms)と[意味上の制約](#semantic-constraints)を確認します。

このページで、仕様書の記法と検証時の制約を確認できます。`
    : `MarkVSpec reads headings, lists, tables and paragraphs after Markdown parsing. Heading levels, section titles, list text and nesting determine their meaning. Markdown handles indentation, line wrapping and inline formatting.

- **Read an ID.** Find \`element_id\` under [lexical tokens](#lexical-tokens). The sequence \`"E-" , id_name\` means a fixed prefix followed by a name. See [IDs and markers](ids.md) for examples.
- **Place a section.** Follow [document](#document) to [recognized sections](#recognized-sections) and compare the [recommended order](sections.md).
- **Check a process.** Compare [action grammar](#action-grammar) with [action examples](actions.md). For syntax that parses with a warning, check [non-canonical forms](#non-canonical-forms) and [semantic constraints](#semantic-constraints).

Use this page to check how MarkVSpec parses and validates a specification.`;
}

function heading(ja, level, name, translation) {
  if (!ja || !translation) return `${level} ${name}`;
  const anchor = name.toLowerCase().replaceAll(" ", "-");
  return `<div id="${anchor}"></div>\n\n${level} ${translation}`;
}

function notation(ja) {
  return ja
    ? `このページでは、記法の規則を拡張バッカス・ナウア記法（EBNF）で表します。

- \`=\` の左側に規則の名前、右側にその定義を書きます。
- \`;\` は規則の終わりを示します。
- \`"literal"\` は Markdown の構造を読み取った後に、一字一句一致する必要がある文字列です。
- \`,\` で区切った項目は左から順に続きます。例えば \`letter , { name_char }\` は、先頭の英字に0文字以上の \`name_char\` が続く形です。
- \`|\` は選択肢を区切ります。
- \`...\` は連続する文字の省略を表します。\`"A" | ... | "Z"\` には \`"B"\` から \`"Y"\` も含まれます。
- \`[ x ]\` は省略できます。
- \`{ x }\` は0回以上の繰り返しです。
- 丸括弧で選択肢をまとめます。
- \`? … ?\` は条件を言葉で説明した部分です。例えば \`? Markdown level-1 heading block ?\` は Markdown のレベル1の見出しを表します。疑問符は仕様書に書きません。

\`inline_text\` や \`prose_line\` は自然言語で書いた部分です。どこまでを一つのまとまりとするかは、Markdown の構造と後述の意味上の制約で決まります。`
    : `All productions on this page use EBNF:

- \`=\` defines a production.
- \`;\` ends a production.
- \`"literal"\` is exact source text after Markdown block parsing.
- \`,\` joins items in order. For example, \`letter , { name_char }\` is one letter followed by zero or more \`name_char\` characters.
- \`|\` separates alternatives.
- \`...\` abbreviates a range of consecutive characters. \`"A" | ... | "Z"\` includes \`"B"\` through \`"Y"\`.
- \`[ x ]\` means optional.
- \`{ x }\` means zero or more repetitions.
- Parentheses group alternatives.
- \`? … ?\` describes a condition in words. For example, \`? Markdown level-1 heading block ?\` means a level-one Markdown heading. Omit the question marks in your specification.

Tokens such as \`inline_text\` and \`prose_line\` are natural-language tokens.
They are intentionally bounded by Markdown block parsing and the semantic rules
below, rather than by a character-level lexer.`;
}

function itemTable(items, ja, context) {
  const notes = (ja ? grammarItemNotesJa : grammarItemNotesEn)[context];
  // Dynamic sample and history keys have a classification severity, but valid keys emit no diagnostic.
  const dynamicKeys = ["view-context-sample.property", "preview-scenario.route-property", "preview-scenario.sample-property", "history-entry.property"];
  const diagnostic = (item) => dynamicKeys.includes(context) && item.classification === "represented-extension"
    ? "-"
    : item.diagnosticSeverity ?? "-";
  const rows = items.map((item) => `| \`${item.key}\` | ${item.classification} | ${item.represented ? (ja ? "あり" : "yes") : (ja ? "なし" : "no")} | ${diagnostic(item)} | ${notes?.[item.key] ?? item.description[ja ? "ja" : "en"]} |`);
  return `${ja ? "| 項目 | 分類 | 出力 | 診断 | 説明 |" : "| Item | Classification | Output | Diagnostic | Description |"}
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
  const translations = {
    "preview-scenario.route-property": "シナリオのルートパラメーター",
    "preview-scenario.sample-property": "シナリオのサンプル値",
    "element.tab-item.property": "タブの項目",
    "element.accordion-item.property": "折りたたみの項目",
    "element.action-menu-item.property": "操作メニューの項目",
    "element.display-value-property": "要素の表示内容・リンク先・画像を指定する属性",
    "element.display-value-metadata": "表示する値の種類・取得元・書式"
  };
  const introductions = ja ? {
    "form-group.property": "[フォームの記入例](sections.md#form-groups)のように、`fields:` の下に入力欄の ID を一つずつ並べます。",
    "view-context.property": "[表示用の値の宣言例](sections.md#view-context-samples)では、`### open` の下に `type:` と `values:` を書きます。",
    "view-context-sample.property": "[サンプルの記入例](sections.md#view-context-samples)では、`### help-open` の下に `- ${view.open}: true` を書きます。シナリオでは `view: help-open` でこのサンプルを選びます。",
    "preview-scenario.property": "[状態と同名の基準データ](sections.md#preview-scenarios)では `state:` を省き、`samples:` と `route:` だけを指定できます。別の名前で表示を追加するときは、`state:` に既存の状態名を指定します。省略するとエラーです。",
    "validation.property": "例えば `## Field Validations` では `scope` は節から決まるため、`- scope: field` と書くと警告が出ます。各検証定義の直下では、[検査場所](validations.md#validation-run)を `run: client` または `run: server` で明示できます。省略時の場所は未指定です。\n\n制約ごとに文言を変えるには、[エラーメッセージの例](validations.md#error-messages)のように、各制約の下に `message:` を書きます。",
    "business-rule.property": "判定に使う値は [Inputs](rules.md#rule-inputs)、結果に名前を付ける場合は [Results](rules.md#名前付き判定結果) の記入例を参照してください。",
    "error-code.property": "[エラーコードの宣言例](sections.md#error-codes)では、`ER1` がマーカー、`ERR-EMAIL-ALREADY-REGISTERED` が ID です。",
    "element.tab-item.property": "[タブの記述例](../manual/gallery.md#part-tabs)では、`items:` の下に `- 契約`、その一段下に `- panel: L-Plan` を書きます。",
    "element.accordion-item.property": "[折りたたみの記述例](../manual/gallery.md#part-accordion)では、「特典」の下に表示先の `panel:` と開く条件の `open when:` を並べます。",
    "element.action-menu-item.property": "[操作メニューの記述例](../manual/gallery.md#part-actionmenu)では、`items:` の下に `- 編集`、その一段下に `- action: A-Edit` を書きます。",
    "element.display-value-property": "この表の `label` と `value` は、要素の直下に同じ深さで書きます。`value:` の下に書く `kind`、`source`、`format` は[次の表](#element-display-value-metadata)で確認してください。",
    "element.display-value-metadata": "[表示する値の取得元](elements.md#element-source-metadata)で、固定文言を表す `fixed` などの種類と、`value:` の下に `kind: data` を書く例を確認できます。",
    "history-entry.property": "この表は追加列のキーを扱います。版ごとの日付や作成者、変更内容の書き方は[履歴の記入例](history.md#標準の列で記録する)と[項目と変更本文の境目](history.md#項目と変更本文の境目)を参照してください。",
    "preview-scenario.route-property": "シナリオの `- route:` の下に、経路に含まれる名前と値を一段下げて書きます。[記入例](sections.md#preview-scenarios)で `samples:` と比べられます。",
    "preview-scenario.sample-property": "シナリオの `- samples:` の下に、要素 ID ごとの値や、反復するレイアウト ID ごとの行を書きます。検証 ID には [照合用の違反キー行](sections.md#matched-error-samples)を指定できます。`rows:` の下に `row:` を並べ、動的な候補の子行は行内の候補キーの直下に置きます。[記入例](sections.md#repeat-scenario-rows)を確認してください。"
  } : {
    "form-group.property": "List one input ID per bullet under [fields](sections.md#form-groups).",
    "view-context.property": "Declare a [display variable](sections.md#view-context) with `type` and `values`.",
    "view-context-sample.property": "Select a [sample](sections.md#view-context-samples) by name with `view` in a scenario.",
    "preview-scenario.property": "A [baseline named after a state](sections.md#preview-scenarios) takes only `samples` and `route`. Other names require `state`.",
    "validation.property": "Write `run: client` or `run: server` directly under a validation to [specify its location](validations.md#validation-run). The location is unspecified when omitted. Nest a [message](validations.md#error-messages) under each constraint to vary the text.",
    "business-rule.property": "Compare [inputs](rules.md#inputs-expressions-and-mappings) and [named results](rules.md#named-decisions).",
    "error-code.property": "In the [declaration](sections.md#error-codes), `ER1` is the marker and `ERR-EMAIL-ALREADY-REGISTERED` the ID.",
    "element.tab-item.property": "Put the [panel](../guide/gallery.md#part-tabs) under the tab name.",
    "element.accordion-item.property": "Put [panel and open when](../guide/gallery.md#part-accordion) under the item name.",
    "element.action-menu-item.property": "Nest the [action ID](../guide/gallery.md#part-actionmenu) under the menu item.",
    "element.display-value-property": "Write `label` and `value` at the same depth. Nest metadata under the relevant property.",
    "element.display-value-metadata": "See [source types and examples](elements.md#element-source-metadata).",
    "history-entry.property": "Compare [custom keys](history.md#history-fields) with [the start of the entry body](history.md#entry-metadata).",
    "preview-scenario.route-property": "Indent each name and value under [route](sections.md#preview-scenarios).",
    "preview-scenario.sample-property": "Indent each element, repeating layout or validation ID under [samples](sections.md#preview-scenarios). A validation ID takes [rows of violation keys](sections.md#matched-error-samples). Put each `row:` under `rows:` and each nested option row directly under the option list property of its parent row. See [repeating layout sample rows](sections.md#repeat-scenario-rows)."
  };
  const entries = Object.entries(labels);
  const tables = (items) => items
    .map(([context, label]) => [
      ja && context === "element.display-value-property" ? '<div id="表示する値の属性"></div>' : undefined,
      heading(ja, "####", label, translations[context]),
      introductions[context],
      itemTable(grammarStructuredItemDefinitionsByContext[context] ?? [], ja, context)
    ].filter(Boolean).join("\n\n"))
    .join("\n\n");
  const elementItem = ([context]) => context.startsWith("element.");
  return [
    tables(entries.filter((entry) => !elementItem(entry))),
    ja ? "### 要素内の項目と表示する値" : "### Nested element items and display values",
    tables(entries.filter(elementItem))
  ].join("\n\n");
}

function nonCanonicalList(ja) {
  const lines = actionTopLevelItemDefinitions.concat(actionProcessDetailItemDefinitions)
    .filter((item) => item.classification === "non-canonical")
    .map((item) => `- \`${item.key}\`: ${item.description[ja ? "ja" : "en"]}`);
  const extra = ja
    ? [
      "- `server:` 配下の `POST /login` のような HTTP メソッドとパスの組。`request:` の下に書きます。",
      "- 仕様書に直接書いた htmx などのフレームワークの属性、CSS セレクター、色の値、ピクセル幅、高さ、クラスなど、実装時に決める表示指定。[対応する入力欄の幅](elements.md#width)は仕様として指定できます。"
    ]
    : [
      "- HTTP method/path entries such as `POST /login` under `server:`. Put them under `request:`.",
      "- Raw framework attributes such as htmx attributes, CSS selectors, raw colors, pixel dimensions and CSS classes. Use [relative width presets](elements.md#width) on supported inputs."
    ];
  return ja
    ? `次の記法は診断や互換性のためにのみ認識します。新しい仕様書では使わないでください。分岐ごとの結果は、[工程と分岐の例](actions.md#case-and-otherwise)に沿って各 \`case\` の下に結果を書きます。\n\n${lines.concat(extra).join("\n")}`
    : `Use [the process and case example](actions.md#case-and-otherwise) to write outcomes inside each case. The following forms are recognized only for diagnostics or compatibility.\n\n${lines.concat(extra).join("\n")}`;
}

function semanticConstraints(ja) {
  const lines = ja
    ? [
      "画面仕様書は1画面につき1ファイルにします。",
      "`*` を付けて初期状態にできるのは1つの状態だけです。",
      "[状態の `requires:`](sections.md#composed-preview-scenarios) の下には、表示用の値を `- ${view.名前}: 値` で指定します。",
      "参照先の `E-*`, `L-*`, `A-*`, `R-*`, `V-*`, `ERR-*`, `SCR-*` の各 ID は、関連する仕様書のいずれかで定義します。[ID の重複と参照先の確認](ids.md#id-の重複と参照先の確認)で、要素とレイアウトの違いを確認してください。",
      "`Heading` は `level: 1` から `level: 6` を使います。",
      "`variant` は優先度です。値は `primary`, `secondary`, `tertiary` です。",
      "`tone` は表示の意味です。値は `neutral`, `info`, `success`, `warning`, `danger` です。",
      "`display` と `update` は利用者に見せる結果と部分的な差し替えを表します。フレームワークの属性を直接書く必要はありません。",
      "`View Context` で宣言する値の型は `boolean` または `enum` に限定します。",
      "HTTP リクエストには `request:` を使います。`server:` はサーバー側のサービス呼び出しに使います。"
    ]
    : [
      "One document represents one screen.",
      "Only one state may be marked as initial with `*`.",
      "Under a [state’s `requires:`](sections.md#composed-preview-scenarios), write a display value as `- ${view.name}: value`.",
      "Referenced `E-*`, `L-*`, `A-*`, `R-*`, `V-*`, `ERR-*`, and `SCR-*` IDs should exist in the related document set. Check [uniqueness across viewports](ids.md#sharing-ids-across-viewports).",
      "`Heading` uses `level: 1` through `level: 6`.",
      "`variant` is priority: `primary`, `secondary`, or `tertiary`.",
      "`tone` is semantic intent: `neutral`, `info`, `success`, `warning`, or `danger`.",
      "`display` and `update` describe user-visible results and partial replacement semantics, not raw framework attributes.",
      "View Context definitions are limited to `boolean` or `enum`.",
      "`server:` does not represent an HTTP request. HTTP requests are written under `request:`."
    ];
  return `${ja ? "文法に合っていても、次の制約があります。" : "These constraints are intentionally outside the EBNF body:"}\n\n${lines.map((line) => `- ${line}`).join("\n")}`;
}

function snake(value) {
  return value.replace(/[A-Z]/g, (char, index) => `${index === 0 ? "" : "_"}${char.toLowerCase()}`);
}
