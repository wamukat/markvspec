# 入力検証（Validations）

<!-- markvspec-coverage:reference.page.validations -->

入力検証（バリデーション）では、検査対象と入力欄の数に応じて節を選びます。検証に `V-*` の ID を付け、対象、入力値を受け付ける条件、失敗時の[エラーメッセージ](#error-messages)を定義します。操作で検証を使う場合は、`## Actions` に呼び出す工程と失敗時の表示先を書きます。

- **入力欄が一つ**なら `## Field Validations` に書き、[制約一覧](#common-constraints)から条件を選びます。
- **複数の入力欄を比較する**なら `## Cross-field Validations` に書きます。
- **URL の受信値**や[送信した回答の一覧](#validate-repeated-answers)を検査する場合は、`## Validations` に `target` で対象を、`check` で検査内容を指定します。

画面状態などによって検査を行うかどうかが変わるときは、どの節でも [`when` で実行条件を記述](#検証対象と実行条件)できます。ただし、[URL の受信時](#entry-checks)には `when` を評価しません。サーバーかクライアントかは[検査場所](#validation-run)で指定します。権限や契約などの判断は[業務ルール](rules.md)で定義します。

[受取コードの作例](../../../examples/08-contracts/validation-locations-ja.vspec.md)では、定義から失敗時の表示まで同じ ID をたどれます。

1. **検査を定義する。** `## Field Validations` の `V-CodeRequired` は、`target: E-Code` で受取コード欄を指定します。`check` で入力を必須とし、`message` に「受取コードを入力してください。」と書きます。`when` は検査する場面、`run: client` は検査場所です。
2. **呼び出す工程を確認する。** `## Actions` の `A-QuickCheck` を開き、工程 `P1` の `validations for field: E-Code` を見ます。`first violation:` の下に検証 ID `V-CodeRequired` があります。
3. **失敗時の表示先と文言を照合する。** `A-QuickCheck.P1.invalid` の `display` で、`target: E-Code.error` が受取コード欄のエラー表示先を、`message: V-CodeRequired.messages` が検証の文言を指します。設計書の操作詳細で表示先を確かめ、表示文を入力検証表の `V-CodeRequired` と見比べます。

検証を定義しただけでは送信は止まりません。[送信前に検査する実習](../manual/checks.md#送信前に形式を確かめる)で、検証結果を受け取り、失敗時に処理を止める指定を確認できます。

`display.message` で検証の文言を使う場合は `V-*.messages` を参照します。`display.element` を使う場合は、指定した要素の文言が表示されます。[Login](../../../examples/showcase/login-basic.html) では `V-LoginForm` がメールとパスワードを検査し、`A-SubmitLogin.P1.invalid` が `L-MessageArea` に `E-ValidationMessage` を表示します。

[検証対象の指定ミス](#targets) · [URL の受信値の検査と補完](#entry-checks)

<div id="境界"></div>

## 必須表示・入力の制約・業務判断を書き分ける

| 判定対象 | 書く場所 |
| --- | --- |
| 入力欄の必須表示 | `Input` の `required` または `input rule` |
| 入力欄の形式、長さ、範囲、パターン | `Input` の `input rule`、または `NumberInput` の `min` / `max` / `step` |
| 単項目の制約とエラー文 | `## Field Validations` |
| 複数項目の比較 | `## Cross-field Validations`。条件付きの場合は `when` で検査する場面、`check` で判定内容を指定します。[ログイン情報の例](../manual/checks.md) |
| 入口のパラメーターや、送信した回答の一覧の検査 | `## Validations` の `target` と `check` |
| サーバーで行う入力検査 | 検証定義に [`run: server`](#validation-run) |
| サーバーの応答で決まる入力欄ごとのエラー | `## Actions` の `case:` と入力欄のエラーを表示する `display` |
| 権限、在庫、契約状態などの業務判断 | `## Business Rules` とサーバーの応答を受け取る `case:` |

<div id="targets"></div>

<div id="検証対象と診断"></div>

## 検証対象の指定に対する診断

- **単項目**　`target: E-EmailInput` で入力欄を選び、`constraints` に制約を書きます。
- **複合**　[Form Groups](sections.md#form-groups) で定義した `target: F-LoginForm` を使います。`inputs` に比較する入力欄を列挙し、`check` に成立すべき関係を書きます。既存の `L-*` を複合検証の対象にすると警告が出ます。
- **一般**　[条件付き検査](#検証対象と実行条件)と[入口検証](#entry-checks)では、入力欄や `${entry.page}` などの受信値を指定します。エラーを出す場所は操作の `display.target` で別に指定します。

`target` の省略と、未定義の `E-*`、`F-*`、`L-*` の指定はエラーです。検査内容（制約・ルール・`check`）がないと警告が出ます。

<div id="validation-run"></div>

## 検査場所を指定する

`## Field Validations`、`## Cross-field Validations`、`## Validations` のいずれでも、検証定義の直下に `run: client` または `run: server` を1回だけ書けます。省略した検査の場所は未指定です。検証の節は対象範囲を示し、`when` は時点や適用条件、`check` は判定内容を示します。節や条件、HTTP 要求の有無から場所を補うことはありません。

```markdown markvspec-skip reason=requires-validation-context
## Field Validations

### V-SubmittedPasswordLength パスワードの上限

- target: E-PasswordInput
- run: server
- when: ログイン要求を受信したとき
- check: 32文字以内
```

同じ欄でブラウザーとサーバーの両方に検査があれば、別の `V-*` として定義します。ブラウザーの入力上限は要素の `input rule` に書きます。要素の制約から検証定義が追加されることはありません。

[検査場所の作例](../../../examples/08-contracts/validation-locations-ja.vspec.md)を開くと、検査ごとに「クライアント」「サーバー」「未指定」を確認できます。空欄、未知の値、複数の値、重複した `run` はエラーになります。送信を止める条件や、[欄ごとの検査順](actions.md#field-validation-order)は Actions で指定します。以前の版との差は[移行案内](../manual/upgrade.md#validation-run-migration)を参照してください。

<div id="validate-repeated-answers"></div>

## 送信された回答を保持した定義と照合する

サーバーに保持した定義と送信された回答の集合を照合する場合は `## Validations` に書けます。[質問票の回答の復元](../../../examples/08-contracts/repeated-question-errors-ja.vspec.md)では、まず V3 で定義の版を確認します。版が一致し、保持定義が空でない場合に V2 で必須質問をすべて検査します。送られなかった必須質問も未回答です。選んだ ID が同じ質問の送信候補にある場合だけ回答として数えます。必須区分は保持定義から取ります。

`target: E-Answer` は回答欄の定義を指します。検査する質問の範囲と違反時に記録する内容は `check` や `rules` に書きます。共通文言は検証の `messages` に一度定義し、違反した質問 ID をそれぞれ記録します。次の GET 後の分岐で `V-RequiredQuestion.messages` を参照し、[`match by: questionId`](actions.md#match-by) により表示行を選びます。`run: server` は検査場所の指定です。送信内容と入力画面へ戻る条件は `request` と `case` で確かめます。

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

表の `canonical` は標準の項目を示します。単項目・複合の節はそれぞれ `scope` を `field`・`cross-field` に設定し、一般の節では補いません。診断列の `-` はキー自体を認識したときの表示です。値や配置の診断は説明欄で確認してください。

<!-- markvspec-generated:reference-validations:start -->
<!-- Generated from packages/core/src/grammar-definition.ts. Edit the definition and run npm run docs:reference. -->

| 項目 | 分類 | 出力 | 診断 | 説明 |
| --- | --- | --- | --- | --- |
| `marker` | `canonical` | 出力対象 | - | 検証の目印。例 `marker: V1` |
| `description` | `canonical` | 出力対象 | - | 検査する内容の説明。 |
| `target` | `canonical` | 出力対象 | - | [検証対象](#targets)を省略するとエラー。例 `target: E-EmailInput` |
| `scope` | `canonical` | 出力対象 | - | 検証の範囲は節から決まります。明記すると警告が出ます。 |
| `run` | `canonical` | 出力対象 | - | 検査場所。検証定義の直下に `client` または `server` を1回指定できます。省略は未指定です。空値、不明な値、複数値、重複はエラーです。 |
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

- **検証全体で使う共通文**は `V-*` の見出し直下に `message` で書きます。共通文を複数定義する場合は `messages:` の子に並べます。`V-CodeRequired` の共通文は、印刷用 HTML の入力検証表で検証全体の行に一度だけ出ます。
- **制約ごとの個別文**は `## Field Validations` の `constraints` の中で、`required` や `length` など各制約の子に `message` として書きます。印刷用 HTML では各制約の行に出ます。

操作から `V-*.messages` を表示した図と、入力検証表の共通文・個別文を見比べてください。

一つの `message` にあるカンマは文の一部です。`message: Use letters, numbers, and hyphens.` は一つの文言として読み取られます。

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
