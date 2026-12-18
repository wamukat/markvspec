# Sections

<!-- markvspec-coverage:reference.page.sections -->

`##` で始まる節の名前によって、その下の見出しと箇条書きの意味が決まります。例えば `## Elements` にボタンを定義し、`## Layout: mobile` の `Items` にその ID を書くと、モバイル用の配置にボタンが入ります。

- **配置と表示**　[状態](#states)で画面の違いを表し、[スロット](#slots)に共通の枠に入れる内容を指定します。[シナリオ](#preview-scenarios)は確認用の表示例です。
- **表示例**　[View Context](#view-context) で表示用の値を宣言し、[サンプル](#view-context-samples)に名前を付けます。
- **入力と操作**　[フォーム](#form-groups)で対象をまとめ、[検証](#field-and-cross-field-validations)で条件を指定します。初回表示などのきっかけは[イベント](#events)に書きます。
- **値の参照**　[定義元と使用範囲](#参照式の定義元と使用範囲)で、処理中だけ使える値と後から参照できる値を区別します。

[Layout の配置規則](./layout.md)も参照してください。次の抜粋の下に、節の推奨順を掲載しています。必要な節だけを使ってください。
節の順序や必須項目でつまずいたら、[ファイル形式の診断](./file-format.md#diagnostics)を確認します。

## 書ける構文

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

認識される top-level section は次の通りです。

<!-- markvspec-generated:reference-sections:start -->
<!-- Generated from packages/core/src/grammar-definition.ts. Edit the definition and run npm run docs:reference. -->

| Section | Heading pattern | Order |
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

推奨 section order: `States, Layout:<viewport>/Slot:<name>, Slots, Elements, Form Groups, Entry Points, Events, Actions, Screen Data, View Context, View Context Samples, Preview Scenarios, Field Validations, Cross-field Validations, Validations, Business Rules, Error Codes, History Fields, History`

`## Notes` と `## Open Questions` は structured render model に入る recognized section ではなく、手書き prose として扱います。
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

この例では `page.load` が呼ぶ操作の `From` に `before-load` を含め、そこから `loading` へ遷移させます。どちらが欠けても警告が出ます。[状態を分ける判断](../guide/states.md)も参照してください。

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

ログイン、検索、プロフィール、設定などのフォームに使えます。
[Login Basic](../../../examples/showcase/login-basic.html) と
[Form Submit Flow](../../../examples/showcase/form-submit-flow.html) を参照してください。

`fields` に入力欄以外を含めると警告が出ます。未定義の要素や `submit` の未定義の操作はエラーです。指定した全項目が存在しても、子孫を含めて全項目をまとめるレイアウトが見つからない場合は警告が出ます。プレビューではグループを詳細にだけ表示します。[複合検証の対象](validations.md#targets)も確認してください。

[出力の表でグループと入力欄を照合する](output.md#inputs)

## Events

初回表示などをきっかけに呼び出す操作を `## Events` に書きます。操作の内容は `## Actions` に定義します。

```markdown markvspec-skip reason=requires-cross-section-context
## Events

- page.load: A-LoadPreferences
```

対応する名前は次の2つです。呼び出し先は同じ文書の [Actions](./actions.md#blocks) に定義します。

- **画面の初回表示**　[Catalog](../../../examples/showcase/catalog.html) の `page.load: A-Prepare` は、表示前の `before-load+` から P1 でアクセス権を確認します。`+` 付きの[状態](#states)、呼び出し先の From へのその状態の記載、初期状態への遷移を確認してください。欠落は警告の対象です。[初回応答の境界](./actions.md#初回応答の境界)を使う場合は境界自体のエラーにも注意してください。
- **部分画面の描画**　[Profile Home](../../../examples/showcase/profile-page-with-template.html) の更新要求に対し、[部分画面の仕様書](../../../examples/showcase/profile-summary.partial.html) の Events に `- partial.render: A-BuildProfileSummary` と書きます。子は `fetching` から P1 のサービスを呼びます。親の初回処理は繰り返しません。

未定義の操作、非対応の `page.blur`、ユーザー操作の `E-Save.click` はエラーです。`blur` のようにドットのない非対応名は警告です。クリックは要素の `action` に移します。複数の処理を始める例は [Parallel Initial Load](../../../examples/showcase/parallel-initial-load.html) を参照してください。

## View Context

`## View Context` に `### 名前` で表示用の値を宣言し、条件から `${view.名前}` で参照します。操作で使う値との区別は[画面データ](../guide/screen-data.md)を参照してください。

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

[同じ状態の表示を比べる](../guide/scenarios.md)ときは、`###` の名前で基準と追加を区別します。シナリオは操作を実行しません。

- **基準データ**　状態と同名の見出し（例 `### idle`）で `state:` を省略します。`samples:` と `route:` だけを指定でき、表示は増えません。同名の `state: idle` を繰り返すと警告、別の状態を指定するとエラーです。
- **追加の表示**　状態と異なる名前（例 `### idle-help`）にし、`state:` に既存の状態を書きます。省略や未定義の状態はエラーです。基準の値を引き継ぎ、指定したサンプルやルートの値を上書きできます。

追加の表示には次の指定も使えます。

- `before:` は指定した状態またはシナリオの前に表示します。自分自身や未定義の名前はエラーです。
- `cases:` には `操作ID.処理マーカー.case名` を並べます。参照先がなければエラーです。分岐が同じ画面内の状態へ遷移するとき、その遷移先と `state:` が違うと警告が出ます。
- `view:` は [View Context Samples](#view-context-samples) の名前です。

基準と追加のどちらでも、`samples:` に存在しない要素 ID を書くとエラーです。`Table` と `List` には `rows:`、それ以外には単一の値を使います。逆にすると警告が出ます。

次の例では基準のメールアドレスを追加の表示で上書きし、エラーの分岐を選びます。`route:` の例は画面のルートに `:token` がある場合です。

Preview Data は、MarkVSpec が preview/export に渡す表示用データ全体の総称です。
Element の scalar 表示値、Element の `sample rows:`、Preview Scenario の
`samples:`、Preview Scenario の `route:`、`## View Context Samples` が含まれます。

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

error、empty、dialog、toast、direct link の状態を見せたいときに使います。
`samples:` は Element ごとの Scenario Preview Data です。`route:` は route
parameter や hash fragment に使う Route Preview Data です。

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

template 側で slot を宣言する場合は `## Slots`、page / partial 側で slot content を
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

viewport ごとの slot content は `## Slot: name: viewport` と書きます。
[Profile Page With Template](../../../examples/showcase/profile-page-with-template.html) と
[Responsive Slot Page](../../../examples/showcase/responsive-slot-page.html) を参照してください。

同じ名前では、表示中のビューポートに一致する指定、ビューポートなしの指定の順に選びます。同名・同じビューポートの重複は警告です。Responsive Slot Page の `desktop` では「Desktop overview」、`mobile` では指定なしの「Mobile overview」が出ます。どちらもなければ、[Default Slot Page](../../../examples/showcase/default-slot-page.html) のように共通枠の `default` が参照する要素を表示します。[合成後の表](layout.md#composition)で配置を確認できます。

## Error Codes

同じ error に stable code、表示先、表示形式を持たせたい場合は `## Error Codes` を使います。

```markdown markvspec-skip reason=requires-cross-section-context
## Error Codes

### ER1:ERR-EMAIL-ALREADY-REGISTERED Email already registered

- business rule: R-EmailMustBeUnique
- target: E-SubmitError
- message: Email is already registered.
- display: banner
```

[Form Submit Flow](../../../examples/showcase/form-submit-flow.html) を参照してください。

[Error Codes の必須属性と表示方法](rules.md#error-codes)で、操作側に別途書く内容を確認してください。

## History

history entry の field を定義する場合は `## History Fields`、revision entry は
`## History` に書きます。

```markdown markvspec-skip reason=requires-cross-section-context
## History Fields

- date
  label: Date
  required: true

## History

### 0.1

- date: 2026-05-10
- author: Docs Team
- reason: Initial version.
```

review history を仕様 file に残す場合に使います。
[History And Errors](../../../examples/showcase/history-and-errors.html) を参照してください。

<div id="080-の参照範囲"></div>

## 参照式の定義元と使用範囲

| 参照例 | 定義元 | 使用範囲 |
| --- | --- | --- |
| `${entry.restoreInput}` | Entry Points の params | 受信と初回処理。初回応答後に必要なら target を使う |
| `${model.profile.name}` | Screen Data または Actions の Data | 宣言した scope 内。供給元は source で示す |
| `${view.selectedTab}` | View Context | 表示用の選択状態 |
| `${input.hasErrors}` | Business Rules の Inputs | 同じルールの Results 内 |
| `${rule.field}` | Business Rules の Results | 文書内で一意の名前。合成時も重複を確認 |

`src` 内の外部テンプレート式と区別します。[実例](../../../examples/showcase/decisions.html)・[判定の評価範囲](./rules.md)

## 小さな例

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

## 注意点

- section heading は英語の固定名を使います。日本語文書でも `## Elements` のように書きます。
- Markdown 見出しは object 宣言です。見た目の見出し装飾ではありません。
- object は `### ID Name` または marker 付きの `### marker:ID Name` で宣言します。
- `#### Items` などの subsection は、直前の object に属します。
- 未認識 section は prose として扱われる可能性があり、preview や validation の対象にならない場合があります。

## 関連ページ

- [File Format](file-format.md)
- [Elements](elements.md)
- [Actions](actions.md)
- [Business Rules](rules.md)
- [Hello Screen](../../../examples/showcase/hello-screen.html)
