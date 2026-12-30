# 業務ルールとエラーコード

<!-- markvspec-coverage:reference.page.rules -->

`## Business Rules` に、権限、在庫、契約状態などで決まる業務上の判断を記述します。必須入力や形式、項目同士の単純な比較は[入力検証](validations.md)に書きます。

- **同じ判定を複数の場所で使う**　[名前付き判定結果](#名前付き判定結果)と[入力・対応表](#inputs式対応表)を参照します。
- **サーバーが判断する**　[応答ケース](#action-result-cases)からルールを参照します。画面の利用者に出すエラーと[仕様書の診断](#validator-diagnostics-との違い)は別です。

## 書ける構文

判断と文言は次の `## Business Rules` に書きます。エラーにコードを付けるときは、[`## Error Codes` の宣言例](sections.md#error-codes)を参照してください。

```markdown markvspec-fragment section=business-rules
## Business Rules

### R-AccountLocked Locked account

- when: account.status is locked
- effect: disable E-SignInButton
- message: Account is locked.

### R-AccountRequiresMfa Account requires MFA

- when:
  - account.mfaRequired is true
  - device is not trusted
- effect: show E-MfaStep
- message: Additional verification is required.
```

<div id="rule-heading"></div>

### 業務ルールの宣言

業務ルールは `### R-* Name` の形で宣言します。

```markdown markvspec-fragment section=business-rules
### R-PasswordPolicy Password policy
```

<div id="common-properties"></div>

<div id="共通の属性"></div>

### 業務ルールとエラーコードの属性一覧

[業務ルール](#business-rule-property)に判断と文言を定義し、[エラーコード](#error-code-property)から対応するルールと表示先を参照します。

例えば `### R-CanEdit 編集権限` の下で `- appliesTo: E-Name` と `- priority: high` を同じ深さに並べると、氏名欄に関する重要な判断だと記録できます。権限に応じて欄を無効にしたい場合は、別途[条件を記述します](layout.md#conditions)。

`priority` は優先度を記録するための文字列です。`high` は記入例で、決められた選択肢ではありません。例えばチームで「最優先」という呼び名を使うなら `- priority: 最優先` と書けます。

`appliesTo`、`priority`、`when`、`effect` は説明用です。優先順に処理を実行したり、入力欄を無効にしたりしません。プレビューの「ルール内容」は `description` があるとその説明を優先し、有効な文言はメッセージ欄に表示します。

4項目と、対応するエラーコードを照合する場所は出力形式によって異なります。

- **通常形式**　静的 HTML では **Business Rules** のルール本文と **Error Codes** を確認します。ID の代わりに `R1` や `ER1` などのマーカーが表示される場合は、原文の見出しで ID と照合します。PDF では[属性表](output.md#attribute-tables)で4項目を確認できます。
- **画面設計書形式**　HTML・PDF ともに [4 詳細仕様](output.md#rules) でルールとエラーコードの ID を探し、各項目を原文の行番号と照合します。実際にどの分岐でエラーを表示するかは **3 処理と分岐** で確認します。

業務ルールの表にある属性はすべて任意です。エラーコードでは `business rule`、`target`、`message`、`display` の4項目が必須です。診断欄の `-` は省略できるかどうかを示すものではありません。

<!-- markvspec-generated:reference-rules:start -->
<!-- Generated from packages/core/src/grammar-definition.ts. Edit the definition and run npm run docs:reference. -->

<div id="business-rule-property"></div>

#### 業務ルールの属性

| 項目 | 分類 | 出力 | 診断 | 説明 |
| --- | --- | --- | --- | --- |
| `marker` | `canonical` | 出力対象 | - | 業務ルールの目印。例 `marker: R1` |
| `description` | `canonical` | 出力対象 | - | 判断の内容。例 `description: A registered email cannot be reused.` |
| `when` | `canonical` | 出力対象 | - | 条件。例 `when: account.status is locked` |
| `effect` | `canonical` | 出力対象 | - | 結果。例 `effect: disable E-SignInButton` |
| `message` | `canonical` | 出力対象 | - | 文言。例 `message: Account is locked.` |
| `messages` | `canonical` | 出力対象 | - | 文言の一覧。値があれば `message` より優先。 |
| `appliesTo` | `canonical` | 出力対象 | - | 適用先の記録。例 `appliesTo: E-Name` |
| `priority` | `canonical` | 出力対象 | - | 優先度の記録。例 `priority: high` |
| `first violation` | `canonical` | 出力対象 | - | 同一文書の Business Rule を順に判定し、最初の違反で判定を打ち切ります。 |

<div id="error-code-property"></div>

#### エラーコードの属性

| 項目 | 分類 | 出力 | 診断 | 説明 |
| --- | --- | --- | --- | --- |
| `marker` | `canonical` | 出力対象 | - | エラーコードの目印。例 `ER1` |
| `business rule` | `canonical` | 出力対象 | - | 必須。違反したルール。例 `business rule: R-EmailMustBeUnique` |
| `target` | `canonical` | 出力対象 | - | 必須。表示先。例 `target: E-EmailInput.error` |
| `message` | `canonical` | 出力対象 | - | 必須。エラーコード一覧に記載する文言。 |
| `display` | `canonical` | 出力対象 | - | 必須。表示方法。例 `display: inline` |
| `tone` | `canonical` | 出力対象 | - | 文言が示す意味。例 `tone: danger` |
| `description` | `canonical` | 出力対象 | - | 原因や対処方法などの説明。 |
<!-- markvspec-generated:reference-rules:end -->

コードは[見出しの例](sections.md#error-codes)のように `### ER1:ERR-EMAIL-ALREADY-REGISTERED Email already registered` と書きます。`ER1` がマーカー、`ERR-EMAIL-ALREADY-REGISTERED` が参照用のコードです。

<div id="小さな例"></div>

## 検索結果が空の場合のルールと、必須項目のエラーコード

```markdown markvspec-fragment section=business-rules
### R-EmptyResult Empty search result

- when: search returns no items
- effect: show E-EmptyMessage
- message: No matching results.
```

**業務ルールからエラーコードをたどる。** 英語の [History And Errors](../../../examples/showcase/history-and-errors.html) で `### R1:R-ACCOUNT-REQUIRED` の定義を探します。業務ルール表の `R1` は表示名と通知先メールアドレスを必須とします。

![業務ルール表の R1 は保存前の必須項目、R2 は保存失敗時の扱いを示す](../../assets/walkthrough/ref-business.png)

次に **Error Codes** の `ER1`（`ERR-ACCOUNT-REQUIRED`）を見ます。`business rule` が参照するのは ID の `R-ACCOUNT-REQUIRED` です。

![ER1 は R-ACCOUNT-REQUIRED を参照し、表示先は E-ValidationMessage](../../assets/walkthrough/ref-errors.png)

<div id="first-violation"></div>

## 最初の違反で判定を打ち切る

架空の灯峰天文台で、空が明るすぎる場合や保護カバーがロックされている場合よりも強風を優先して伝えるには、親の `first violation:` の先頭に風のルールを置きます。複数の操作でこの順序を共有できます。

```markdown markvspec-fragment section=business-rules
### R4:R-DomeReadiness ドームの観測可否
- first violation:
  - R-Wind
  - R-Twilight
  - R-Cover
- effect: 最初に違反したルールのコードを理由として返す。

### R5:R-Wind 強風
- when: 直近1分間の最大瞬間風速が毎秒12メートル以上。
- message: GUST

### R6:R-Twilight 空が明るすぎる
- when: 観測開始時に太陽の高度がマイナス8度より高い。
- message: GLOW

### R7:R-Cover 保護カバーがロック中
- when: センサーが保護カバーのロックを引き続き検知している。
- message: COVER
```

同一文書の個別ルールを1件以上指定します。`R5` は表示用の目印です。未定義の ID、重複、自分自身、別の判定列を指定するとエラーになります。違反がなければ通過します。違反で打ち切るのは残りの判定だけです。操作を終了する分岐には `stop` を書きます。

判定表で順序と条件を、R7 の参照元で R4 を使う[工程と受信分岐](actions.md#rule-check)を確認します。`priority` や文言の有無は順序に影響しません。値のある `messages` は重複も含めて記載順に載り、空なら `message` を使います。どちらもなければ「定義なし」でも判定はそこで打ち切れます。

`R-DomeReadiness.messages` は親自身の文言だけを指します。上の例で返すコードは `effect` に記した業務上の取り決めです。判定表から返却値や表示内容は決まりません。画面に出す文言は `display.message` で指定します。

## 名前付き判定結果

[Decisions](../../../examples/showcase/decisions.html) では `R-Field` が名前欄を必須・任意・非表示に分類します。`E-Name` と `V-Name` が同じ `${rule.field}` を参照するので、任意の場合は表示しながら必須チェックを省けます。判定に必要な値が未供給なら、サンプル表示だけで結果を確定できません。

`### R-Fields Field policy` などのルール内で、説明やメッセージの後に `#### Results` を置きます。
通常は結果ごとに名前、型、入力を指定します。

```markdown markvspec-skip reason=requires-cross-section-context
#### Results

- 会員名区分: enum(required, optional, hidden)
  - from: ${model.profile.nameCode}
- 性別区分: enum(required, optional, hidden)
  - from: ${model.profile.genderCode}
- 確認可能: boolean
  - from: A reviewer has approved the profile.
```

同じ型の先頭2件は次の一括宣言に置き換えられます。各行で入力を指定するので、順序を逆にしても対応は変わりません。

```markdown markvspec-skip reason=requires-cross-section-context
#### Results

- each: enum(required, optional, hidden)
  - 性別区分: ${model.profile.genderCode}
  - 会員名区分: ${model.profile.nameCode}
```

型は `boolean` または異なる値を2個以上持つ `enum(...)` です。名前と列挙値に使えるのは Unicode の文字・数字、ハイフン、下線です。`each` は結果名に使えません。
個別指定には `from` が1個、一括指定には名前と入力の組が1個以上必要です。

レイアウトの `visible when: ${rule.会員名区分} != hidden` と検証の `when: ${rule.会員名区分} = required` は同じ結果を参照します。要素や操作でも同じ記法です。
参照にルール ID は含めません。別ルールに同じ結果名を宣言した場合や、一括展開後の重複、未定義の `${rule.未登録}` はエラーです。
テンプレートと部分画面では、それぞれの文書内で参照先を決めます。Results 表には入力、定義ルール、定義行と使用行を表示します。
結果名と型を宣言しても、`from` が自然文なら判定は未評価です。[評価できる式](#rule-inputs)を書いて必要な入力値を渡すと、CLI で判定を確認できます。

[匿名の比較例](../../../examples/showcase/rule-results.html)

<div id="rule-inputs"></div>

## Inputs、式、対応表

[判定例](../../../examples/showcase/decisions.html) の `R-Restore` では任意の `#### Inputs` を使っています。`hasErrors: ${model.profile.errors}` のように取得済みの `model` または `entry` に名前を付け、同じルールの Results で `${input.hasErrors}` と読みます。別名を付けても入出力は発生せず、値の有効期間も延びません。

`from` は真偽値、状態名、二重引用符の文字列、整数、null、名前空間付き参照を扱います。

- 演算の優先順位は括弧、等値 `=` と不等値 `!=`、NOT、AND、OR の順です。
- 比較右辺で裸名を定数として使えるのは左辺の宣言済み列挙値に限ります。文字列は二重引用符で囲み、局所別名は右辺でも `${input.hasErrors}` と書きます。
- 式全体の構文を先に調べます。`true OR 承認者が許可した場合` は右側が自然文なので、左側が真でも未評価です。
- 構文が正しければ左から評価し、結果が決まった時点で残りの値を読みません。判定例では `profile.errors` を真偽値として宣言しています。`true OR ${model.profile.errors}` なら、その値を渡さなくても真です。宣言していない項目を使うと、式の評価とは別に参照のエラーが出ます。必要な値が未供給、型違い、未知、循環参照の場合は未評価の理由を確認します。`null` は明示した値です。
- `map:` は型付き JSON 定数ごとに1行で結果を対応付けます。[氏名欄の対応表](../manual/checks.md#業務上の判断を表示と検証で共有する)のように、`- map:` の下に一段下げて `- "0": required` と書きます。

[Decisions](../../../examples/showcase/decisions.html) の `${rule.field} = required` は、左辺の列挙型に `required` があるため評価できます。`${rule.field} = bogus` は未宣言のため未評価です。引用符で囲んでも列挙値の範囲外です。

`map` を使う場合は結果宣言に一つだけ置きます。空の表、同じ入力キーの重複、結果型にない出力値はエラーです。キーは JSON の文字列・数値・真偽値・null です。`"0"` と `0` は別の入力です。異なる入力を同じ出力に対応させることはできます。Results 表の入力欄で `from`、別名の参照先、対応表を確認します。

**CLI で業務上の判定結果を試す（任意）**　[CLI の評価](./cli.md#評価)では、画面の仕様書と、確認したい時点の値をまとめた別の JSON ファイルを `evaluate` に渡します。端末に出る結果を確認します。入力用の JSON を仕様書に貼り付ける必要はありません。

`evaluate` に `{"phase":"initial","query":"restoreInput=true","state":"editing","model":{"profile":{"errors":false}}}` を渡すと復元判定は true です。`display`（既定）や `confirm` で再評価する際に入口は読めません。状態と評価の段階（`phase`）は独立です。結果と表示条件、検証条件は同じスナップショットを読みます。

[設計書の表で規則と文言を照合する](output.md#rules)

## Error Codes

[History And Errors](../../../examples/showcase/history-and-errors.html) では、表示名と通知先の両方がそろうまで保存を許さない方針を `R-ACCOUNT-REQUIRED` に記録しています。実際に2欄の入力を調べる条件は `V-AccountSettings` に書きます。送信前の `A-SaveAccount.P1` がこの検証結果を受け取り、入力不足なら `ERR-ACCOUNT-REQUIRED` を参照し、`L-MessageArea` に `E-ValidationMessage` を表示して止まります。

[Form Submit Flow](../../../examples/showcase/form-submit-flow.html) の `ER1` はマーカー、`ERR-EMAIL-ALREADY-REGISTERED` は操作や検証から参照するコードです。`## Error Codes` の各定義には次の4項目が必須です。どれかが欠けるとエラーになります。

- `business rule: R-EmailMustBeUnique` で定義済みの業務ルールを参照します。
- `target: E-EmailInput.error` で表示先を記録します。未定義のルールや、存在しない要素・レイアウトを直接指す ID はエラーです。
- `message: This email address is already registered.` に一覧用の文言を書きます。
- `display` は `inline`、`form`、`global`、`banner`、`toast`、`dialog`、`none` のいずれかです。それ以外の値は警告です。`none` でも残りの3項目は必要です。

この例は `inline` です。[409 応答の分岐](#action-result-cases)で、このコードを `error code` に指定する位置を確認できます。[Sections の例](sections.md#error-codes)では同じコードを別のファイルで `banner` にしています。操作の `display.target` とルールの `messages` を変更したら、一覧の `target`、`display`、`message` も照合し、変更分を手で反映します。自動転記はありません。[ガイドの表示例](../manual/checks.md)も参照してください。

### 表示先の参照切れを見つける

Form Submit Flow の `## Error Codes` で `ERR-EMAIL-ALREADY-REGISTERED` の `target` だけを変えた結果です。

| `target` | 仕様書の診断 | `## Elements` との照合 |
| --- | --- | --- |
| `E-EmailInput.error` | なし | `E-EmailInput` は入力欄として定義済み |
| `E-Missing` | 未定義の表示先としてエラー | `E-Missing` の定義なし |
| `E-Missing.error` | なし | `E-Missing` の定義なし。表示先を修正する |

`.error` 付きの指定では、末尾を外した ID で入力欄の見出しを探し、次の分岐の `display.target` とも照合してください。エラーコードの診断だけでは参照切れを見逃します。

<div id="action-result-cases"></div>

<div id="操作の結果と業務ルール違反"></div>

## 応答が業務ルール違反だった場合の分岐

[入力検証と業務判断の選び方](../manual/checks.md)を確認し、サーバーの判断は [Actions の応答受信例](actions.md#receive-and-result)に沿って記述します。

操作の結果が業務ルール違反を表す場合は、`case: business-rule-violation` の下に `business rule:` を書きます。ほかの結果名で `business rule:` を使うと、標準の書き方から外れていると診断されます。

[Form Submit Flow](../../../examples/showcase/form-submit-flow.html) の処理詳細で、同じメール欄に出る2種類のエラーを追えます。

1. 送信前の `A-SubmitRequest.P1` で空欄なら `V-SubmitRequest.messages` を `E-EmailInput.error` に表示し、処理を止めます。
2. 検証を通ると次の抜粋の `P2` に進みます。`sent` は送信済みで応答待ちです。この時点ではアドレスの重複は分かりません。
3. `A-HandleSubmitResponse.P1` で `409` を受けた場合に、同じ欄に `R-EmailMustBeUnique.messages` を表示します。状態別ビューでは `idle-duplicate-email` を開きます。

```markdown markvspec-skip reason=requires-rule-error-context
## Actions

### A1:A-SubmitRequest Submit request

#### P2: Process Submit subscription
- server:
  - SubscriptionService.create()
  - params:
    - email: E-EmailInput.value
    - plan: E-PlanSelect.value
- result:
  - subscription creation request
- case: sent
  - state: submitting

### A2:A-HandleSubmitResponse Handle submit response

#### From
- submitting
#### P1: Process Handle server response
- receive:
  - response: A-SubmitRequest.P2.response
- case: business-rule-violation
  - response: 409 duplicate email
  - business rule: R-EmailMustBeUnique
  - error code: ERR-EMAIL-ALREADY-REGISTERED
  - state: idle
  - display:
    - target: E-EmailInput.error
    - message: R-EmailMustBeUnique.messages
```

<div id="validator-diagnostics-との違い"></div>

## 診断結果との違い

MarkVSpec は仕様書を解析し、記述の不足や矛盾を診断結果（Validator Diagnostics）として出力します。`## Business Rules` には、作成者が画面での判断条件を書きます。

例えば `ERR-EMAIL-ALREADY-REGISTERED` は、メールアドレスが登録済みの場合に使うコードとして `## Error Codes` に定義します。この定義から `target` が抜けていると、MarkVSpec が仕様書の不備を診断します。

<div id="注意点"></div>

## 検証・応答・業務ルールの分担

- 入力欄の必須条件、形式、範囲は[検証](validations.md)に書きます。
- 複数の入力欄を単純に比較する場合は、[検証](validations.md)の `## Cross-field Validations` に書きます。
- サーバーの応答によるエラーは[操作](actions.md)で応答を受け取る `case:` と `display` に書きます。
- 要求や応答に応じた分岐は[操作](actions.md)の `case:` に書きます。
- `## Business Rules` に診断結果を転記する必要はありません。
- 業務ルールから要素や操作を参照するときは `E-*`、`A-*` などの固定の ID を使います。
- CSS や実装上の分岐の詳細は省き、画面仕様として意味のある条件を書きます。

## 関連ページ

- [Actions](actions.md)
- [Validations](validations.md)
- [IDs](ids.md)
- [Limitations](limitations.md)
- [Account Settings](../../../examples/showcase/history-and-errors.html)
