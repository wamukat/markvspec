# 節の順序と書き方

<!-- markvspec-coverage:reference.page.sections -->

`##` で始まる節の名前によって、その下の見出しと箇条書きの意味が決まります。例えば `## Elements` にボタンを定義し、`## Layout: mobile` の `Items` にその ID を書くと、モバイル用の配置にボタンが入ります。

- **配置と表示**　[状態](#states)で画面の違いを表し、[スロット](#slots)に共通の枠に入れる内容を指定します。[シナリオ](#preview-scenarios)は確認用の表示例です。
- **表示例**　[View Context](#view-context) で表示用の値を宣言し、[サンプル](#view-context-samples)に名前を付けます。
- **入力と操作**　[フォーム](#form-groups)で対象をまとめ、[検証](#field-and-cross-field-validations)で条件を指定します。初回表示などのきっかけは[イベント](#events)に書きます。
- **値の参照**　[定義元と使用範囲](#参照式の定義元と使用範囲)で、処理中だけ使える値と後から参照できる値を区別します。

[レイアウトの配置規則](./layout.md)も参照してください。次の抜粋の下に、節の推奨順を示します。文書の種類と節の対応は[文書構造の全体図](structure.md)で確認できます。必要な節だけを使ってください。
節の順序や必須項目でつまずいたら、[ファイル形式の診断](./file-format.md#diagnostics)を確認します。

<div id="書ける構文"></div>

## 節名と推奨順、状態と配置の記述例

```markdown markvspec-skip reason=requires-cross-section-context
## States

- idle*
- loading
- error

## Layout: mobile

### L-Page Page layout

- stack
- gap: md

#### Items

- E-Title
- E-Submit
```

この抜粋の続きに `## Elements` を置き、`E-Title` と `E-Submit` を定義します。[白紙からの作成例](../manual/screen.md)では見出しとボタンを配置しています。

次の表は、MarkVSpec が認識するレベル2の見出しです。`## Layout` だけでは[警告が出て配下のグループが無視されます](layout.md#要素が表示されないとき)。配置を有効にするには `## Layout: mobile` のように区分名を付けます。

<!-- markvspec-generated:reference-sections:start -->
<!-- Generated from packages/core/src/grammar-definition.ts. Edit the definition and run npm run docs:reference. -->

| 節 | 見出しの書き方 | 順序 |
| --- | --- | --- |
| `## States` | `"States"` | 1 |
| `## Layout` | `"Layout" \| "Layout:" viewport` | 2 |
| `## Slot` | `"Slot:" slot_name [":" viewport]` | 2 |
| `## Slots` | `"Slots"` | 3 |
| `## Elements` | `"Elements"` | 4 |
| `## Form Groups` | `"Form Groups"` | 5 |
| `## Entry Points` | `"Entry Points"` | 6 |
| `## Events` | `"Events"` | 6 |
| `## Actions` | `"Actions"` | 7 |
| `## Screen Data` | `"Screen Data"` | 8 |
| `## View Context` | `"View Context"` | 9 |
| `## View Context Samples` | `"View Context Samples"` | 10 |
| `## Preview Scenarios` | `"Preview Scenarios"` | 11 |
| `## Field Validations` | `"Field Validations"` | 12 |
| `## Cross-field Validations` | `"Cross-field Validations"` | 13 |
| `## Validations` | `"Validations"` | 14 |
| `## Business Rules` | `"Business Rules"` | 15 |
| `## Error Codes` | `"Error Codes"` | 16 |
| `## History Fields` | `"History Fields"` | 17 |
| `## History` | `"History"` | 18 |

節の推奨順 `States, Layout:<viewport>/Slot:<name>, Slots, Elements, Form Groups, Entry Points, Events, Actions, Screen Data, View Context, View Context Samples, Preview Scenarios, Field Validations, Cross-field Validations, Validations, Business Rules, Error Codes, History Fields, History`

`## Notes` と `## Open Questions` は自由記述の節です。画面の図には反映されませんが、HTML 設計書の補足に掲載されます。
<!-- markvspec-generated:reference-sections:end -->

## States

`## States` の箇条書きで、状態名の末尾に印を付けます。操作の `case:`、[表示条件](./layout.md#conditions)、プレビューからは印を外した名前で参照します。

```markdown markvspec-fragment section=screen
## States

- before-load+
- loading*
- idle
- error
```

- **初期状態**　初めに表示する状態1つに `*` を付けます。状態を宣言して印がないと警告が出て、初期表示前を除く先頭の状態を使います。複数の状態に付けても警告が出ます。
- **初期表示前**　[イベント](#events)に `page.load` がある場合は、表示前の起点1つに `+` を付けます。省略すると警告が出ます。`page.load` がなければ省略できます。複数の `+` は警告になり、起点の検査には最初の1つだけを使います。

通常の仕様書の状態図は初期状態から始まります。残りは `+` を除いて宣言順です。例えば `initializing*`、`loading`、`loaded` と書き、先頭のメタデータに `default-state: loaded` を指定しても、最初の図は `initializing` です。`default-state` は[部分画面で表示する状態](layout.md#partial-host)を選ぶときに使われます。

上の `before-load+` と `loading*` の例では、`page.load` が呼ぶ操作の `From` に `before-load` を含め、そこから `loading` へ遷移させます。どちらが欠けても警告が出ます。[状態を分ける判断](../manual/views.md)も参照してください。

## Form Groups

複数の入力をまとめて検証・送信する場合は `## Form Groups` を使います。

```markdown markvspec-skip reason=requires-cross-section-context
## Form Groups

### F-LoginForm Login form

- fields:
  - E-EmailInput
  - E-PasswordInput
- submit: A-SubmitLogin
```

[Login Basic](../../../examples/showcase/login-basic.html) の `F-LoginForm` には、上の2項目に加えて `E-RememberMe` も入ります。[Form Submit Flow](../../../examples/showcase/form-submit-flow.html) の `F-SubmitRequest` は `fields` にメール欄とプラン選択欄を並べ、`submit: A-SubmitRequest` で送信処理を指定します。この処理を呼び出すボタンは、`E-SubmitButton` の `action` で確認できます。

`fields` に入力欄以外を含めると警告が出ます。未定義の要素や `submit` の未定義の操作はエラーです。指定した全項目が存在しても、子孫を含めて全項目をまとめるレイアウトが見つからない場合は警告が出ます。プレビューではグループを詳細にだけ表示します。[複合検証の対象](validations.md#targets)も確認してください。

[出力の表でグループと入力欄を照合する](output.md#inputs)

## Entry Points

[一覧画面](../../../examples/showcase/listing.html)では、Form Groups の後、Events の前にあたる位置に `## Entry Points` を置きます。宣言で送信は発生しません。受信項目がない画面は省略できます。

- **入口の見出し**には GET と POST だけを使えます。`### GET route` には Front Matter の `route` が必須です。パスを直接書く場合は `### GET /listing` や `### POST /search` とします。
- **重複**はメソッドと具体的なパスの組で判定します。`route: /listing` なら `### GET route` と `### GET /listing` の併記は `entry.invalid` エラーです。同じ入口内でのキーや格納先の重複もエラーです。

`params:` の各キーに次のどちらか一方を指定します。型は `string`、`integer`、`boolean` です。

- `target: ${model.検索条件.ページ番号}` は [Screen Data](#screen-data) の宣言から型を決め、受信後も参照する値を格納します。
- `type: boolean` は入口専用の値を宣言します。`${entry.restoreInput}` は初期処理で読み取れます。[初回応答の確定](actions.md#初回応答の境界)で失効します。書き込みや入口を特定できない参照は禁止です。

## Events

初回表示などをきっかけに呼び出す操作を `## Events` に書きます。操作の内容は `## Actions` に定義します。

```markdown markvspec-skip reason=requires-cross-section-context
## Events

- page.load: A-LoadPreferences
```

対応する名前は次の2つです。呼び出し先は同じ文書の [Actions](./actions.md#blocks) に定義します。

- **画面の初回表示**　[Catalog](../../../examples/showcase/catalog.html) の `page.load: A-Prepare` は、表示前の `before-load+` から P1 でアクセス権を確認します。`+` 付きの[状態](#states)、呼び出し先の `From` にその状態があること、初期状態への遷移を確認してください。欠落は警告の対象です。[初回応答の境界](./actions.md#初回応答の境界)を使う場合は境界自体のエラーにも注意してください。
- **部分画面の描画**　[Profile Home](../../../examples/showcase/profile-page-with-template.html) の更新要求に対し、[部分画面の仕様書](../../../examples/showcase/profile-summary.partial.html) の `Events` に `- partial.render: A-BuildProfileSummary` と書きます。子は `fetching` から P1 のサービスを呼びます。親の初回処理は繰り返しません。

未定義の操作、非対応の `page.blur`、ユーザー操作の `E-Save.click` はエラーです。`blur` のようにドットのない非対応名は警告です。クリックは要素の `action` に移します。複数の処理を始める例は [Parallel Initial Load](../../../examples/showcase/parallel-initial-load.html) を参照してください。

## Actions

ボタンやイベントから呼ぶ操作を [Actions](actions.md#action-heading) に宣言します。結果に応じて遷移先や表示内容を変えるときは、[工程の分岐（`case`）](actions.md#case-and-otherwise)に書きます。

表示後の追加応答は親画面の `receive` と `display`、同じ要求内の部分画面の処理は `partial.render` と `server` が担当します。部分更新で初期化はやり直しません。再読み込みすると新たに初期化します。

## Screen Data

複数の操作で使う値を [Screen Data](actions.md#screen-data) に、特定の操作に関わる値を [操作内の Data](actions.md#action-data) に宣言します。どちらも `${model.登録入力.mailAddressPc}` のように参照します。[定義元と使用範囲の一覧](#参照式の定義元と使用範囲)でほかの値との違いを確認できます。

## View Context

`## View Context` に `### 名前` で表示用の値を宣言し、条件から `${view.名前}` で参照します。操作で使う値との区別は[画面データ](../manual/load.md)を参照してください。

- `type:` と、候補を1つ以上並べた `values:` が必須です。欠けるとエラーになります。
- `type: boolean` は `true` と `false` だけを許します。タブ名などは `type: enum` にします。候補が `true` と `false` の2種類だけの `enum` は警告になります。
- 候補の末尾に `*` を付けると既定値になります。省略すると先頭を使います。同じ宣言で複数に付けるとエラーです。

## View Context Samples

`### サンプル名` の下に `- ${view.名前}: 値` を書き、追加シナリオの `view:` にサンプル名を指定します。未宣言の名前、候補にない値、存在しないサンプルへの参照はいずれもエラーです。

次の画面の **State Views** では、`idle` と `idle-help` は同じ状態です。`idle-help` だけが `help-open` を選ぶため、手順が表示されます。

```markdown markvspec
---
id: SCR-HELP
type: screen
title: Help
---

# SCR-HELP Help

## States

- idle*

## Layout: desktop

### L-Page Page

- stack

#### Items

- E-Title
- E-Help

## Elements

### E-Title Text

- value: Sign in

### E-Help Text

- value: Enter your email.
- visible when: ${view.open}

## View Context

### open

- type: boolean
- values:
  - false*
  - true

## View Context Samples

### help-open

- ${view.open}: true

## Preview Scenarios

### idle-help

- state: idle
- view: help-open
```

`view:` を省略した場合、プレビューは `default` という名前のサンプルがあれば使います。選んだサンプルにない値は宣言の既定値を使います。

## Preview Scenarios

[同じ状態の表示を比べる](../manual/views.md)ときは、`###` の名前で基準と追加を区別します。シナリオは操作を実行しません。

- **基準データ**　状態と同名の見出し（例 `### idle`）で `state:` を省略します。`samples:` と `route:` だけを指定でき、表示は増えません。同名の `state: idle` を繰り返すと警告、別の状態を指定するとエラーです。
- **追加の表示**　状態と異なる名前（例 `### idle-help`）にし、`state:` に既存の状態を書きます。省略や未定義の状態はエラーです。基準の値を引き継ぎ、指定したサンプルやルートの値を上書きできます。

追加の表示には次の指定も使えます。

- 順番を指定しない追加シナリオは、通常は同じ状態の最後の図の後に並びます。
- `before:` は指定した状態またはシナリオの前に表示します。自分自身や未定義の名前はエラーです。
- `cases:` には `操作ID.処理マーカー.case名` を並べます。参照先がなければエラーです。分岐が同じ画面内の状態へ遷移するとき、その遷移先と `state:` が違うと警告が出ます。
- `view:` は [View Context Samples](#view-context-samples) の名前です。

基準と追加のどちらでも、`samples:` に存在しない要素 ID を書くとエラーです。`Table` と `List` には `rows:`、それ以外には単一の値を使います。逆にすると警告が出ます。

次の例では基準のメールアドレスを追加の表示で上書きし、エラーの分岐を選びます。`route:` の例は画面のルートに `:token` がある場合です。

プレビューや出力に使う表示用のデータをまとめて「プレビューデータ」と呼びます。
要素に指定した単一の表示値や `sample rows:`、シナリオに指定した
`samples:` や `route:`、`## View Context Samples` が含まれます。

```markdown markvspec-skip reason=requires-cross-section-context
## Preview Scenarios

### idle

- samples:
  - E-EmailInput: alex@example.com

### idle-validation-error

- state: idle
- cases:
  - A-SubmitLogin.P1.invalid
- samples:
  - E-EmailInput: invalid@example
- route:
  - token: expired
```

エラーやデータが空の状態、ダイアログや一時通知が出た状態、リンクから直接開いた状態を再現できます。
`samples:` には要素ごとの表示例を指定します。`route:` には
ルートパラメーターや URL の `#` 以降の部分に使う値を指定します。

<div id="リンクから開いたときの値を試す"></div>

### パス引数とハッシュを試す

シナリオの `- route:` の下に、次の表の例を一段下げて書きます。画面のパスはファイル冒頭の `route` に書きます。URL のクエリ文字列を試す場合は、[入口で受け取る値を定義](../manual/load.md#開いた-url-から何を受け取るか)し、[`evaluate` の入力 JSON](cli.md#画面の条件と表示する値の評価)に `query` を指定します。

各作例を開き、`Dynamic Preview` の `State Views` で対象の状態を探します。

| 画面のパス | シナリオの値 | 状態別ビューで確認する場所 |
| --- | --- | --- |
| `route: /settings/tabs` | `- hash: billing` | [Tabs Settings](../../../examples/showcase/tabs-settings.html) の `billing-tab / billing-direct-link` にある `Route Parameters`（ルートパラメータ）表で `hash` の値 `billing` を確認します。タブの `active when` が `${route.hash}` を参照します。 |
| `route: /members/:memberId/source-kind` | `- memberId: M-200` | [Source Kind Metadata](../../../examples/showcase/source-kind-metadata.html) の `loaded` にある同じ表で `memberId` の値 `M-200` を確認します。表示内容仕様で `E-MemberId` の値 `M-200` と取得元 `${route.memberId}` を照合します。 |

`hash` に `:hash` は不要です。ただし画面のパス自体を省くと、`hash` だけでも `screen route is not defined` の警告が出ます。2行目のパスから `:memberId` を外すと、サンプルと参照式の両方に警告が出ます。いずれも `validate --fail-on-warnings` は失敗します。

[Scenario Preview Data](../../../examples/showcase/scenario-samples.html) と
[Display Effects](../../../examples/showcase/display-effects.html) を参照してください。

## Field And Cross-Field Validations

1つの入力の制約は `## Field Validations`、複数の入力やフォームグループにまたがる検証は `## Cross-field Validations` に書きます。

```markdown markvspec-skip reason=requires-cross-section-context
## Field Validations

### V-EmailRules Email rules

- target: E-EmailInput
- constraints:
  - required:
    - message: Email is required.

## Cross-field Validations

### V-LoginForm Required login fields

- target: F-LoginForm
- inputs:
  - E-EmailInput
  - E-PasswordInput
- check: email and password are both present
```

[Single Field Validation](../../../examples/showcase/single-field-validation.html) と
[Login Basic](../../../examples/showcase/login-basic.html) を参照してください。

[検証対象と診断](validations.md#targets)で、グループを参照する場合と入口の値を検証する場合を比較できます。

## Slots

テンプレートでスロットを宣言する場合は `## Slots`、画面や部分画面からスロットの内容を
渡す場合は `## Slot: name` を使います。

```markdown markvspec-skip reason=requires-cross-section-context
## Slots

### content Main content

- required
- default: E-EmptySlotMessage
```

テンプレート側の各 `## Layout: mobile` などで、挿入先の `#### Items` に `- slot: content` を置きます。次に、[共通枠を参照する画面](file-format.md#template)側で中身を指定します。

```markdown markvspec-skip reason=requires-cross-section-context
## Slot: content

### L-AccountContent Account content

#### Items

- E-Title
```

ビューポートごとに内容を変える場合は `## Slot: name: viewport` と書きます。
[Profile Page With Template](../../../examples/showcase/profile-page-with-template.html) と
[Responsive Slot Page](../../../examples/showcase/responsive-slot-page.html) を参照してください。

同じ名前では、表示中のビューポートに一致する指定、ビューポートなしの指定の順に選びます。同名・同じビューポートの重複は警告です。Responsive Slot Page の `desktop` では「Desktop overview」、`mobile` では指定なしの「Mobile overview」が出ます。どちらもなければ、[Default Slot Page](../../../examples/showcase/default-slot-page.html) のように共通枠の `default` が参照する要素を表示します。[合成後の表](layout.md#composition)で配置を確認できます。

画面の `Slot` や共通枠の `Items` で指定した名前が共通枠の `Slots` にない場合はエラーです。共通枠にある `Layout` のどの区分とも画面の指定が一致しない場合もエラーです。必須の差し込み口には、該当する画面の内容か有効な `default` が必要です。[共通枠と画面を組み合わせる実習](../manual/reuse.md)で指定箇所を確認できます。

## Error Codes

同じエラーに共通のコード、表示先、表示形式を指定するには `## Error Codes` を使います。

```markdown markvspec-skip reason=requires-cross-section-context
## Error Codes

### ER1:ERR-EMAIL-ALREADY-REGISTERED Email already registered

- business rule: R-EmailMustBeUnique
- target: E-SubmitError
- message: Email is already registered.
- display: banner
```

ここでは `E-SubmitError` にバナーを出す方針を記録します。実際の表示先と内容は操作の `case:` の下で `display:` に指定します。[Form Submit Flow](../../../examples/showcase/form-submit-flow.html) では同じコードに `target: E-EmailInput.error` と `display: inline` を指定し、メール欄に文言を出します。

[Error Codes の必須属性と表示方法](rules.md#error-codes)で、操作側に別途書く内容を確認してください。

## History

標準の列を使うときは `## History` から書き始めます。版ごとに日付と作成者を記録し、その下に変更内容を書きます。

```markdown markvspec-fragment section=history
## History

### 0.1

- date: 2026-05-10
- author: Docs Team
- reason: Initial version.

ログイン画面の初版を作成。
```

列を追加・変更する場合は [History Fields](history.md#history-fields) を履歴の前に置きます。日付列の見出しを変えるときも `type: date` と `required: true` を併記して検査を保ちます。
[History And Errors](../../../examples/showcase/history-and-errors.html) を参照してください。

<div id="080-の参照範囲"></div>

## 参照式の定義元と使用範囲

外枠と画面で同じ名前の画面データを宣言しても値は共有されません。例えば画面の `登録入力.consent` に `true` を与えても、外枠の条件からはその値を読めません。条件を書いた文書の宣言と、その文書に与えた値を調べます。値が不明なため表示されない場合と、明示した `false` によって表示されない場合は図だけでは区別できません。

`${名前空間.項目名}` の先頭で定義を探す節が決まります。例えば `${entry.restoreInput}` は受信した値、`${view.selectedTab}` は画面の表示用に選んだ値です。

| 参照例 | 定義元 | 使用範囲 |
| --- | --- | --- |
| `${entry.restoreInput}` | [Entry Points](#entry-points) の params | 受信と初回処理。初回応答後に必要なら `target` を使う |
| `${model.profile.name}` | [Screen Data](#screen-data) または [Actions の Data](actions.md#action-data) | 同じ文書内。別の操作からも参照できる。`scope` は利用範囲の説明、`source` は取得元 |
| `${view.selectedTab}` | View Context | 表示用の選択状態 |
| `${input.hasErrors}` | [Business Rules の Inputs](rules.md#rule-inputs) | 同じルールの Results 内 |
| `${rule.field}` | [Business Rules の Results](rules.md#名前付き判定結果) | 文書内で一意の名前。合成時も重複を確認 |

`src` 内の外部テンプレート式と区別します。[実例](../../../examples/showcase/decisions.html)・[判定の評価範囲](./rules.md)

<div id="小さな例"></div>

## 要素と未決事項の記述例

```markdown markvspec-skip reason=requires-cross-section-context
## Elements

### E-Message Paragraph

- text: Check your inbox.
- tone: info

## Open Questions

- Should the resend action be visible before 30 seconds?
```

**出力で配置を探す。** [Hello Screen](../../../examples/showcase/hello-screen.html) の `## Layout: mobile` は、英語の **State Views** にある **Layouts** 表で確認できます。節の順序に頼らず、`L1` の `Items` にある3つの ID を Markdown と見比べます。

![L1 の Items は E-Title、E-Lead、E-ContinueButton の順](../../assets/walkthrough/ref-placement.png)

<div id="注意点"></div>

## 節名と説明文を書くときの注意

- 節の見出しには英語の固定名を使います。日本語文書でも `## Elements` のように書きます。
- Markdown の見出しは要素や操作などの宣言に使います。装飾のためだけに使わないでください。
- 要素は ID と型（`### E-Email Input`）、操作は ID と名前（`### A-Save 保存`）で宣言します。マーカーを付ける場合は `### 1:E-Email Input` や `### A1:A-Save 保存` のように ID の前に置きます。
- `#### Items` などの小見出しは、直前に宣言した対象に属します。
- 節名を誤ると、その節の定義が補足の文章として扱われることがあります。配布しないメモには[独立したコメント](file-format.md#authoring-comments)を使います。

## 関連ページ

- [File Format](file-format.md)
- [Elements](elements.md)
- [Actions](actions.md)
- [Business Rules](rules.md)
- [Hello Screen](../../../examples/showcase/hello-screen.html)
