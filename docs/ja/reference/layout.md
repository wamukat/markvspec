# 配置と条件（Layout）

<!-- markvspec-coverage:reference.page.layout -->

レイアウトは、画面上で要素をどこに、どの順に並べるかを決めます。たとえば、縦に並べたボタンを説明文の上に移すには、[要素](elements.md)の定義を変えずに `Items` で ID の順を入れ替えます。

[ビューポート](#viewport)ごとに[グループ](#groups)を作り、[配置方法](#modes)と[並べる項目](#items)を指定します。並べ替えは[幅ごとに並べ方を変える実習](../manual/layout.md)で試せます。

データ件数に合わせて同じ配置を増やすには、[行ごとの反復](#repeat-layout)を指定します。

配置した要素が見えない場合は、[表示されない原因を調べる手順](#要素が表示されないとき)に進んでください。

<div id="viewport"></div>

## 画面幅の区分（ビューポート）

`## Layout: mobile` の `mobile` は配置を区別する名前です。**名前によって図の幅も変わります。** 迷ったらスマートフォンには `mobile`、タブレットには `tablet`、PC には `desktop` を使います。

`kiosk` のような独自の名前も使えます。[文法の `name`](grammar.md) に従って、半角英数字、`-`、`_` を1文字以上使います。例えば `desktop` を `kiosk` に変えると、同じ配置でも図の幅が 960 px から 760 px になり、折り返す位置が変わることがあります。

図の幅は、名前を小文字にして次の表で上から最初に当てはまる行で決まります。

| 名前が一致する | 名前の一部に含む場合も該当 | 図の幅 |
| --- | --- | --- |
| `mobile`、`phone`、`sm`、`small` | `mobile`、`phone`、`sp` | 390 px |
| `tablet`、`md`、`medium` | `tablet`、`md` | 768 px |
| `desktop`、`lg`、`large`、`wide` | なし | 960 px |
| 上のどれにも当てはまらない | — | 760 px |

例えば `display` は途中に `sp` があるため 390 px です。名前を変えたら、状態ビューで図の幅と項目の折り返しを確認してください。

**どの配置を使うか**は幅の計算とは別に決まります。

- 名前を指定して配置を選ぶときは、その名前に一致する配置を使います。一致しない場合は、ファイルの先頭から見て最初にグループがある区分を使います。たとえば `mobile`、`desktop` の順に定義して `tablet` を指定すると `mobile` が選ばれます。
- `## Layout` とだけ書くと区分がないため、[警告が出て配下のグループが無視されます](#要素が表示されないとき)。

名前は CSS のブレークポイントを設定しません。VS Code の状態別ビューには区分ごとの配置が並びます。

同じ要素を縦と横に並べるには、[蔵書検索の原文](../../../docs-site/public/manual-files/library/12/search.vspec.md)を `search.vspec.md` として保存し、[広い画面だけ検索ボタンを横に並べる](../manual/library-deliver.md#広い画面だけ検索ボタンを横に並べる)を試してください。検索欄とボタンの配置だけを比べる場合は、予約画面のファイルは使いません。

<div id="groups"></div>

## グループとパネル

`### L1:L-LoginForm Login form` の `L1` は省略できるプレビュー用マーカーです。`Items` からは `L-LoginForm` で参照します。[ID とマーカー](ids.md#マーカー付き見出し)も参照してください。

- `### L-Form` は意味のある領域です。表示・無効化の条件、操作の対象、[部分画面の配置先](../manual/response.md#画面の一部を更新する)には `L-*` を使います。
- `### P-NameFields` は配置専用です。枠やマーカーは表示されず、マーカーを指定すると警告が出ます。部分画面の配置先や操作の対象にすること、`visible when`、`hidden when`、`disabled when`、`enabled when` を付けることはエラーです。[2項目を横に並べる例](../manual/layout.md)を参照してください。

[Login のメッセージ領域](ids.md#画面幅をまたぐ-id-の共有)のように、`mobile` と `desktop` で同じ領域を定義する場合は ID とマーカーをそろえます。同一区分に同じ ID を二度定義するとエラーです。

<div id="items"></div>

## 子要素の並び順（Items）

配置モードと属性は `#### Items` の前に書き、その下に子の ID を表示順に字下げせず並べます。入れ子にするには同じビューポートの下位グループを参照します。

```markdown markvspec-skip reason=requires-element-definitions
## Layout: mobile

### L-Form

- stack
- gap: sm

#### Items

- "Email": E-Email
- L-Actions

### L-Actions

- row
- align: center
- justify: end

#### Items

- E-Save
```

| 項目 | 意味 |
| --- | --- |
| `- E-Save` | 要素を ID で配置します。 |
| `- "Email": E-Email` | この配置にラベルを添えます。対象は `E-*` のみです。 |
| `- L-Actions`、`- P-NameFields` | グループやパネルは ID だけで配置します。`- "Actions": L-Actions` で警告が出たら `- L-Actions` に直します。 |
| `- slot: content` | テンプレートに画面の内容を入れるスロットを名前で指定します。 |

同じ要素の配置は1か所を推奨します。複数の配置が表示される場合、状態別ビューは親の表示条件の組み合わせごとに行を分けます。[配置による表示条件の読み方](../manual/layout.md)を参照してください。

<div id="modes"></div>

## 配置モード

配置モードは単独の箇条書きで1つ指定します。省略時は `stack` です。`- carousel` など未知のモードでは `Unknown layout kind` の警告が出ます。次のいずれかに直します。

| 指定 | 標準プレビューの並び |
| --- | --- |
| `- stack` | 上から下へ縦並び |
| `- row` | 必要に応じて折り返す横並び |
| `- grid` | ラベルと入力欄などを並べる2列 |
| `- inline` | 行内に収まるコンパクトな横並び |

<div id="properties"></div>

## 余白と整列の属性

`gap` や `align` は、[配置例](#items)のように配置モードの下、`#### Items` の前に書きます。

次の値は標準プレビューが表示に反映するものです。たとえば `gap: huge` は検証を通り、プレビューでは対応する間隔がありません。

| 属性 | 値と効果 |
| --- | --- |
| `gap` | `xs`、`sm`、`md`、`lg`、`xl` の順に子の間隔が広がります。 |
| `align` | `start`、`center`、`end`、`stretch` で並びに直交する方向を揃えます。`row` の `align: center` は上下中央です。 |
| `justify` | `center`、`end`、`between`、`around` で並びに沿って余白を配分します。`row` の `justify: end` は行末寄せです。 |
| `wrap` | `row` 専用です。`true`（既定値）は項目の折り返しを許可し、`false` は直下の子を1行に並べます。 |
| `overlay` | `area` は配置の基準となる親領域、`screen` はビューポートに重ねます。 |
| `variant` | `navigation` を `stack` に指定すると、対応する `gap` の指定がない場合に `sm` の間隔になります。 |
| `columns` | 属性として認識しますが、`columns: 3` と書いても標準の `grid` は2列です。 |
| `purpose`、`description` | 意図を説明します。配置は変わりません。 |

`- wrap: false` は `- row` の下、`#### Items` の前に書きます。子の中の文章や内側の `row` は引き続き折り返せます。プレビューの表示幅が狭いと、内容が収まりきらない場合があります。`row` 以外のモードで `wrap` を使った場合や、`true` と `false` 以外の値を指定した場合は診断が出ます。

[属性の一覧](grammar.md#layout-metadata-properties)にないキーは情報レベルの診断が出て、値は保持されます。

<div id="repeat-layout"></div>

## データの行ごとに配置を繰り返す

質問や興味項目の件数が変わる画面では、1件分のレイアウトに `repeat:` を指定します。`src` には行の一覧を参照する式を、`description` には取得元や前処理を記します。

```markdown markvspec-skip reason=requires-cross-section-context
### L-Question 質問1件

- stack
- repeat:
  - src: ${data.questions}
- description: 取得・整形済みの質問一覧。

#### Items

- E-QuestionText
- E-Answer
```

配下の要素の `text`、`label`、`checked` や `visible when` は、その表示箇所の `${row.項目名}` で1件分の値を参照します。例えば `text: ${row.questionContent}` は表示中の質問文、`visible when: ${row.requiredCode} = "1"` は文字列 `"1"` の質問だけに必須印を表示する条件です。数値や真偽値とは区別します。別の反復には別の行を使います。同じ原稿の要素 ID とレイアウト ID を各行で使い、原稿に新しい ID は生じません。

レイアウトの反復は1段までです。反復元の省略や多段のレイアウト反復は診断されます。[ChoiceGroup の動的な候補](elements.md#choice-group)は同じ質問の候補として扱い、レイアウトを重ねて反復する必要はありません。プレビュー用の値は [表示例の反復行](sections.md#repeat-scenario-rows)で指定します。表示件数でボタンの有効状態を変えるには、状態と表示条件も原稿に書きます。

<div id="row-placement"></div>

### 要素が所属する反復 Layout をたどる

画面と共通枠を合成した後の `Items` を、子のレイアウトも含めてたどります。`Elements` に定義しただけの要素や、Table のセルに書いた文字には配置がありません。表示幅ごとに確かめます。[メッセージ一覧](../../../examples/showcase/message-row-navigation-ja.html)では、モバイルの反復 Layout にリンクを置いています。デスクトップの Table では列の内容を文章で示しています。

[`row from`](actions.md#row-from) で指定した要素の配置が、同じ幅の別々の反復にあると起点を特定できません。その幅に要素がなければ、操作詳細で起点の配置が未照合と表示されます。[欄のエラーを反復行に照合する](actions.md#match-by)には、幅ごとに入力欄が反復 Layout 内に1箇所必要です。複数の配置、配置なし、反復外の配置は、その幅の診断で確認できます。

<div id="conditions"></div>

## 親から引き継ぐ表示・操作条件

通常のワイヤーフレームでは、要素に至るまでの各グループの条件を確認します。例では画面に `editing`、`saving`、`closed` の3状態を宣言しています。

```markdown markvspec-skip reason=requires-layout-context
### L-Form

- visible when: editing
- visible when: saving
- hidden when: closed
- disabled when: saving

#### Items

- L-Actions

### L-Actions

- enabled when: editing
- enabled when: saving

#### Items

- E-Save
```

- **表示**　同じグループの `visible when` はどれか1つが成立すれば表示対象です。`hidden when` が1つでも成立すると非表示が優先されます。親が隠れると子自身が表示条件を満たしても描画されません。`closed` ではボタンも消えます。
- **有効・無効**　評価できる `enabled when` があれば、そのどれか1つの成立が必要です。`disabled when` の成立が優先されます。`editing` では要素側が許せばボタンは有効です。`saving` では `L-Actions` の有効条件が成立しても親の無効化を解除できません。
- **強調**　`selected when` の成立で枠の色が変わり、`active when` の成立で内側に線が付きます。表示・有効化の判定は変わりません。

宣言した状態名を `visible when: idle, submitting` のように並べると、ひとつの条件として扱われ、評価できません。`condition.commaSeparatedStates` が出たら、`- visible when: idle` と `- visible when: submitting` の2行に分けます。

`visible when: user has permission` のように評価できない自由文は、他の制約がなければ表示したままです。同じ自由文では `hidden when` や `disabled when` は成立せず、`enabled when` の判定からも除外されます。確実に試すには `saving` など宣言した[状態](../manual/views.md)の名前を使います。

この例の英語の HTML 出力では、**Layouts** の `Setting/Items` 列で `E-Save` から `L-Actions`、`L-Form` へと親をたどります。右の `Condition` 列で、親の `hidden: closed` を確認できます。

![L-Form は closed で非表示。子の L-Actions に E-Save がある](../../assets/walkthrough/ref-conditions.png)

**State Views** で同じビューポートの図を順に開き、上の表の条件と見比べます。

- `editing` では保存ボタンが表示され、ボタン自身に制限がなければ操作できます。
- `saving` では子の `L-Actions` にある `enabled` は子自身の判定です。親の `L-Form` が `disabled` なので、**保存ボタン（`E-Save`）は見えても押せません**。
- `closed` では親の `L-Form` ごと隠れるため、保存ボタンも表示されません。

## 要素が表示されないとき

要素が見当たらないときは、[ビューポート](#viewport)、[配置先](#items)、[親の条件](#conditions)を順に確認します。要素から親を一つずつたどり、それぞれの `visible when` と `hidden when` を選択中の状態と照らし合わせます。上の例では `closed` を選ぶと `L-Form` が非表示になり、その中の `E-Save` も見えなくなります。

`## Layout` だけでも節として認識されますが、`layout.missingViewport` の警告が出ます。配下の正しい形式のグループ見出しごとに `layout.groupIgnoredWithoutViewport` が出て、次の節までのグループとその項目はすべて無視されます。節見出しにビューポートを補ってください。

`- Save` だけでは `layout.unsupportedItemsEntry` の警告が出ます。`#### Items` の下に `- E-Save` と書き、要素を定義してください。参照先の欠落はエラーです。描画時に `L-A → L-B → L-A` と循環すると、再訪した箇所に `Layout cycle skipped: L-A` と表示されます。親に戻る参照を外してください。

<div id="composition"></div>

## 共通枠と画面の合成

VS Code と HTML・PDF 出力では、選択した状態とビューポートに合わせて、Template の共通枠と画面の Slot の内容を合成します。
状態別ビューの「レイアウト」表には、Slot 内のグループに加え、表示される共通枠のグループも載ります。
Slot をまたぐ親の表示条件も、この表で ID を手がかりに確認できます。

「入力フォーム仕様」には、共通枠と画面の両方から表示対象の入力欄を載せます。
「表示内容仕様」には表示値やラベルを載せるため、ラベルのある入力欄は両方の表に現れます。
特定の状態だけで表示されるテキストは、その状態の表で確認できます。
VS Code で後続の状態に同じ行が見当たらないときは、既出項目を表示してください。

合成した画面の[基本情報と履歴の読み方](output.md#composition)も確認できます。

[Slot の選択順](sections.md#slots)と[共通枠を使う実習](../manual/reuse.md)を参照してください。

<div id="partial-host"></div>

## 部分画面の配置と状態の対応

[Profile Home](../../../examples/showcase/profile-page-with-template.html) の `L-ProfileSummaryHost` は [Front Matter](file-format.md#template) で参照した部分画面を配置します。

```markdown markvspec-skip reason=requires-cross-section-context
### L2:L-ProfileSummaryHost Profile summary host

- stack
- partial:
  - id: PRT-PROFILE-SUMMARY
  - states:
    - idle: loaded
    - fetching: fetching
    - fetch-error: fetch-error
```

左が親、右が子の状態です。親が `idle` なら子は `loaded` です。同名でも明示します。子を `typo` と書くと対応行に警告が出ます。

1. 配置先の `partial.states` から、現在の親の状態に対応する有効な子の状態を探します。
2. 対応がなければ、子のファイルの `default-state`、初期印 `*`、先頭の状態の順に選びます。配置先に既定値を書く項目はありません。
3. 選んだ子の状態と同名の基準シナリオがあれば、そのサンプルも反映します。

[部分更新の実習](../manual/response.md#画面の一部を更新する)で応答の更新先と比べてください。

<div id="部分画面の入れ子"></div>

### 部分画面を入れ子にするときの相対ファイルパスと制限

参照先のファイルは、その参照を書いたファイルがあるフォルダーから探します。例えば `children/list.vspec.md` の中で `./nested.vspec.md` を参照すると、読み込み先は `children/nested.vspec.md` です。

| 診断 | 確認すること |
| --- | --- |
| `Circular partial reference detected` | 部分画面の参照をたどると同じ ID に戻ります。表示された ID の列で自己参照や相互参照を探します。配置グループの親子関係とは別の検査です。 |
| `Partial nesting exceeds maximum depth 10` | 部分画面の入れ子が上限の10段を超えています。中間の部分画面を統合して段数を減らします。 |
