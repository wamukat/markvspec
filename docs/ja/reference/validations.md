# Validations

<!-- markvspec-coverage:reference.page.validations -->

Validations は入力値の検証契約と error 表示を扱います。入力欄そのものの metadata は `## Elements`、検証ルールと message は `## Field Validations`、画面や業務の判断条件は [Business Rules](rules.md) に分けます。

## 境界

| 判定対象 | 書く場所 |
| --- | --- |
| 入力欄の required 表示 | `Input` element の `required` または `input rule` |
| 入力欄の format、length、range、pattern metadata | `Input` element の `input rule`、または `NumberInput` の `min` / `max` / `step` |
| 検証ルールと user-visible な error message | `## Field Validations` |
| 複数 field の比較 | `## Cross-field Validations`、`## Business Rules`、または submit 前 action |
| server response で決まる field error | `## Actions` の `case:` と field error への `display` |
| 権限、在庫、契約状態などの業務判断 | `## Business Rules` と server response の `case:` |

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

<!-- markvspec-generated:reference-validations:start -->
この block は `packages/core/src/grammar-definition.ts` から生成されます。手編集せず、grammar definition を更新して再生成してください。

| Item | 分類 | 出力 | 診断 | 説明 |
| --- | --- | --- | --- | --- |
| `marker` | `canonical` | 出力対象 | - | Validation property。 |
| `description` | `canonical` | 出力対象 | - | Validation property。 |
| `target` | `canonical` | 出力対象 | - | Validation property。 |
| `scope` | `canonical` | 出力対象 | - | Validation property。 |
| `run` | `canonical` | 出力対象 | - | Validation property。 |
| `inputs` | `canonical` | 出力対象 | - | Validation property。 |
| `rules` | `canonical` | 出力対象 | - | Validation property。 |
| `constraints` | `canonical` | 出力対象 | - | Validation property。 |
| `check` | `canonical` | 出力対象 | - | Validation property。 |
| `when` | `canonical` | 出力対象 | - | Validation property。 |
| `message` | `canonical` | 出力対象 | - | Validation property。 |
| `messages` | `canonical` | 出力対象 | - | Validation property。 |
| `error code` | `canonical` | 出力対象 | - | Validation property。 |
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

![Single Field Validation の validation preview](../../assets/vscode-previews/single-field-validation-vscode-preview.png)

<div id="080-の検証条件"></div>

## 検証対象と実行条件

[Decisions](../../../examples/showcase/decisions.html) の `## Validations` では `target: E-Name` で対象を、`when: confirm AND ${rule.field} = required` で検査する条件を指定します。`check` は検査内容、`message` は失敗時の文言です。`visible when` とは別に条件を記述します。

[入口の入力検査](../../../examples/showcase/listing.html) は `validation: V-Page` から `target: ${entry.page}` を参照する検証へ結びます。[送信するキーの条件](./actions.md) は `send when` に書きます。

## 注意点

- `Input` element 直下の `constraints` と `error:` は現在の実装で扱う構文ではありません。
- validation は `V-*` として `## Field Validations` に書きます。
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
