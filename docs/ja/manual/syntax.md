# 書く位置と記号を調べる

「メール欄を増やす」なら、表示する場所に ID を置き、同じ ID で入力欄の種類を宣言します。記述の意味を決めるのは **どの見出しの下にあるか** と **箇条書きの深さ** です。[文書構造の図](structure.md)で、画面全体から一つの指定までの関係を見られます。完成したファイルは[白紙から始める例](screen.md)で確認できます。

## ファイルの先頭

先頭の `---` から次の `---` までが YAML の Front Matter です。画面、共通枠、部分画面では `id`、`type`、`title` が必須です。その下に `# ID タイトル` を書きます。上と異なる ID やタイトルを入れると警告が出ます。

```markdown markvspec-skip reason=requires-cross-section-context
---
id: SCR-PLAN
type: screen
title: プランを選ぶ
locale: ja
route: /plans
---

# SCR-PLAN プランを選ぶ

契約者が月払いか年払いかを選ぶ画面です。
```

| 指定 | 意味 |
| --- | --- |
| `type: screen` と `SCR-…` | 単独の画面。一画面ずつ `.vspec.md` に保存 |
| `type: template` と `TPL-…` | 画面間で共有する外枠。差し込み先を宣言 |
| `type: partial` と `PRT-…` | 親に埋める部分画面。親からファイルを参照 |
| `description`、`route` | 文書の概要、画面を開く経路。操作の送信先は別に指定 |
| `locale`、`messages` | 出力見出しの言語と辞書の場所。[表示する言葉を選ぶ](labels.md) |
| `default-state` | [一枚の図を描くときの既定値](../reference/file-format.md#default-state)。設計書の状態図の先頭は [States](views.md) の `*` で指定 |
| `template`、`references` | [共通枠の ID とファイル、埋め込む部分画面の参照](reuse.md) |

複数ファイルを束ねる[プロジェクト索引](project.md)は `.vspec.project.md` に保存します。索引の `type: project` を単独画面に指定するとエラーです。

## 見出しと箇条書き

```markdown markvspec-skip reason=requires-cross-section-context
## Layout: mobile

### L-Contact 連絡先

- stack

#### Items

- "メール": E-Email

## Elements

### 2:E-Email Input

返信を受け取る欄です。

- type: email
- input rule:
  - max length: 80
```

- `##` は節、`###` は定義、`####` はその中の区切りです。見出しの `#` の後に半角スペースを入れます。
- `Items` には置く順に ID を書きます。`### 2:E-Email Input` は番号、ID、型の宣言です。表示名だけを直すときは ID を維持します。
- `max length` は `input rule` の子なので半角スペース二つ分深くします。タブで字下げするとコードとして解釈される場合があります。表を貼り付けても項目の宣言にはなりません。
- 最初の節より前の段落は文書の説明、節の冒頭はその節の説明です。項目の箇条書きの前には意図を、後には補足を書きます。作業用のコメントは単独の行に `<!-- 要確認 -->` と書きます。本文と同じ行に書いたコメントは出力に残ることがあります。
- 最後の項目に続いて節全体への補足を書くときは、`### Section Notes` で区切ります。配布相手にも読んでほしい未決事項は段落に残します。

<div id="id-と番号の違い"></div>

## 原文で参照する ID と図で照合するマーカー

| 指したいもの | 例 |
| --- | --- |
| 領域、見た目を整えるパネル | `L-Contact`、`P-Inline` |
| 項目、フォームグループ | `E-Email`、`F-Contact` |
| 操作、操作内の工程、応答 | `A-Send`、`P1`、`A-Send.P1.response` |
| 検証、業務ルール、エラーコード | `V-Email`、`R-Unique`、`ERR-DUPLICATE` |

`E-`、`L-`、`P-`、`F-`、`A-`、`V-`、`R-`、`ERR-` の後ろには文字・数字・半角ハイフンを1文字以上続けます。大文字と小文字を区別します。日本語の文字も使えます。`E-メール2` は一つの ID です。`E-Mail_Box` のような下線や途中の空白は避けます。

図で参照する短い番号をマーカーと呼びます。`### 2:E-Email Input` の `2` は任意で、参照するときは `E-Email` だけを書きます。マーカーは英数字で始まる半角英数字、下線、ハイフンの1〜12文字です。例は `2`、`A1`、`L2`。パネル `P-` にレイアウトの番号は付けません。画面幅をまたぐ同じ領域は同じ ID と番号で照合します。同じ幅の中で領域の ID が重複するとエラーです。要素や操作はファイル内で一度だけ定義し、幅が変わっても同じ定義を使います。

## 節を挿入する順序

必要な行だけを上から使います。数字は並べる順序で、ファイルには書きません。英語の節名は日本語の画面でもそのまま使います。`Layout` の `mobile` と `Slot` の `main` は例です。

| 順 | 書式例 | 用途と詳しい例 |
| --- | --- | --- |
| 1 | `## States` | [初期状態と表示の切り替え](views.md) |
| 2 | `## Layout: mobile` | [幅ごとの配置](layout.md) |
| 2 | `## Slot: main` | [画面から共通枠へ渡す内容](reuse.md) |
| 3 | `## Slots` | [共通枠が受け入れる領域](reuse.md) |
| 4 | `## Elements` | [画面に置く項目](elements.md) |
| 5 | `## Form Groups` | [まとめて扱う入力欄](checks.md) |
| 6 | `## Entry Points` | [画面を開いたときに受け取る値](load.md) |
| 6 | `## Events` | [初回表示など操作のきっかけ](actions.md) |
| 7 | `## Actions` | [処理の手順と結果](actions.md) |
| 8 | `## Screen Data` | [画面内で持ち回る値](handoff.md) |
| 9 | `## View Context` | [表示の条件に使う値](views.md) |
| 10 | `## View Context Samples` | [表示条件の見本](views.md) |
| 11 | `## Preview Scenarios` | [状態、処理結果、サンプルの組み合わせ](views.md) |
| 12 | `## Field Validations` | [一項目の入力検査](checks.md) |
| 13 | `## Cross-field Validations` | [複数項目にまたがる検査](checks.md) |
| 14 | `## Validations` | [URL の受信値を調べる](load.md)、[状態に応じて検査する](checks.md#業務上の判断を表示と検証で共有する) |
| 15 | `## Business Rules` | [業務上の判断と文言](checks.md) |
| 16 | `## Error Codes` | [エラーの識別と伝え方](checks.md) |
| 17 | `## History Fields` | [履歴の列定義](../reference/history.md#history-fields) |
| 18 | `## History` | [版と変更の記録](../reference/history.md#標準の列で記録する) |

<div id="各指定を書ける場所"></div>

## 指定名から書く場所の候補を探す

次は候補を探すための一覧です。「—」の行では、[シナリオのデータ](views.md)や[履歴の列](../reference/history.md#history-fields)など、原文で定義した名前に合わせて指定します。同じ行に並ぶ指定をすべて同じ深さに書けるとは限りません。特に [操作の工程](actions.md)では、要求、応答、ケースの順に親を確認します。例えば `display` の中の `target` は表示先です。検証直下の `target` は検査対象です。

| 場所 | 標準の項目や見出し |
| --- | --- |
| 操作の下の見出し | `#### Data`、`#### From`、`#### Pn: Process`、`#### Otherwise` |
| 工程での処理と分岐 | `request`、[`supersede requests in`](../reference/actions.md#request-supersession)、`receive`、`sync`、`server`、`response`、`validation`、[`validations for field`](../reference/actions.md#field-validation-order)、`when`、`skip when`、[`row from`](../reference/actions.md#row-from)（工程見出しの直下）、`check`、`parallel`、`resolve`、`case`、`includes violation`、`state`、`navigate`、`display`、`update`、`model`、`view`、`stop`、`save`、`restore`、`consume`、`discard`、`send when`、`after initial display`、`continue` |
| 工程内のブロック | `display`、`params`、`receive`、`result`、`update` |
| [`display` の直下](../reference/actions.md#partial-update) | `target`、`element`、`message`、`partial`、[`match by`](../reference/actions.md#match-by) |
| 工程直下または分岐内の判定（check）の説明 | `when`、`passed`、`violation` |
| 工程で指定した入力欄の下 | [`first violation`](../reference/actions.md#field-validation-order) |
| 要素の共通項目 | `marker`、`label`、`label src`、`placeholder src`、`description`、`help`、`help src`、`hint`、`message`、`message src`、`sample`、`source`、`purpose`、`text`、`value`、`src`、`format`、`initial value`、`required`、`readonly`、`optional`、`visible when`、`hidden when`、`disabled when`、`variant`、`tone`、`validation`、`input rule`、`error text`、`action`、`action event` |
| 配置グループ | `active when`、`align`、`columns`、`description`、`disabled when`、`enabled when`、`gap`、`hidden when`、`justify`、`marker`、`overlay`、`partial`、`purpose`、[`repeat`](../reference/layout.md#repeat-layout)、`selected when`、`variant`、`visible when`、[`wrap`](../reference/layout.md#properties) |
| レイアウトの反復元 | `src` |
| 選択方式が行によって変わる要素 | [`multiple when`](../reference/elements.md#choice-group)、`options` |
| ChoiceGroup の候補 | `src`、`label`、`value`、`selected` |
| 差し込み先 | `required`、`default`、`purpose`、`description` |
| フォームグループ | `marker`、`description`、`purpose`、`fields`、`submit` |
| 表示用の値 | `type`、`scope`、`values` |
| 表示用の値の見本 | — |
| シナリオ | `state`、`model`、`view`、`route`、`samples`、`before`、`cases`、`template`、`partials` |
| シナリオの URL | — |
| シナリオで使うサンプル | [`rows`](../reference/sections.md#repeat-scenario-rows)、`row` |
| 入力検証 | `marker`、`description`、`target`、`scope`、`run`、`inputs`、`rules`、`constraints`、`check`、`when`、`message`、`messages`、`error code` |
| 業務ルール | `marker`、`description`、`when`、`effect`、`message`、`messages`、`appliesTo`、`priority`、`first violation` |
| エラーコード | `marker`、`business rule`、`target`、`message`、`display`、`tone`、`description` |
| タブの項目 | `panel`、`action`、`active when` |
| アコーディオンの項目 | `panel`、`action`、`open when` |
| 操作メニューの項目 | `action`、`tone`、`disabled when` |
| 取得元を付けられる値 | `value`、`label`、`placeholder`、`text`、`message`、`hint`、`href`、`src`、`alt` |
| 各表示値の取得元 | `kind`、`source`、`format` |
| 履歴の列 | `label`、`required`、`type` |
| 各版の記録 | — |

工程で `input`、`inputs`、`condition`、`conditions`、`cases`、`Effects` を使って項目をまとめるのは旧記法です。[操作の書き直し方](upgrade.md)を確認してください。複数項目の検証に使う `inputs` やシナリオの `cases` はそのまま使えます。

指定の意味は[要素の共通属性](../reference/elements.md#common-properties)や[業務ルール](../reference/rules.md)で調べます。たとえば `readonly` は入力欄の制約、業務ルールの `appliesTo` は適用先、`priority` は優先度の記録です。`priority: high` と書いても判定順は変わりません。正式な構文は[文法](../reference/grammar.md)で確認できます。

<div id="型別の指定"></div>

## 要素の型ごとに使える追加属性

共通項目に加えて型ごとに認識される属性です。型名から宣言と図へ進めます。[選択肢の並べ方](gallery.md#単一選択複数選択とオンオフ)と[表の列の定義](elements.md#料金表に二行入れる)はそれぞれの例を確認してください。

| 型 | 型別の項目 |
| --- | --- |
| [Accordion](gallery.md#part-accordion) | `open`、`items` |
| [ActionMenu](gallery.md#part-actionmenu) | `open`、`open when`、`placement`、`items` |
| [Badge](gallery.md#part-badge) | — |
| [Banner](gallery.md#part-banner) | — |
| [Button](gallery.md#part-button) | `size` |
| [Checkbox](gallery.md#part-checkbox) | `checked` |
| [CheckboxGroup](gallery.md#part-checkboxgroup) | `name`、`options` |
| [ChoiceGroup](gallery.md#part-choicegroup) | `name`、`multiple when`、`options` |
| [DateInput](gallery.md#part-dateinput) | `min`、`max`、`placeholder`、`width` |
| [DatePicker](gallery.md#part-datepicker) | `min`、`max`、`placeholder`、`width` |
| [Dialog](gallery.md#part-dialog) | `title`、`content`、`actions` |
| [Disclosure](gallery.md#part-disclosure) | `open`、`open when`、`panel` |
| [Divider](gallery.md#part-divider) | — |
| [FileInput](gallery.md#part-fileinput) | `accept`、`multiple`、`width` |
| [FileUpload](gallery.md#part-fileupload) | `accept`、`multiple`、`width` |
| [Heading](gallery.md#part-heading) | `level` |
| [Icon](gallery.md#part-icon) | `name` |
| [Image](gallery.md#part-image) | `src`、`alt` |
| [Input](gallery.md#part-input) | `type`、`placeholder`、`width` |
| [Link](gallery.md#part-link) | `href` |
| [List](gallery.md#part-list) | `items`、`sample rows` |
| [MultiSelect](gallery.md#part-multiselect) | `width`、`options` |
| [NumberInput](gallery.md#part-numberinput) | `min`、`max`、`step`、`placeholder`、`width` |
| [Paragraph](gallery.md#part-paragraph) | — |
| [Popover](gallery.md#part-popover) | `anchor`、`placement` |
| [RadioGroup](gallery.md#part-radiogroup) | `name`、`options` |
| [Select](gallery.md#part-select) | `width`、`options` |
| [Spinner](gallery.md#part-spinner) | — |
| [Switch](gallery.md#part-switch) | `checked` |
| [Table](gallery.md#part-table) | `sample rows` |
| [Tabs](gallery.md#part-tabs) | `active`、`items` |
| [Text](gallery.md#part-text) | — |
| [Textarea](gallery.md#part-textarea) | `placeholder`、`rows`、`width` |
| [TimeInput](gallery.md#part-timeinput) | `min`、`max`、`placeholder`、`width` |
| [Toast](gallery.md#part-toast) | `placement`、`duration` |
| [Tooltip](gallery.md#part-tooltip) | `anchor`、`placement` |

## 診断と出力に残る範囲

- 未知の型を使った場合の警告と、既知の型に独自の項目を付けた場合の情報通知を区別します。独自項目の文字が保持されても、標準の図に効果があるとは限りません。
- Front Matter の未知の項目は単純な値ならメタデータに残り、一覧や入れ子は警告の対象です。必ず出力する説明は本文の段落に書きます。
- 箇条書きが対応する指定として扱われない場合は、元のファイルにだけ残ることがあります。診断の行から直前の見出しに戻り、見出しの深さ、親項目、字下げを照合します。[診断から直す](fix.md)

書く位置に迷ったら、[文書の種類ごとの節の順序と階層](../reference/structure.md)を確認します。個々の属性は[リファレンスの一覧](../reference/index.md)から探せます。
