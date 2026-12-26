# 入力検証（Validations）

<!-- markvspec-coverage:reference.page.validations -->

入力検証（バリデーション）では、入力値を受け付ける条件と、失敗したときの表示先を分けて指定します。`V-*` は検証の ID です。

- **入力欄が一つ**　[制約一覧](#common-constraints)で条件を選び、[エラー文](#error-messages)を設定します。条件を定義しただけでは送信は止まりません。[送信前に検査する実習](../manual/checks.md#送信前に形式を確かめる)で、検証結果を受け取り、失敗時に処理を止める指定を確認できます。
- **複数の入力欄**　[Login](../../../examples/showcase/login-basic.html) の `V-LoginForm` はメールとパスワードの両方を検査します。`A-SubmitLogin.P1.invalid` は `L-MessageArea` に要素 `E-ValidationMessage` を表示します。
- **条件によって検査を省く**　[検証対象と実行条件](#検証対象と実行条件)を指定します。権限や契約などの判断は[業務ルール](rules.md)で定義します。

`display.message` で検証結果の文言を使う場合は `V-*.messages` を参照します。`display.element` を使う場合は、指定した要素の文言が表示されます。

[検証対象の指定ミス](#targets) · [URL の受信値の検査と補完](#entry-checks)

<div id="境界"></div>

## 必須表示・入力の制約・業務判断を書き分ける

| 判定対象 | 書く場所 |
| --- | --- |
| 入力欄の必須表示 | `Input` の `required` または `input rule` |
| 入力欄の形式、長さ、範囲、パターン | `Input` の `input rule`、または `NumberInput` の `min` / `max` / `step` |
| 単項目の制約とエラー文 | `## Field Validations` |
| 複数項目の比較 | `## Cross-field Validations`。条件付きの場合は `when` で検査する場面、`check` で判定内容を指定します。[ログイン情報の例](../manual/checks.md) |
| 入口のパラメーターや、状態に応じた検査 | `## Validations` の `target` と `check`。実行条件は `when` |
| サーバーの応答で決まる入力欄ごとのエラー | `## Actions` の `case:` と入力欄のエラーを表示する `display` |
| 権限、在庫、契約状態などの業務判断 | `## Business Rules` とサーバーの応答を受け取る `case:` |

<div id="targets"></div>

<div id="検証対象と診断"></div>

## 検証対象の指定に対する診断

- **単項目**　`target: E-EmailInput` で入力欄を選び、`constraints` に制約を書きます。
- **複合**　[Form Groups](sections.md#form-groups) で定義した `target: F-LoginForm` を使います。`inputs` に比較する入力欄を列挙し、`check` に成立すべき関係を書きます。既存の `L-*` を複合検証の対象にすると警告が出ます。
- **一般**　[条件付き検査](#検証対象と実行条件)と[入口検証](#entry-checks)では、入力欄や `${entry.page}` などの受信値を指定します。エラーを出す場所は操作の `display.target` で別に指定します。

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

`target` は必須です。`when` と `message` は省略できます。ただし、文言のない検証を操作の `display.message` から参照すると警告が出ます。

表の `canonical` は内部で扱うキーの分類です。単項目・複合の節ではそれぞれ `scope` が `field`・`cross-field`、`run` が `client` に設定されます。一般の節ではこの補完はありません。診断列の `-` は、キー自体を認識した時点で診断がないことを示します。`scope` の明記や `run` の値に対する警告は説明欄で確認してください。

<!-- markvspec-generated:reference-validations:start -->
<!-- Generated from packages/core/src/grammar-definition.ts. Edit the definition and run npm run docs:reference. -->

| 項目 | 分類 | 出力 | 診断 | 説明 |
| --- | --- | --- | --- | --- |
| `marker` | `canonical` | 出力対象 | - | 検証の目印。例 `marker: V1` |
| `description` | `canonical` | 出力対象 | - | 検査する内容の説明。 |
| `target` | `canonical` | 出力対象 | - | [検証対象](#targets)を省略するとエラー。例 `target: E-EmailInput` |
| `scope` | `canonical` | 出力対象 | - | 検証の範囲は節から決まります。明記すると警告が出ます。 |
| `run` | `canonical` | 出力対象 | - | 検証の実行場所。`client` 以外は警告が出ます。 |
| `inputs` | `canonical` | 出力対象 | - | 複合検証で比較する入力欄の ID の一覧。 |
| `rules` | `canonical` | 出力対象 | - | この検証に含めるルールの一覧。 |
| `constraints` | `canonical` | 出力対象 | - | 入力値が満たす制約。例 `required`、`email` |
| `check` | `canonical` | 出力対象 | - | 検査する条件。例 `check: digits, final 1..100` |
| `when` | `canonical` | 出力対象 | - | 検査を行う条件。例 `when: confirm AND ${rule.field} = required` |
| `message` | `canonical` | 出力対象 | - | 検証に失敗したときの文言。 |
| `messages` | `canonical` | 出力対象 | - | 検証に失敗したときの文言の一覧。`V-SubmitRequest.messages` のように参照します。 |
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

一つの `message` にあるカンマは文の一部です。`message: Use letters, numbers, and hyphens.` は一つの文言として読み取られます。

印刷用 HTML の入力検証表では、共通の文言は検証全体の行に一度だけ、個別の文言は各制約の行に出ます。操作から `V-*.messages` を表示した図と、各制約にどの文言を対応させたかを示す表の両方を見てください。

制約ごとに文言を変える場合は、`## Field Validations` の各制約に `message` として書きます。

```markdown markvspec-skip reason=requires-validation-context
- constraints:
  - required:
    - message: Password is required.
  - length: element
    - message: Use at least 8 characters.
```

<div id="小さな例"></div>

## 数量の必須指定と年齢の範囲指定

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

[送信するキーの条件](./actions.md#条件付き送信)は `send when` に書きます。

<div id="entry-checks"></div>

## URL の受信値の検査と補完

[Listing](../../../examples/showcase/listing.html) の [Entry Points](sections.md#entry-points) では `page` に `validation: V-Page` を指定し、`## Validations` の `V-Page` には `target: ${entry.page}` と書きます。

1. 復号後に一度だけ分類します。キーなしは `on missing`、空文字または Unicode White_Space だけなら `on blank`。補完定数と明示 null は最終検査に直行します。文字列定数は二重引用符で囲みます。
2. 文字列の `trim: true` は同じ空白を両端から除去します。整数は ASCII 数字列から安全な整数へ、真偽値は true / false から変換します。`check: digits, input 0..2147483647, final 1..2147483647` の `input` が入力範囲です。
3. `replace:` の子 `0: 1` などは変換後に同型定数を完全一致で1回だけ置換します。連鎖は禁止です。`final` は最終範囲、`nullable, one of 0|1` は null または列挙した文字列を許可します。全項目成功時のみ格納します。

`page=abc` は欠落にも空欄にも当てはまらず、`on missing: 1` では補いません。整数への変換に失敗し、受信値は格納されません。

例として [一覧の初回取得](../manual/load.md)で `sortJoken` が全角空白だけなら `on blank` の `"0"` を使います。ゼロ幅スペース（U+200B）は Unicode の `White_Space` に含まれないので、そのまま残ります。`on missing: " "` で補った空白も再度 `trim` しません。

`input`、`final`、`one of` を同じ `check` に複数書くと、それぞれの段階で全条件を満たす必要があります。記述順には依存しません。既定値と置換先にも最終制約がすべて適用されます。

<div id="注意点"></div>

## 制約とエラー表示の書き分け

- `Input` の直下に `constraints` と `error:` は書けません。
- 単項目の制約は `V-*` として `## Field Validations` に書きます。
- `## Business Rules` には業務ルールや画面固有の条件を書きます。
- MarkVSpec が出力する診断結果と、仕様書に書く入力値の検証条件は区別します。
- エラー表示用の要素は、`tone: danger` の `Paragraph` や `Text` として `## Elements` に書けます。
- サーバーの応答によるエラー表示は `## Actions` の `case:` と `display` で書くと、要求との関係が明確になります。
- エラー本文は検証や業務ルールで定義し、`display.message` から `V-*.messages` または `R-*.messages` で参照します。既存の要素や部分画面には `element` または `partial` を使います。

[送信前に形式を確かめる実習](../manual/checks.md#送信前に形式を確かめる)では、`invalid` の `display` の下に `target: E-EmailInput.error` と `message: V-SubmitRequest.messages` を並べ、メール欄に検証の文言を表示します。

## 関連ページ

- [入力検証と業務判断の実習](../manual/checks.md)
- [Elements](elements.md)
- [Actions](actions.md)
- [Business Rules](rules.md)
- [Single Field Validation](../../../examples/showcase/single-field-validation.html)
- [Login](../../../examples/showcase/login-basic.html)
