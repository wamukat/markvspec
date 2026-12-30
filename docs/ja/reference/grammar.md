# 文法（Grammar）

<!-- markvspec-coverage:reference.page.grammar -->

MarkVSpec は Markdown を見出し、リスト、表、段落に分けてから、見出しの深さ、節名、箇条書きの内容と入れ子を解釈します。字下げや改行、行内の装飾は Markdown の規則に従います。

- **ID を読む**　[字句](#lexical-tokens)で `element_id` を探します。`"E-" , id_name` は、固定の接頭辞に名前が続く形です。[ID とマーカー](ids.md)に使用例があります。
- **節の位置を調べる**　[文書](#document)から[認識される節](#recognized-sections)へ進み、[節の推奨順](sections.md)と照合します。
- **処理を調べる**　[アクションの文法](#action-grammar)と[使用例](actions.md)を見比べます。解析できても警告が出る場合は[旧記法などの扱い](#non-canonical-forms)と[意味上の制約](#semantic-constraints)を確認します。

このページで、仕様書の記法と検証時の制約を確認できます。

<div id="ebnf-notation"></div>

## EBNF の読み方

このページでは、記法の規則を拡張バッカス・ナウア記法（EBNF）で表します。

- `=` の左側に規則の名前、右側にその定義を書きます。
- `;` は規則の終わりを示します。
- `"literal"` は Markdown の構造を読み取った後に、一字一句一致する必要がある文字列です。
- `,` で区切った項目は左から順に続きます。例えば `letter , { name_char }` は、先頭の英字に0文字以上の `name_char` が続く形です。
- `|` は選択肢を区切ります。
- `...` は連続する文字の省略を表します。`"A" | ... | "Z"` には `"B"` から `"Y"` も含まれます。
- `[ x ]` は省略できます。
- `{ x }` は0回以上の繰り返しです。
- 丸括弧で選択肢をまとめます。
- `? … ?` は条件を言葉で説明した部分です。例えば `? Markdown level-1 heading block ?` は Markdown のレベル1の見出しを表します。疑問符は仕様書に書きません。

`inline_text` や `prose_line` は自然言語で書いた部分です。どこまでを一つのまとまりとするかは、Markdown の構造と後述の意味上の制約で決まります。

<div id="lexical-tokens"></div>

## 字句

```ebnf
letter = "A" | ... | "Z" | "a" | ... | "z" ;
digit = "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" ;
name_char = letter | digit | "-" | "_" ;
name = name_char , { name_char } ;
id_char = ? Unicode の文字（L）・数字（N）または半角ハイフン ? ;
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

marker = ? 半角英数字で始まる1〜12文字。2文字目以降は半角英数字、下線、半角ハイフン ? ;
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
params_block = "params:" , { bullet , ? 引数名 ? , ":" , expression } ;
display_block = "display:" , { display_item } ;
display_item = bullet , ( key_value | match_by_item ) ;
match_by_item = "match by:" , ? a single row property name ? ;
update_block = "update:" , ? indented list of update properties such as target, mode and fragment ? ;
request_item = bullet , http_method , inline_text
             | bullet , "params:" , { request_param }
             | bullet , ? supersede requests in 以外の key_value ? ;
request_param = bullet , ? 送信キー ? , ":" , expression , [ bullet , "send when:" , expression ] ;
sync_detail = service_call | expression ;
service_call = service_name , [ "(" , [ inline_text ] , ")" ] ;
service_name = name , { "." , name } ;
```

`E-表題` は要素の見出しにも `Items` にも使えます。`id_name` に下線や空白は含められません。[宣言と参照の比較](ids.md#見出しと参照に使える文字)を参照してください。`screen_id` と `template_id` は推奨する書式です。文書 ID には同じ字句検査が一律にかかるわけではありません。

`panel_id` は配置専用です。レイアウトやスロットのグループ見出しと `Items` の子参照に使えます。マーカーや操作の `target` が必要な領域には `layout_id` を使います。[グループの使い分け](layout.md#groups)を参照してください。

<div id="document"></div>

## 文書

以下は画面（`type: screen`）の構造です。`[ front_matter ]` は省略しても本文を解析できるという意味です。[検証に必要な項目](file-format.md#front-matter)の `id`、`type`、`title` がなければエラーになります。

共通枠、部分画面、プロジェクト索引の先頭見出しには、それぞれの[文書の種類に合う ID](file-format.md) を使います。

```ebnf
document = [ front_matter ] , screen_heading , { top_level_block } ;
front_matter = "---" , yaml_mapping , "---" ;
yaml_mapping = ? YAML mapping used only for document metadata ? ;
screen_heading = h1 , screen_id , [ inline_text ] ;

top_level_block = section | prose_line ;
section = recognized_section | unknown_section ;
unknown_section = h2 , inline_text , { markdown_block } ;
```

定義用の節として認識されない節（`unknown_section`）も、本文は可能な限りそのまま残します。画面の配置や動作には使いませんが、HTML 設計書の補足に掲載されます。

<div id="recognized-sections"></div>

## 認識される節

```ebnf
recognized_section = states_section
                   | layout_section
                   | slot_section
                   | slots_section
                   | elements_section
                   | form_groups_section
                   | entry_points_section
                   | events_section
                   | actions_section
                   | screen_data_section
                   | view_context_section
                   | view_context_samples_section
                   | preview_scenarios_section
                   | field_validations_section
                   | cross_field_validations_section
                   | validations_section
                   | business_rules_section
                   | error_codes_section
                   | history_fields_section
                   | history_section ;

states_section = h2 , ( "States" ) , { section_block } ;
layout_section = h2 , ( "Layout" | "Layout:" , viewport ) , { section_block } ;
slot_section = h2 , ( "Slot:" , slot_name , [ ":" , viewport ] ) , { section_block } ;
slots_section = h2 , ( "Slots" ) , { section_block } ;
elements_section = h2 , ( "Elements" ) , { section_block } ;
form_groups_section = h2 , ( "Form Groups" ) , { section_block } ;
entry_points_section = h2 , ( "Entry Points" ) , { section_block } ;
events_section = h2 , ( "Events" ) , { section_block } ;
screen_data_section = h2 , ( "Screen Data" ) , { section_block } ;
view_context_section = h2 , ( "View Context" ) , { section_block } ;
view_context_samples_section = h2 , ( "View Context Samples" ) , { section_block } ;
preview_scenarios_section = h2 , ( "Preview Scenarios" ) , { section_block } ;
field_validations_section = h2 , ( "Field Validations" ) , { section_block } ;
cross_field_validations_section = h2 , ( "Cross-field Validations" ) , { section_block } ;
validations_section = h2 , ( "Validations" ) , { section_block } ;
business_rules_section = h2 , ( "Business Rules" ) , { section_prose | business_rule } ;
error_codes_section = h2 , ( "Error Codes" ) , { section_block } ;
history_fields_section = h2 , ( "History Fields" ) , { section_block } ;
history_section = h2 , ( "History" ) , { section_block } ;
```

`actions_section` の定義は[アクションの文法](#action-grammar)にあります。

節は次の順に書くことを推奨します。

`States, Layout:<viewport>/Slot:<name>, Slots, Elements, Form Groups, Entry Points, Events, Actions, Screen Data, View Context, View Context Samples, Preview Scenarios, Field Validations, Cross-field Validations, Validations, Business Rules, Error Codes, History Fields, History`

<div id="entity-headings"></div>

## 要素や操作を宣言する見出し

```ebnf
business_rule = h3 , [ marker , ":" ] , rule_id , [ inline_text ] ,
                { rule_item } , [ first_violation , { rule_item } ] , { rule_subsection } ;
rule_item = ? 判定列を除くルール直下の属性または説明 ? ;
rule_subsection = ? Inputs または Results の見出しとその内容 ? ;
first_violation = bullet , "first violation:" , bullet , rule_id , { bullet , rule_id } ;
entity_heading = element_heading | action_heading | other_heading ;
element_heading = h3 , [ marker , ":" ] , element_id , inline_text ;
other_heading = ? レイアウト、パネル、フォーム、検証、業務ルール、エラーコードの各節に従う見出し ? ;
named_heading = h3 , name , [ inline_text ] ;
subsection_heading = h4 , inline_text ;
```

ID の後の `inline_text` は、要素では型、操作では名前です。`### E-Email Input` の `Input` は入力欄の型、`### A-Save 保存` の「保存」は操作名です。

`action_heading` の定義は[アクションの文法](#action-grammar)にあります。プレビューや出力した参照表に短いマーカーを表示したい場合は、ID の前にマーカーを付けます。省略もできます。

<div id="structured-item-classification"></div>

## 項目の分類と診断

ここでは、項目名がどの位置で認識されるかを調べます。見出しや箇条書きの入れ子を含む記述例は、[節の書き方](sections.md)、[要素](elements.md)、[操作](actions.md)、[履歴](history.md)で確認できます。

表の分類は標準の項目（`canonical`）、標準外の記法（`non-canonical`）、出力に残る拡張項目（`represented-extension`）です。

[要素型](./elements.md#common-types)が未知の `Widget` なら警告です。既知の要素で未定義の属性（例 `customFlag: true`）は拡張項目として出力に残り、情報（`info`）として通知されます。標準の表示効果は保証されません。工程（`Process`）の直下の `- raw note` のように `unrepresented-source-text` の警告が出た行はファイルにだけ残ります。説明なら `Notes` に、仕様なら対応する属性に移してください。
<!-- Generated from packages/core/src/grammar-definition.ts. Run npm run docs:grammar after editing the definition. -->

<div id="action-top-level-items"></div>

### 操作の直下に書く項目

| 項目 | 分類 | 出力 | 診断 | 説明 |
| --- | --- | --- | --- | --- |
| `#### Data` | canonical | あり | - | 画面データ宣言。 |
| `#### From` | canonical | あり | - | 操作を開始できる状態。 |
| `#### Pn: Process` | canonical | あり | - | マーカー付きの工程。 |
| `#### Otherwise` | canonical | あり | - | どの分岐にも当てはまらない場合の結果。 |
| `Triggered` | non-canonical | なし | warning | 操作のきっかけをまとめる旧記法。要素の `action` または `Events` を使います。 |

<div id="action-process-items"></div>

### 工程に書く項目

表には工程内の複数の階層の項目をまとめています。同期計算の項目は [sync の診断](#sync-diagnostics)も確認してください。`result:` は工程直下で結果を説明します。`response` は `receive` の下で受信元、`case` の下で応答条件を指定します。`stop` と `continue` は `case` の末尾、`send when` は `request` → `params` → 個々の送信項目の下に置きます。[Login の例](./actions.md#receive-and-result)では、工程の `receive:` の下に `validation: V-LoginForm.result` を一段下げて書きます。

| 項目 | 分類 | 出力 | 診断 | 説明 |
| --- | --- | --- | --- | --- |
| `request` | canonical | あり | - | HTTP リクエストの内容。 |
| `supersede requests in` | canonical | あり | - | 先行要求を中止する範囲の Layout ID。指定する場合は `request` の直下に1回だけ書きます。 |
| `receive` | canonical | あり | - | 外部から受け取る結果。 |
| `sync` | canonical | あり | - | 同期処理で行うサービス呼び出しや計算。 |
| `server` | canonical | あり | - | サーバー側のサービス呼び出し。HTTP メソッドとパスは `request` に書きます。 |
| `response` | canonical | あり | - | 応答の分類。 |
| `validation` | canonical | あり | - | 検証の内容。 |
| `validations for field` | canonical | あり | - | 工程直下で独立した検査リストを持つ入力要素 ID（E-*）。同じ工程で各欄を1回指定できます。 |
| `when` | canonical | あり | - | 工程を実行する条件。 |
| `skip when` | canonical | あり | - | 工程を飛ばす条件。 |
| `row from` | canonical | あり | - | 反復 Layout に配置した発火元の要素 ID（E-*）を1件指定します。押した行を使う工程の直下に書きます。 |
| `check` | canonical | あり | - | 工程直下または case 内で同一文書の Business Rule を参照します。 |
| `parallel` | canonical | あり | - | 並列に実行する工程のグループ。 |
| `resolve` | canonical | あり | - | 並列処理の結果を集約するグループ。 |
| `case` | canonical | あり | - | 工程の結果による分岐。 |
| `includes violation` | canonical | あり | - | 受信側の case に至り得る原因の一つとして Business Rule の違反を参照します。 |
| `state` | canonical | あり | - | 直ちに切り替える状態。 |
| `navigate` | canonical | あり | - | 直ちに移動する画面。 |
| `display` | canonical | あり | - | 表示先と表示する内容。 |
| `update` | canonical | あり | - | 部分更新の内容。 |
| `model` | canonical | あり | - | 画面データの変更。 |
| `view` | canonical | あり | - | 表示用の値の変更。 |
| `stop` | canonical | あり | - | 分岐後の処理の進め方。 |
| `save` | canonical | あり | - | ケース別データ受渡し。 |
| `restore` | canonical | あり | - | ケース別データ受渡し。 |
| `consume` | canonical | あり | - | ケース別データ受渡し。 |
| `discard` | canonical | あり | - | ケース別データ受渡し。 |
| `send when` | canonical | あり | - | 送信項目単位の条件。 |
| `after initial display` | canonical | あり | - | 初回表示後に一度だけ後続を起動。 |
| `continue` | canonical | あり | - | 分岐後の処理の進め方。 |
| `Effects` | non-canonical | なし | warning | 処理の結果をまとめる旧記法。 |
| `input` | non-canonical | なし | warning | 工程の項目をまとめる旧記法。 |
| `inputs` | non-canonical | なし | warning | 工程の項目をまとめる旧記法。 |
| `condition` | non-canonical | なし | warning | 工程の項目をまとめる旧記法。 |
| `conditions` | non-canonical | なし | warning | 工程の項目をまとめる旧記法。 |
| `cases` | non-canonical | なし | warning | 工程の項目をまとめる旧記法。 |

[判定の説明](actions.md#rule-check)は工程直下または分岐内の `check` の下に置きます。`includes violation` は受信分岐に限ります。判定順は [Business Rules](rules.md#first-violation) の `first violation` で指定します。

| 項目 | 分類 | 出力 | 診断 | 説明 |
| --- | --- | --- | --- | --- |
| `when` | canonical | あり | - | ルールを判定する時点の説明。 |
| `passed` | canonical | あり | - | 判定通過時の処理の説明。 |
| `violation` | canonical | あり | - | ルール違反時の処理の説明。 |

[入力欄ごとの検査](actions.md#field-validation-order)は工程直下の `validations for field:` に書き、次の項目を一段下に置きます。

| 項目 | 分類 | 出力 | 診断 | 説明 |
| --- | --- | --- | --- | --- |
| `first violation` | canonical | あり | - | 同一文書の検査 ID（V-*）を順に並べる、値なしの項目。最初の違反でその欄の検査を打ち切ります。 |

<div id="element-structured-properties"></div>

### 要素に共通する属性

- `marker`
- `label`
- `label src`
- `placeholder src`
- `description`
- `help`
- `help src`
- `hint`
- `message`
- `message src`
- `sample`
- `source`
- `purpose`
- `text`
- `value`
- `src`
- `format`
- `initial value`
- `required`
- `readonly`
- `optional`
- `visible when`
- `hidden when`
- `disabled when`
- `variant`
- `tone`
- `validation`
- `input rule`
- `error text`
- `action`
- `action event`

[共通の属性](elements.md#common-properties)で値の書き方を、[要素の一覧](elements.md#common-types)で型ごとに使える属性を確認できます。未定義の属性も拡張項目として出力に残り、情報（`info`）として通知されます。

<div id="layout-metadata-properties"></div>

### レイアウトの属性

次のキーは `#### Items` より前に書きます。[配置モード](layout.md#modes)は単独の箇条書きです。[属性の値](layout.md#properties)、[親子の条件](layout.md#conditions)、[ビューポートの省略による警告](layout.md#viewport)も参照してください。

- `active when`
- `align`
- `columns`
- `description`
- `disabled when`
- `enabled when`
- `gap`
- `hidden when`
- `justify`
- `marker`
- `overlay`
- `partial`
- `purpose`
- `repeat`
- `selected when`
- `variant`
- `visible when`
- `wrap`

レイアウトの未定義の属性も拡張項目として出力に残り、情報（`info`）として通知されます。

<div id="repeated-layouts-and-dynamic-options"></div>

### レイアウトの反復と動的な選択候補

[レイアウトを1段反復する](layout.md#repeat-layout)には、グループの直下で `repeat:` の下に `src:` を書きます。[選択方式が行によって変わる要素](elements.md#choice-group)では、要素の直下に `multiple when:` と `options:` を置きます。`options:` の子は、行から候補を得る `src:` と候補1件の属性名です。

<div id="layout-repeat-source"></div>

#### レイアウトの反復元

| 項目 | 分類 | 出力 | 診断 | 説明 |
| --- | --- | --- | --- | --- |
| `src` | canonical | あり | - | 反復元のコレクション。プレビューは Layout ID に対応するシナリオのサンプル行を使います。 |

<div id="choicegroup-properties"></div>

#### ChoiceGroup の項目

| 項目 | 分類 | 出力 | 診断 | 説明 |
| --- | --- | --- | --- | --- |
| `multiple when` | canonical | あり | - | 必須の行条件。true なら複数選択、false なら単一選択で表示します。 |
| `options` | canonical | あり | - | 各行の候補の取得元と、候補内の属性を指定します。 |

<div id="choicegroup-option-mapping"></div>

#### ChoiceGroup の候補属性

| 項目 | 分類 | 出力 | 診断 | 説明 |
| --- | --- | --- | --- | --- |
| `src` | canonical | あり | - | 必須。現在の行から候補一覧を参照します。 |
| `label` | canonical | あり | - | 必須。候補の表示名を持つ属性名を書きます。 |
| `value` | canonical | あり | - | 必須。候補 ID を持つ属性名を書きます。 |
| `selected` | canonical | あり | - | 候補の選択状態を真偽値で示す属性名を書きます。省略できます。 |

<div id="slot-definition-properties"></div>

### スロットの属性

- `required`
- `default`
- `purpose`
- `description`

[Slots と Slot の記入例](sections.md#slots)で、テンプレートの定義と画面側の指定を見比べます。スロットの定義で未定義の属性を使うと、表示用のデータに含まれず警告が出ます。

<div id="節別の項目"></div>

<div id="section-structured-items"></div>

### 節別の項目名と診断

表の「診断」の `-` は、項目名を認識した段階では診断がないことを示します。項目の使い方や値の診断は「説明」で確認してください。

Form Groups、Preview Scenarios、Business Rules の各定義の直下に、表にない `- customFlag: true` を書くと、`validate` は `Unknown structured item` と警告し、出力にはその指定が残りません。要素の拡張属性とは扱いが異なります。

#### Form Groups

[フォームの記入例](sections.md#form-groups)のように、`fields:` の下に入力欄の ID を一つずつ並べます。

| 項目 | 分類 | 出力 | 診断 | 説明 |
| --- | --- | --- | --- | --- |
| `marker` | canonical | あり | - | グループの目印。例 `marker: F1` |
| `description` | canonical | あり | - | グループの説明。 |
| `purpose` | canonical | あり | - | 入力欄をまとめる目的。 |
| `fields` | canonical | あり | - | グループに含める入力欄の ID の一覧。 |
| `submit` | canonical | あり | - | 送信時の操作。例 `submit: A-Submit` |

#### View Context

[表示用の値の宣言例](sections.md#view-context-samples)では、`### open` の下に `type:` と `values:` を書きます。

| 項目 | 分類 | 出力 | 診断 | 説明 |
| --- | --- | --- | --- | --- |
| `type` | canonical | あり | - | 表示用の値の型。真偽値なら `boolean`、選択肢なら `enum`。 |
| `scope` | canonical | あり | - | テンプレートで `scope: shared` を書くと、そのテンプレートを使う画面から値を参照できます。 |
| `values` | canonical | あり | - | 候補の一覧。既定値の末尾に `*` を付けます。 |

#### View Context Samples

[サンプルの記入例](sections.md#view-context-samples)では、`### help-open` の下に `- ${view.open}: true` を書きます。シナリオでは `view: help-open` でこのサンプルを選びます。

| 項目 | 分類 | 出力 | 診断 | 説明 |
| --- | --- | --- | --- | --- |
| `view context key` | represented-extension | あり | - | `View Context` で宣言した名前をキーとするサンプル値。 |

#### Preview Scenarios

[状態と同名の基準データ](sections.md#preview-scenarios)では `state:` を省き、`samples:` と `route:` だけを指定できます。別の名前で表示を追加するときは、`state:` に既存の状態名を指定します。省略するとエラーです。

| 項目 | 分類 | 出力 | 診断 | 説明 |
| --- | --- | --- | --- | --- |
| `state` | canonical | あり | - | 表示する状態の名前。例 `state: idle` |
| `model` | canonical | あり | - | シナリオで参照するモデル。 |
| `view` | canonical | あり | - | View Context Samples で定義したサンプルの名前。 |
| `route` | canonical | あり | - | パスの引数やフラグメントの例。 |
| `samples` | canonical | あり | - | 要素や繰り返し行に表示するサンプル値。 |
| `before` | canonical | あり | - | このシナリオを指定した状態やシナリオの前に表示します。 |
| `cases` | canonical | あり | - | 表示する結果の参照。例 `A-SubmitLogin.P1.invalid` |
| `template` | canonical | あり | - | 共通枠の選択。下の `scenario:` にテンプレートの追加シナリオ名を書きます。 |
| `partials` | canonical | あり | - | 配置先の Layout ID ごとに部分画面を選択します。ID の下の `scenario:` に部分画面の追加シナリオ名を書きます。 |

<div id="preview-scenario-route-entries"></div>

#### シナリオのルートパラメーター

シナリオの `- route:` の下に、経路に含まれる名前と値を一段下げて書きます。[記入例](sections.md#preview-scenarios)で `samples:` と比べられます。

| 項目 | 分類 | 出力 | 診断 | 説明 |
| --- | --- | --- | --- | --- |
| `route parameter key` | represented-extension | あり | - | 画面のルートパラメーター名をキーとするサンプル値。 |

<div id="preview-scenario-sample-entries"></div>

#### シナリオのサンプル値

シナリオの `- samples:` の下に、要素 ID ごとの値や、反復するレイアウト ID ごとの行を書きます。検証 ID には [照合用の違反キー行](sections.md#matched-error-samples)を指定できます。`rows:` の下に `row:` を並べ、動的な候補の子行は行内の候補キーの直下に置きます。[記入例](sections.md#repeat-scenario-rows)を確認してください。

| 項目 | 分類 | 出力 | 診断 | 説明 |
| --- | --- | --- | --- | --- |
| `element id` | represented-extension | あり | - | 要素 ID をキーとするサンプル値。 |
| `layout id` | represented-extension | あり | - | 反復する Layout ID（L-*）をキーとするサンプル行。 |
| `validation id` | represented-extension | あり | - | match by が参照する検査 ID（V-*）をキーとする違反キーのサンプル行。 |
| `rows` | canonical | あり | - | サンプル行の一覧。[] を明示すると継承値を上書きして0件にします。 |
| `row` | canonical | あり | - | サンプルの1行。反復 Layout の行内のキーには候補行の一覧を書けます。 |
| `source row key` | represented-extension | あり | - | 元データの列名をキーとするサンプル行の値。 |

#### Validations

例えば `## Field Validations` では `scope` は節から決まるため、`- scope: field` と書くと警告が出ます。各検証定義の直下では、[検査場所](validations.md#validation-run)を `run: client` または `run: server` で明示できます。省略時の場所は未指定です。

制約ごとに文言を変えるには、[エラーメッセージの例](validations.md#error-messages)のように、各制約の下に `message:` を書きます。

| 項目 | 分類 | 出力 | 診断 | 説明 |
| --- | --- | --- | --- | --- |
| `marker` | canonical | あり | - | 検証の目印。例 `marker: V1` |
| `description` | canonical | あり | - | 検査する内容の説明。 |
| `target` | canonical | あり | - | 検証対象の入力欄、フォームグループ、受信値。例 `target: E-EmailInput` |
| `scope` | canonical | あり | - | 検証の範囲は節から決まります。明記すると警告が出ます。 |
| `run` | canonical | あり | - | 検査場所。検証定義の直下に `client` または `server` を1回指定できます。省略は未指定です。空値、不明な値、複数値、重複はエラーです。 |
| `inputs` | canonical | あり | - | 複合検証で比較する入力欄の ID の一覧。 |
| `rules` | canonical | あり | - | この検証に含めるルールの一覧。 |
| `constraints` | canonical | あり | - | 入力値が満たす制約。例 `required`、`email` |
| `check` | canonical | あり | - | 検査する条件。例 `check: digits, final 1..100` |
| `when` | canonical | あり | - | 検査を行う条件。例 `when: confirm AND ${rule.field} = required` |
| `message` | canonical | あり | - | 検証に失敗したときの文言。 |
| `messages` | canonical | あり | - | 検証に失敗したときの文言の一覧。`V-SubmitRequest.messages` のように参照します。 |
| `error code` | canonical | あり | - | Error Codes に定義したコードの ID。 |

#### Business Rules

判定に使う値は [Inputs](rules.md#rule-inputs)、結果に名前を付ける場合は [Results](rules.md#名前付き判定結果) の記入例を参照してください。

| 項目 | 分類 | 出力 | 診断 | 説明 |
| --- | --- | --- | --- | --- |
| `marker` | canonical | あり | - | 業務ルールの目印。例 `marker: R1` |
| `description` | canonical | あり | - | 判断の内容。例 `description: A registered email cannot be reused.` |
| `when` | canonical | あり | - | 条件。例 `when: account.status is locked` |
| `effect` | canonical | あり | - | 結果。例 `effect: disable E-SignInButton` |
| `message` | canonical | あり | - | 文言。例 `message: Account is locked.` |
| `messages` | canonical | あり | - | 文言の一覧。値があれば `message` より優先。 |
| `appliesTo` | canonical | あり | - | 適用先の記録。例 `appliesTo: E-Name` |
| `priority` | canonical | あり | - | 優先度の記録。例 `priority: high` |
| `first violation` | canonical | あり | - | 同一文書の Business Rule を順に判定し、最初の違反で判定を打ち切ります。 |

#### Error Codes

[エラーコードの宣言例](sections.md#error-codes)では、`ER1` がマーカー、`ERR-EMAIL-ALREADY-REGISTERED` が ID です。

| 項目 | 分類 | 出力 | 診断 | 説明 |
| --- | --- | --- | --- | --- |
| `marker` | canonical | あり | - | エラーコードの目印。例 `ER1` |
| `business rule` | canonical | あり | - | 必須。違反したルール。例 `business rule: R-EmailMustBeUnique` |
| `target` | canonical | あり | - | 必須。表示先。例 `target: E-EmailInput.error` |
| `message` | canonical | あり | - | 必須。エラーコード一覧に記載する文言。 |
| `display` | canonical | あり | - | 必須。表示方法。例 `display: inline` |
| `tone` | canonical | あり | - | 文言が示す意味。例 `tone: danger` |
| `description` | canonical | あり | - | 原因や対処方法などの説明。 |

#### History Fields

| 項目 | 分類 | 出力 | 診断 | 説明 |
| --- | --- | --- | --- | --- |
| `label` | canonical | あり | - | 履歴の列名。例 `label: Ticket` |
| `required` | canonical | あり | - | 各版に記入が必要なら `true`。 |
| `type` | canonical | あり | - | 文字列なら `string`、日付を検査する場合は `date`。 |

#### History

この表は追加列のキーを扱います。版ごとの日付や作成者、変更内容の書き方は[履歴の記入例](history.md#標準の列で記録する)と[項目と変更本文の境目](history.md#項目と変更本文の境目)を参照してください。

| 項目 | 分類 | 出力 | 診断 | 説明 |
| --- | --- | --- | --- | --- |
| `field key` | represented-extension | あり | - | `History Fields` で定義した項目に記録する値。 |

### 要素内の項目と表示する値

<div id="element-tabs-items"></div>

#### タブの項目

[タブの記述例](../manual/gallery.md#part-tabs)では、`items:` の下に `- 契約`、その一段下に `- panel: L-Plan` を書きます。

| 項目 | 分類 | 出力 | 診断 | 説明 |
| --- | --- | --- | --- | --- |
| `panel` | canonical | あり | - | 選択したときに表示する領域。例 `panel: L-ProfilePanel` |
| `action` | canonical | あり | - | 選択時に呼ぶ操作の ID。 |
| `active when` | canonical | あり | - | このタブを選択中にする条件。 |

<div id="element-accordion-items"></div>

#### 折りたたみの項目

[折りたたみの記述例](../manual/gallery.md#part-accordion)では、「特典」の下に表示先の `panel:` と開く条件の `open when:` を並べます。

| 項目 | 分類 | 出力 | 診断 | 説明 |
| --- | --- | --- | --- | --- |
| `panel` | canonical | あり | - | 展開する領域。例 `panel: L-SavedFiltersPanel` |
| `action` | canonical | あり | - | 開閉時に呼ぶ操作の ID。 |
| `open when` | canonical | あり | - | この項目を開いて表示する条件。 |

<div id="element-actionmenu-items"></div>

#### 操作メニューの項目

[操作メニューの記述例](../manual/gallery.md#part-actionmenu)では、`items:` の下に `- 編集`、その一段下に `- action: A-Edit` を書きます。

| 項目 | 分類 | 出力 | 診断 | 説明 |
| --- | --- | --- | --- | --- |
| `action` | canonical | あり | - | 選択時に呼ぶ操作の ID。 |
| `tone` | canonical | あり | - | 操作の意味。例 `tone: danger` |
| `disabled when` | canonical | あり | - | この項目を選択できなくする条件。 |

<div id="表示する値の属性"></div>

<div id="element-display-value-properties"></div>

#### 要素の表示内容・リンク先・画像を指定する属性

この表の `label` と `value` は、要素の直下に同じ深さで書きます。`value:` の下に書く `kind`、`source`、`format` は[次の表](#element-display-value-metadata)で確認してください。

| 項目 | 分類 | 出力 | 診断 | 説明 |
| --- | --- | --- | --- | --- |
| `value` | canonical | あり | - | 表示する値。 |
| `label` | canonical | あり | - | 入力欄やボタンの名前。 |
| `placeholder` | canonical | あり | - | 未入力時に表示する記入例。 |
| `text` | canonical | あり | - | 表示する本文。 |
| `message` | canonical | あり | - | 利用者に伝えるメッセージ。 |
| `hint` | canonical | あり | - | 入力方法などの補足。 |
| `href` | canonical | あり | - | リンクの移動先。 |
| `src` | canonical | あり | - | 画像などの参照先。 |
| `alt` | canonical | あり | - | 画像を説明する代替テキスト。 |

<div id="element-display-value-metadata"></div>

#### 表示する値の種類・取得元・書式

[表示する値の取得元](elements.md#element-source-metadata)で、固定文言を表す `fixed` などの種類と、`value:` の下に `kind: data` を書く例を確認できます。

| 項目 | 分類 | 出力 | 診断 | 説明 |
| --- | --- | --- | --- | --- |
| `kind` | canonical | あり | - | 固定文言やデータ参照など、値の種類。 |
| `source` | canonical | あり | - | 値の取得元。 |
| `format` | canonical | あり | - | 日付などの表示書式。 |

<div id="action-grammar"></div>

## アクションの文法

[Data の宣言](./actions.md#action-data)は画面データと同じ書式です。[遷移の引数](actions.md#navigation)と[サーバー処理の引数](rules.md#action-result-cases)は `params_block` で表します。`case:` または `server:` の下に `- params:` を置き、引数の行をさらに一段下げます。HTTP 要求の `request:` では `request_param` の子に `send when` を一つだけ置けます。`result_block` は要求などの結果の説明で、応答の分類には `process_case` の中の `response` を使います。

検証結果を読む場合、`process_item` は `receive_block`、その中の `key_value` が `validation: V-LoginForm.result` に当たります。工程直下に `validation: V-LoginForm` と書くと警告が出ます。`receive` の下では参照の誤りを検出できない場合があるので、[検証 ID と参照の末尾](./actions.md#receive-and-result)を確認してください。

[工程の分岐](./actions.md#case-and-otherwise)では `stop` と `continue` の一方だけを `case` の末尾に置けます。`Otherwise` では使えません。[並列工程](./actions.md#parallel-and-resolve)の集約には `Resolve` で始まる工程名を使います。

```ebnf
actions_section = h2 , "Actions" , { action_entity | section_prose } ;
action_entity = action_heading , { action_item | entity_prose } ;
action_heading = h3 , [ marker , ":" ] , action_id , inline_text ;

action_item = data_block | from_block | process_block | otherwise_block ;
data_block = h4 , "Data" , { bullet , data_declaration } ;
data_declaration = ? Action Data の名前・型とその下の source、scope、fields などの指定 ? ;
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
```

- `case:` の名前は半角英字で始めます。2文字目以降は半角英数字、ハイフン、アンダースコアを使えます。たとえば `case: first_attempt-2` は有効です。
- `supersede requests in:` は `request:` の直下に置き、値にはその要求を記述した画面、共通枠、部分画面のファイルで定義した Layout ID を1件書きます。省略できます。空欄、未定義の ID、Layout 以外の ID、複数の ID、同じ `request` 内の重複、工程直下や `case` 内などへの誤配置は、該当行のエラーになります。`request.params` の同名キーは HTTP パラメーターです。`result:` 内や工程後のメモでは、同じ文字列を説明として扱います。[競合する要求と応答の扱い](./actions.md#request-supersession)を参照してください。
- `process_item` は繰り返せますが、競合範囲を指定した工程には `request_block` を1つだけ置けます。2つ目以降の `request:` 行でエラーになります。複数の要求は工程を分けてください。設計書形式で出力する場合は、競合指定のない工程でも複数の `request:` ブロックはエラーになります。
- `row from:` は行を使う工程の直下に1件だけ書きます。値はその操作を発火する `E-*` です。受信工程、ケース内、重複、未定義の ID、反復外や曖昧な配置は診断されます。[行を選ぶ例](actions.md#row-from)を参照してください。
- `match by:` は `display:` の直下に `target: E-*.error` と `message: V-*.messages` と並べ、行の属性名を1件だけ書きます。`row.` や参照式の括弧は付けません。重複、誤配置、未定義の検証、反復内の対象を特定できない場合は診断されます。[エラー表示の例](actions.md#match-by)で `case` の入れ子を確認できます。
- `validations for field:` は工程の直下に置き、同じ入力欄の ID は1工程で1回指定できます。その下に値なしの `first violation:` を1回だけ書き、同じファイルに定義した検証の ID を1件以上並べます。欄の未定義・非入力要素、検証の未定義・重複、誤配置はエラーです。欄内では参照順に検査します。
- `check:` は工程または `case:` の直下に置きます。その下に `when:`、`passed:`、`violation:` をそれぞれ1回まで書けます。値には説明を書きます。
- `includes violation:` は `receive.response` がある工程の `case:` の直下に置きます。箇条書きの子項目は持てません。送信側の工程で同じ ID の `check:` が1件だけ見つかると、その違反が受信分岐に至る原因候補として紐付きます。

<div id="non-canonical-forms"></div>

## 旧記法などの扱い

次の記法は診断や互換性のためにのみ認識します。新しい仕様書では使わないでください。分岐ごとの結果は、[工程と分岐の例](actions.md#case-and-otherwise)に沿って各 `case` の下に結果を書きます。

- `Triggered`: 操作のきっかけをまとめる旧記法。要素の `action` または `Events` を使います。
- `Effects`: 処理の結果をまとめる旧記法。
- `input`: 工程の項目をまとめる旧記法。
- `inputs`: 工程の項目をまとめる旧記法。
- `condition`: 工程の項目をまとめる旧記法。
- `conditions`: 工程の項目をまとめる旧記法。
- `cases`: 工程の項目をまとめる旧記法。
- `server:` 配下の `POST /login` のような HTTP メソッドとパスの組。`request:` の下に書きます。
- 仕様書に直接書いた htmx などのフレームワークの属性、CSS セレクター、色の値、ピクセル幅、高さ、クラスなど、実装時に決める表示指定。[対応する入力欄の幅](elements.md#width)は仕様として指定できます。

<div id="semantic-constraints"></div>

## 意味上の制約

文法に合っていても、次の制約があります。

- 画面仕様書は1画面につき1ファイルにします。
- `*` を付けて初期状態にできるのは1つの状態だけです。
- [状態の `requires:`](sections.md#composed-preview-scenarios) の下には、表示用の値を `- ${view.名前}: 値` で指定します。
- 参照先の `E-*`, `L-*`, `A-*`, `R-*`, `V-*`, `ERR-*`, `SCR-*` の各 ID は、関連する仕様書のいずれかで定義します。[ID の重複と参照先の確認](ids.md#id-の重複と参照先の確認)で、要素とレイアウトの違いを確認してください。
- `Heading` は `level: 1` から `level: 6` を使います。
- `variant` は優先度です。値は `primary`, `secondary`, `tertiary` です。
- `tone` は表示の意味です。値は `neutral`, `info`, `success`, `warning`, `danger` です。
- `display` と `update` は利用者に見せる結果と部分的な差し替えを表します。フレームワークの属性を直接書く必要はありません。
- `View Context` で宣言する値の型は `boolean` または `enum` に限定します。
- HTTP リクエストには `request:` を使います。`server:` はサーバー側のサービス呼び出しに使います。

<div id="同期処理の診断"></div>

<div id="sync-diagnostics"></div>

## sync の下で拡張項目として通知されない記法

`sync:` は[アクション](actions.md)で使える標準の記法です。値を付けずに書いたサービス呼び出しや計算式も、キーと値の組も、`sync:` の下では標準の項目として扱うため、拡張項目の通知は出ません。工程内で文法にないブロックを使うと、拡張データとして保持され、情報（`info`）として通知されることがあります。
