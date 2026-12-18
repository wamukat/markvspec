# Validations

<!-- markvspec-coverage:reference.page.validations -->

入力値を受け付ける条件と、失敗したときの表示先を分けて指定します。`V-*` は検証の ID です。

- **入力欄が一つ**　[制約一覧](#common-constraints)で条件を選び、[エラー文](#error-messages)を設定します。
- **複数の入力欄**　[Login](../../../examples/showcase/login-basic.html) の `V-LoginForm` はメールとパスワードの両方を検査します。`A-SubmitLogin.P1.invalid` は `L-MessageArea` に要素 `E-ValidationMessage` を表示します。
- **条件によって検査を省く**　[検証対象と実行条件](#検証対象と実行条件)を指定します。権限や契約などの判断は[業務ルール](rules.md)で定義します。

`display.message` で検証結果の文言を使う場合は `V-*.messages` を参照します。`display.element` を使う場合は、指定した要素の文言が表示されます。

URL の値を検査する順序と保存の条件は[受信検証](actions.md#receiving-parameters)を参照してください。

<div id="境界"></div>

## 必須表示・入力の制約・業務判断を書き分ける

| 判定対象 | 書く場所 |
| --- | --- |
| 入力欄の必須表示 | `Input` の `required` または `input rule` |
| 入力欄の形式、長さ、範囲、パターン | `Input` の `input rule`、または `NumberInput` の `min` / `max` / `step` |
| 単項目の制約とエラー文 | `## Field Validations` |
| 複数項目の比較 | `## Cross-field Validations`。条件付きの場合は `when` で検査する場面、`check` で判定内容を指定します。[開始日と終了日の例](../guide/validation.md#conditional-pair) |
| 入口のパラメーターや、状態に応じた検査 | `## Validations` の `target` と `check`。実行条件は `when` |
| サーバーの応答で決まる入力欄ごとのエラー | `## Actions` の `case:` と入力欄のエラーを表示する `display` |
| 権限、在庫、契約状態などの業務判断 | `## Business Rules` とサーバーの応答を受け取る `case:` |

<div id="targets"></div>

<div id="検証対象と診断"></div>

### 検証対象の指定に対する診断

- **単項目**　`target: E-EmailInput` で入力欄を選び、`constraints` に制約を書きます。
- **複合**　[Form Groups](sections.md#form-groups) で定義した `target: F-LoginForm` を使います。`inputs` に比較する入力欄を列挙し、`check` に成立すべき関係を書きます。既存の `L-*` を複合検証の対象にすると警告が出ます。
- **一般**　[条件付き検査と入口検証](#検証対象と実行条件)では、入力欄や `${entry.page}` などの受信値を指定します。エラーを出す場所は操作の `display.target` で別に指定します。

`target` の省略と、未定義の `E-*`、`F-*`、`L-*` の指定はエラーです。検査内容（制約・ルール・`check`）がないと警告が出ます。

## 書ける構文

```markdown markvspec-skip reason=requires-validation-context
## Elements

### E-EmailInput Input

- label: Email
- value: email
- type: email
- input rule:
  - type: email

## Field Validations

### V-EmailRules Email rules

- target: E-EmailInput
- constraints:
  - required:
    - message: Email is required.
  - email:
    - message: Enter a valid email address.
```

<div id="structured-properties"></div>

### 検証の属性

表の `canonical` は内部で扱うキーの分類です。単項目・複合の節ではそれぞれ `scope` が `field`・`cross-field`、`run` が `client` に設定されます。一般の節ではこの補完はありません。診断列はキー自体の扱いを示し、使い方による診断は説明欄に示します。

<!-- markvspec-generated:reference-validations:start -->
<!-- Generated from packages/core/src/grammar-definition.ts. Edit the definition and run npm run docs:reference. -->

| 項目 | 分類 | 出力 | 診断 | 説明 |
| --- | --- | --- | --- | --- |
| `marker` | `canonical` | 出力対象 | - | 検証の属性。 |
| `description` | `canonical` | 出力対象 | - | 検証の属性。 |
| `target` | `canonical` | 出力対象 | - | [検証対象](#targets)を省略するとエラー。 |
| `scope` | `canonical` | 出力対象 | - | 節から決まる。明記すると警告。 |
| `run` | `canonical` | 出力対象 | - | `client` 以外は警告。 |
| `inputs` | `canonical` | 出力対象 | - | 検証の属性。 |
| `rules` | `canonical` | 出力対象 | - | 検証の属性。 |
| `constraints` | `canonical` | 出力対象 | - | 検証の属性。 |
| `check` | `canonical` | 出力対象 | - | 検証の属性。 |
| `when` | `canonical` | 出力対象 | - | 検証の属性。 |
| `message` | `canonical` | 出力対象 | - | 検証の属性。 |
| `messages` | `canonical` | 出力対象 | - | 検証の属性。 |
| `error code` | `canonical` | 出力対象 | - | 未定義の [Error Codes](rules.md#error-codes) 参照はエラー。 |
<!-- markvspec-generated:reference-validations:end -->

<div id="common-constraints"></div>

### よく使う制約

| 制約 | 例 | 用途 |
| --- | --- | --- |
| `required` | `- required:` | 空欄を許可しない |
| `email` | `- email:` | メールアドレス形式 |
| `length: element` | `- length: element` | `input rule` の `min length` / `max length` を検証に使う |
| `range: element` | `- range: element` | `NumberInput` の `min` または `max` で範囲を指定する |
| `pattern` | `- pattern:` | 業務固有の入力形式 |

<div id="range-pattern"></div>

### 数値の範囲と独自の入力形式

[Single Field Validation](../../../examples/showcase/single-field-validation.html) の `V-AgeRange` は `target: E-AgeInput` と `range: element` を指定しています。`E-AgeInput` で次の属性だけを残した場合を比べます。

| 範囲と刻みの指定 | 仕様書の診断 |
| --- | --- |
| `min: 13` だけ | 下限があるので警告なし |
| `max: 120` だけ | 上限があるので警告なし |
| `min: 13` と `max: 120` | 上下限があるので警告なし |
| `step: 1` だけ | 刻みだけでは範囲が分からないため警告 |

下限や上限を外したら、残った条件に合わせて文言を直します。`message` に書いた数字は自動で変わりません。

同じ作例のユーザー名では、許可する文字のパターンを入力欄の `input rule` に書きます。失敗時の文言は、検証の `constraints` の下で `pattern` を一段、`message` をさらに一段下げます。

```markdown markvspec-skip reason=requires-cross-section-context
## Elements

### 3:E-UsernameInput Input

- input rule:
  - pattern: [a-z0-9-]+

## Field Validations

### V-UsernameRules Username rules

- target: E-UsernameInput
- constraints:
  - pattern:
    - message: Username can contain lowercase letters, numbers, and hyphens.
```

`validate` は仕様書の記述を検査します。この例から `input rule` の `pattern` を外しても、検証側に `pattern` が残っていることへの警告は出ません。設計書の入力欄の制約と検証の文言を見比べてください。プレビューでメッセージを表示できても、入力した文字列がこのパターンに一致するかは判定していません。実際の画面で `user-1` を受け付け、`user_1` を拒否することを確認します。

<div id="error-messages"></div>

### エラーメッセージ

エラーメッセージは `## Field Validations` の各制約に `message` として書きます。

```markdown markvspec-skip reason=requires-validation-context
- constraints:
  - required:
    - message: Password is required.
  - length: element
    - message: Use at least 8 characters.
```

## 小さな例

```markdown markvspec-skip reason=requires-validation-context
### E-QuantityInput Input

- label: Quantity
- value: quantity
- input rule:
  - required

### E-AgeInput NumberInput

- label: Age
- min: 13
- max: 120

## Field Validations

### V-QuantityRules Quantity rules

- target: E-QuantityInput
- constraints:
  - required:
    - message: Quantity is required.

### V-AgeRange Age range

- target: E-AgeInput
- constraints:
  - range: element
    - message: Age must be between 13 and 120.
```

英語の [Single Field Validation](../../../examples/showcase/single-field-validation.html) は、上の `V-AgeRange` に目印 `V3` と条件 `when: E-AgeInput.value is present` を加えた例です。表の `V3` 行で `Rules` の範囲と条件、`Properties` の対象とメッセージを照合してください。

![V3 は E-AgeInput に値があるとき範囲を検査し、13～120 のメッセージを使う](../../assets/walkthrough/ref-field.png)

<div id="080-の検証条件"></div>

<div id="検証対象と実行条件"></div>

## 検証を実行する条件を指定する

[Decisions](../../../examples/showcase/decisions.html) の `## Validations` では `target: E-Name` で対象を、`when: confirm AND ${rule.field} = required` で検査する条件を指定します。`check` は検査内容、`message` は失敗時の文言です。`visible when` とは別に条件を記述します。

[入口の入力検査](../../../examples/showcase/listing.html) は `validation: V-Page` から `target: ${entry.page}` を参照する検証へ結びます。[送信するキーの条件](./actions.md) は `send when` に書きます。

## 注意点

- `Input` の直下に `constraints` と `error:` は書けません。
- 単項目の制約は `V-*` として `## Field Validations` に書きます。
- `## Business Rules` には業務ルールや画面固有の条件を書きます。
- MarkVSpec が出力する診断結果と、仕様書に書く入力値の検証条件は区別します。
- エラー表示用の要素は、`tone: danger` の `Paragraph` や `Text` として `## Elements` に書けます。
- サーバーの応答によるエラー表示は `## Actions` の `case:` と `display` で書くと、要求との関係が明確になります。
- エラー本文は検証や業務ルールで定義し、`display.message` から `V-*.messages` または `R-*.messages` で参照します。既存の要素や部分画面には `element` または `partial` を使います。

## 関連ページ

- [Guide: Validation](../guide/validation.md)
- [Elements](elements.md)
- [Actions](actions.md)
- [Business Rules](rules.md)
- [Single Field Validation](../../../examples/showcase/single-field-validation.html)
- [Login](../../../examples/showcase/login-basic.html)
