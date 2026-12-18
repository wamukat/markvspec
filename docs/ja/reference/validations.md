# Validations

<!-- markvspec-coverage:reference.page.validations -->

入力値を受け付ける条件と、失敗したときの表示先を分けて指定します。`V-*` は検証の ID です。

- **入力欄が一つ**　[制約一覧](#common-constraints)で条件を選び、[エラー文](#error-messages)を設定します。
- **複数の入力欄**　[Login](../../../examples/showcase/login-basic.html) の `V-LoginForm` はメールとパスワードの両方を検査します。`A-SubmitLogin.P1.invalid` は `L-MessageArea` に要素 `E-ValidationMessage` を表示します。
- **条件によって検査を省く**　[検証対象と実行条件](#検証対象と実行条件)を指定します。権限や契約などの判断は[業務ルール](rules.md)で定義します。

`display.message` で検証結果の文言を使う場合は `V-*.messages` を参照します。`display.element` を使う場合は、指定した要素の文言が表示されます。

URL の値を検査する順序と保存の条件は[受信検証](actions.md#receiving-parameters)を参照してください。

## 境界

| 判定対象 | 書く場所 |
| --- | --- |
| 入力欄の required 表示 | `Input` element の `required` または `input rule` |
| 入力欄の format、length、range、pattern metadata | `Input` element の `input rule`、または `NumberInput` の `min` / `max` / `step` |
| 単項目の制約とエラー文 | `## Field Validations` |
| 複数項目の比較 | `## Cross-field Validations` |
| 入口のパラメーターや、状態に応じた検査 | `## Validations` の `target` と `check`。実行条件は `when` |
| server response で決まる field error | `## Actions` の `case:` と field error への `display` |
| 権限、在庫、契約状態などの業務判断 | `## Business Rules` と server response の `case:` |

<div id="targets"></div>

### 検証対象と診断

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

### Structured Properties

表の `canonical` は内部で扱うキーの分類です。単項目・複合の節ではそれぞれ `scope` が `field`・`cross-field`、`run` が `client` に設定されます。一般の節ではこの補完はありません。診断列はキー自体の扱いを示し、使い方による診断は説明欄に示します。

<!-- markvspec-generated:reference-validations:start -->
<!-- Generated from packages/core/src/grammar-definition.ts. Edit the definition and run npm run docs:reference. -->

| Item | 分類 | 出力 | 診断 | 説明 |
| --- | --- | --- | --- | --- |
| `marker` | `canonical` | 出力対象 | - | Validation property。 |
| `description` | `canonical` | 出力対象 | - | Validation property。 |
| `target` | `canonical` | 出力対象 | - | [検証対象](#targets)を省略するとエラー。 |
| `scope` | `canonical` | 出力対象 | - | 節から決まる。明記すると警告。 |
| `run` | `canonical` | 出力対象 | - | `client` 以外は警告。 |
| `inputs` | `canonical` | 出力対象 | - | Validation property。 |
| `rules` | `canonical` | 出力対象 | - | Validation property。 |
| `constraints` | `canonical` | 出力対象 | - | Validation property。 |
| `check` | `canonical` | 出力対象 | - | Validation property。 |
| `when` | `canonical` | 出力対象 | - | Validation property。 |
| `message` | `canonical` | 出力対象 | - | Validation property。 |
| `messages` | `canonical` | 出力対象 | - | Validation property。 |
| `error code` | `canonical` | 出力対象 | - | 未定義の [Error Codes](rules.md#error-codes) 参照はエラー。 |
<!-- markvspec-generated:reference-validations:end -->

### Common Constraints

| Constraint | 例 | 用途 |
| --- | --- | --- |
| `required` | `- required:` | 空欄を許可しない |
| `email` | `- email:` | email 形式 |
| `length: element` | `- length: element` | `input rule` の `min length` / `max length` を検証に使う |
| `range: element` | `- range: element` | `NumberInput` の `min` / `max` / `step` を検証に使う |
| `pattern` | `- pattern:` | domain 固有の入力形式 |

### Error Messages

error message は `## Field Validations` の各 constraint に `message` として書きます。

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

## 検証対象と実行条件

[Decisions](../../../examples/showcase/decisions.html) の `## Validations` では `target: E-Name` で対象を、`when: confirm AND ${rule.field} = required` で検査する条件を指定します。`check` は検査内容、`message` は失敗時の文言です。`visible when` とは別に条件を記述します。

[入口の入力検査](../../../examples/showcase/listing.html) は `validation: V-Page` から `target: ${entry.page}` を参照する検証へ結びます。[送信するキーの条件](./actions.md) は `send when` に書きます。

## 注意点

- `Input` element 直下の `constraints` と `error:` は現在の実装で扱う構文ではありません。
- 単項目の制約は `V-*` として `## Field Validations` に書きます。
- `## Business Rules` は business rule や画面固有条件を扱います。
- validator diagnostics は tool output であり、source に書く validation 仕様とは別です。
- error 表示用の element がある場合は、`tone: danger` の `Paragraph` や `Text` として `## Elements` に書けます。
- server response による error 表示は `## Actions` の `case:` と `display` で書くと、request との関係が明確になります。
- エラー本文は検証や業務ルールで定義し、`display.message` から `V-*.messages` または `R-*.messages` で参照します。既存の要素や部分画面には `element` または `partial` を使います。

## 関連ページ

- [Guide: Validation](../guide/validation.md)
- [Elements](elements.md)
- [Actions](actions.md)
- [Business Rules](rules.md)
- [Single Field Validation](../../../examples/showcase/single-field-validation.html)
- [Login](../../../examples/showcase/login-basic.html)
