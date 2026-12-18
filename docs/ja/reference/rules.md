# Business Rules

<!-- markvspec-coverage:reference.page.rules -->

`## Business Rules` に、権限、在庫、契約状態などで決まる業務上の判断を記述します。必須入力や形式、項目同士の単純な比較は[入力検証](validations.md)に書きます。

- **同じ判定を複数の場所で使う**　[名前付き判定結果](#名前付き判定結果)と[入力・対応表](#inputs式対応表)を参照します。
- **サーバーが判断する**　[応答ケース](#action-result-cases)からルールを参照します。画面の利用者に出すエラーと[仕様書の診断](#validator-diagnostics-との違い)は別です。

[Decisions](../../../examples/showcase/decisions.html) では `R-Field` が名前欄を必須・任意・非表示に分類します。`E-Name` と `V-Name` が同じ `${rule.field}` を参照するので、任意の場合は表示しながら必須チェックを省けます。判定に必要な値が未供給なら、サンプル表示だけで結果を確定できません。

## 書ける構文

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

### Rule Heading

Rule は `### R-* Name` の形で宣言します。

```markdown markvspec-fragment section=business-rules
### R-PasswordPolicy Password policy
```

### Common Properties

静的 HTML では Business Rules のルール本文で `appliesTo`、`priority`、`when`、`effect` を確認できます。[PDF の属性表](../start/export.md)にも同じ4項目が載ります。これらは説明用で、優先順に処理を実行したり、入力欄を無効にしたりしません。プレビューの「ルール内容」は `description` があるとその説明を優先し、有効な文言はメッセージ欄に表示します。

<!-- markvspec-generated:reference-rules:start -->
<!-- Generated from packages/core/src/grammar-definition.ts. Edit the definition and run npm run docs:reference. -->

#### Business Rule property

| Item | 分類 | 出力 | 診断 | 説明 |
| --- | --- | --- | --- | --- |
| `marker` | `canonical` | 出力対象 | - | Business Rule property。 |
| `description` | `canonical` | 出力対象 | - | Business Rule property。 |
| `when` | `canonical` | 出力対象 | - | 条件。例 `when: account.status is locked` |
| `effect` | `canonical` | 出力対象 | - | 結果。例 `effect: disable E-SignInButton` |
| `message` | `canonical` | 出力対象 | - | 文言。例 `message: Account is locked.` |
| `messages` | `canonical` | 出力対象 | - | 文言の一覧。値があれば `message` より優先。 |
| `appliesTo` | `canonical` | 出力対象 | - | 適用先の記録。例 `appliesTo: E-Name` |
| `priority` | `canonical` | 出力対象 | - | 優先度の記録。例 `priority: high` |

#### Error Code property

| Item | 分類 | 出力 | 診断 | 説明 |
| --- | --- | --- | --- | --- |
| `marker` | `canonical` | 出力対象 | - | Error Code property。 |
| `business rule` | `canonical` | 出力対象 | - | Error Code property。 |
| `target` | `canonical` | 出力対象 | - | Error Code property。 |
| `message` | `canonical` | 出力対象 | - | Error Code property。 |
| `display` | `canonical` | 出力対象 | - | Error Code property。 |
| `tone` | `canonical` | 出力対象 | - | Error Code property。 |
| `description` | `canonical` | 出力対象 | - | Error Code property。 |
<!-- markvspec-generated:reference-rules:end -->

## 小さな例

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

## 名前付き判定結果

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

Layout の `visible when: ${rule.会員名区分} != hidden` と Validations の `when: ${rule.会員名区分} = required` は同じ結果を参照します。Elements と Actions でも同じ記法です。
参照にルール ID は含めません。別ルールに同じ結果名を宣言した場合や、一括展開後の重複、未定義の `${rule.未登録}` はエラーです。
Template・Partial はそれぞれの文書内で解決します。Results 表には入力、定義ルール、定義行と使用行を表示します。
この宣言だけでは判定を算出しません。自然文はそのまま残り、未算出は未評価として表示されます。

[匿名の比較例](../../../examples/showcase/rule-results.html)

## Inputs、式、対応表

[判定例](../../../examples/showcase/decisions.html) の `#### Inputs` は任意です。`hasErrors: ${model.profile.errors}` のように取得済みの model または entry に名前を付け、同じルールの Results で `${input.hasErrors}` と読みます。別名による I/O や有効期間の延長はありません。

`from` は真偽値、状態名、二重引用符の文字列、整数、null、名前空間付き参照を扱います。括弧、等値 `=` と不等値 `!=`、NOT、AND、OR の順です。比較右辺で裸名を定数として使えるのは左辺の宣言済み列挙値に限ります。文字列は二重引用符で囲み、局所別名は右辺でも `${input.hasErrors}` と書きます。左から短絡評価し、型違い、未供給、未知の値、循環、自然文は必要になった時点で未評価理由を返します。null は明示値です。`map:` は型付き JSON 定数ごとに1行で結果を対応付けます。例は `"0": required` です。

`evaluate` に `{"phase":"initial","query":"restoreInput=true","state":"editing","model":{"profile":{"errors":false}}}` を渡すと復元判定は true です。display（既定）や confirm で再評価する際に入口は読めません。状態と phase は独立です。結果と表示条件、検証条件は同じスナップショットを読みます。

[Decisions](../../../examples/showcase/decisions.html) の `${rule.field} = required` は、左辺の列挙型に `required` があるため評価できます。`${rule.field} = bogus` は未宣言のため未評価です。引用符で囲んでも列挙値の範囲外です。

`map` を使う場合は結果宣言に一つだけ置きます。空の表、同じ入力キーの重複、結果型にない出力値はエラーです。キーは JSON の文字列・数値・真偽値・null です。`"0"` と `0` は別の入力です。異なる入力を同じ出力に対応させることはできます。Results 表の入力欄で `from`、別名の参照先、対応表を確認します。

[設計書の表で規則と文言を照合する](output.md#rules)

## Error Codes

[Form Submit Flow](../../../examples/showcase/form-submit-flow.html) の `ER1` はマーカー、`ERR-EMAIL-ALREADY-REGISTERED` は操作や検証から参照するコードです。`## Error Codes` の各定義には次の4項目が必須です。どれかが欠けるとエラーになります。

- `business rule: R-EmailMustBeUnique` で定義済みの業務ルールを参照します。
- `target: E-EmailInput.error` で表示先を記録します。未定義のルールや、存在しない要素・レイアウトを直接指す ID はエラーです。
- `message: This email address is already registered.` に一覧用の文言を書きます。
- `display` は `inline`、`form`、`global`、`banner`、`toast`、`dialog`、`none` のいずれかです。それ以外の値は警告です。`none` でも残りの3項目は必要です。

この例は `inline` です。[Sections の例](sections.md#error-codes)では同じコードを別のファイルで `banner` にしています。操作の `display.target` とルールの `messages` を変更したら、一覧の `target`、`display`、`message` も照合し、変更分を手で反映します。自動転記はありません。[ガイドの表示例](../guide/actions.md)も参照してください。

## Action Result Cases

[入力検証と業務判断の選び方](../guide/validation.md)を確認し、サーバーの判断は [Actions の応答受信例](actions.md#receive-and-result)に沿って記述します。

action result が business rule 違反を表す場合は、`business rule:` を
`case: business-rule-violation` の下に書きます。その他の case 名で
`business rule:` を使うと non-canonical として報告されます。

```markdown markvspec-skip reason=requires-rule-error-context
## Actions

### A-Submit Submit

#### P1: Process Submit request
- case: business-rule-violation
    - business rule: R-EmailMustBeUnique
    - error code: ERR-EMAIL-ALREADY-REGISTERED
    - display:
      - target: E-EmailInput.error
      - message: R-EmailMustBeUnique.messages
```

## Validator Diagnostics との違い

Validator Diagnostics は parser / validator が source の不足や矛盾を見つけて出す tool output です。`## Business Rules` は author が画面仕様として書く判断条件です。

## 注意点

- field の必須、format、range は [Validations](validations.md) に書きます。
- 単純な複数 field の比較は、`## Cross-field Validations` として [Validations](validations.md) に書きます。
- server response による error は [Actions](actions.md) の response `case:` と `display` に書きます。
- action の request/response 分岐は [Actions](actions.md) の `case:` に書きます。
- `## Business Rules` は人が読む仕様です。Validator Diagnostics の出力先ではありません。
- rule から element や action を参照するときは `E-*`、`A-*` などの stable ID を使います。
- CSS や implementation branch の詳細ではなく、画面仕様として意味のある条件を書きます。

## 関連ページ

- [Actions](actions.md)
- [Validations](validations.md)
- [IDs](ids.md)
- [Limitations](limitations.md)
- [Account Settings](../../../examples/showcase/history-and-errors.html)
