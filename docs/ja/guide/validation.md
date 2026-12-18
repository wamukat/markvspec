# バリデーション

送信前に空欄を見つければ、不要な認証リクエストを防げます。入力がそろっていてもログインできるとは限りません。アカウントの利用可否はサーバーの応答で確認します。

[Login](../../../examples/showcase/login-basic.html) で、メールアドレスかパスワードが空のとき、どこに何を表示するか確認します。

## 入力漏れのメッセージを確認する

1. `## Cross-field Validations` の `V-LoginForm` は、両方の入力がそろっているか確認します。
2. [送信操作](./actions.md)の `A-SubmitLogin.P1.invalid` は、`L-MessageArea` に `E-ValidationMessage` を表示して送信を止めます。
3. **State Views** の `idle-validation-error` の **Display Content Spec** を見てください。ワイヤーフレームに「Message area」とだけ出る場合も、ここで文言を確認できます。表示する文言は要素の「Enter both email and password.」です。検証定義の `message`「Email and password are required.」とは異なります。

英語の作例の **Check validation** で `invalid` をたどると、表示先と、送信前に処理を止める指示が分かります。次の表の行で、利用者に見せるメッセージを照合します。

![入力漏れなら L-MessageArea に E-ValidationMessage を表示し、処理を停止](../../assets/walkthrough/login-invalid.png)

![E-ValidationMessage の表示内容は Enter both email and password.](../../assets/walkthrough/login-missing.png)

プレビューでは[シナリオ](./scenarios.md)で結果を指定しています。フォームへの入力を実際に検査するにはアプリ側の実装が必要です。

<div id="6つに分ける"></div>

## 条件を書く場所を選ぶ

| 種類 | 例 | 書く場所 |
| --- | --- | --- |
| クライアント単項目チェック | 必須、email形式、文字数、数値範囲 | `## Field Validations` |
| 入力欄のメタデータ | 種類、入力例、最小値・最大値、HTML の入力制約のヒント | `## Elements` の入力 |
| クライアント複合項目チェック | password確認、開始日 <= 終了日 | `## Cross-field Validations` |
| 送信前の判断 | 送信前のプラン制約、画面単位の条件判定 | `## Business Rules` または送信前のアクション |
| サーバ単項目チェック | email重複、商品コード不存在 | `## Actions` の応答ケースと対象フィールド |
| サーバ複合項目チェック | 在庫不足、権限不足、契約状態による不可 | `## Actions` の応答ケースと `## Business Rules` |

Business Rule は、入力形式そのものや単純なフィールド比較ではなく、画面や業務の判断条件を表します。

## クライアント単項目チェック

入力自体に閉じる条件は `## Field Validations` に書きます。入力欄側にはラベル、種類、入力例、最小値・最大値など、表示や入力に関する情報だけを置きます。

```markdown markvspec-fragment section=screen
## Elements

### E-EmailInput Input

- label: Email
- type: email
- placeholder: user@example.com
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

プレビューやレビューでは、入力欄のメタデータと検証ルールが別々に読めます。[フォーム送信の例](../../../examples/showcase/form-submit-flow.html)で `## Field Validations` を `## Validation` と略すと、検証定義として読み取られず、`V-SubmitRequest` への参照が切れます。見出しに警告がなくても、送信操作の `receive` と定義の ID を照合してください。

## クライアント複合項目チェック

パスワードと確認用の入力欄を `E-PasswordInput` と `E-PasswordConfirmInput` として定義し、次のようにまとめます。`## Form Groups` は `## Elements` の後、`## Cross-field Validations` は `## Actions` より後に置きます。`V1` は設計書で検証を示すマーカーです。

```markdown markvspec-skip reason=requires-validation-context
## Form Groups

### F-PasswordForm Password form

- fields:
  - E-PasswordInput
  - E-PasswordConfirmInput

## Cross-field Validations

### V1:V-PasswordMatches Password matches

- target: F-PasswordForm
- inputs:
  - E-PasswordInput
  - E-PasswordConfirmInput
- check: E-PasswordInput.value equals E-PasswordConfirmInput.value
- message: Password confirmation does not match.
```

`target: F-PasswordForm` は検証対象、`inputs` は比較する2つの入力欄です。表示先は送信操作の処理で決めます。次は `## Actions` の送信操作から、送信前の判定を抜き出した例です。`valid` の後に送信処理を置きます。

```markdown markvspec-skip reason=requires-actions-context
#### P1: Process Check password
- receive:
  - validation: V-PasswordMatches.result
- case: invalid
  - display:
    - target: E-PasswordConfirmInput.error
    - message: V-PasswordMatches.messages
  - stop
- case: valid
  - continue
```

不一致なら確認欄の下に「Password confirmation does not match.」を表示し、送信を止めます。フォーム上部に出すには、上部に配置した `Text` 要素を `E-FormMessage` として、`invalid` の `display.target` だけを `E-FormMessage` に変えます。検証対象も文言の参照先も変わりません。

入力欄のまとめ方は [Form Groups](../reference/sections.md#form-groups)、検証する対象と警告は [Validations](../reference/validations.md#targets) で確認できます。

<div id="conditional-pair"></div>

### 開始日を入力したときだけ終了日を求める

開始日が空なら、終了日も空のままで構いません。開始日だけを入力した場合は「終了日を入力してください」と伝えます。開始日と終了日の入力欄を `E-Start` と `E-End` として定義した画面に、次の2節を追加します。

```markdown markvspec-skip reason=requires-validation-context
## Form Groups

### F-Dates Date range

- fields:
  - E-Start
  - E-End

## Cross-field Validations

### V-EndDate End date required

- target: F-Dates
- inputs:
  - E-Start
  - E-End
- when: E-Start.value is present
- check: E-End.value is present
- message: 終了日を入力してください。
```

設計書の検証一覧で `V-EndDate` を探します。`target` はグループ、`inputs` は参照する2項目です。検査する条件は `when`、満たすべき条件は `check` です。プレビューでは検査の仕様を読み取れます。入力に応じた動作は実際のアプリで確認します。

## サーバ単項目チェック

サーバーに送って初めて分かるフィールドエラーは、リクエストの応答ケースとして書きます。

[フォーム送信の例](./actions.md)では、メールの重複を応答処理の `409` で判定します。
次は該当するケースと業務ルールの抜粋です。

```markdown markvspec-skip reason=requires-validation-context
- case: business-rule-violation
  - response: 409 duplicate email
  - business rule: R-EmailMustBeUnique
  - error code: ERR-EMAIL-ALREADY-REGISTERED
  - state: idle
  - display:
    - target: E-EmailInput.error
    - message: R-EmailMustBeUnique.messages

## Business Rules

### R1:R-EmailMustBeUnique Email must be unique

- description: Subscription email must not already be registered.
- messages:
  - This email address is already registered.
```

一覧に同じエラーを載せる場合は [Error Codes の必須項目](../reference/rules.md#error-codes)を確認します。

`display.message` に本文を直接書くと警告が出ます。入力検証で必須エラーを出す場合は、
同じ `E-EmailInput.error` に `V-SubmitRequest.messages` を指定します。

## サーバ複合項目チェック

在庫、権限、契約状態、予約枠の空きなど、複数条件で決まるものは応答ケースとビジネスルールを対応させます。

```markdown markvspec-skip reason=requires-rule-error-context
## Actions

### A-HandleExportResponse Handle export response

#### P1: Process Check export result
- receive:
  - response: A-ExportPdf.P1.response
- case: business-rule-violation
  - response: 403 export not available
  - business rule: R-PlanAllowsExport
  - state: export-error
  - display:
    - target: E-ExportMessage
    - message: R-PlanAllowsExport.messages

## Business Rules

### R2:R-PlanAllowsExport Plan allows export

- description: The current plan must allow PDF export.
- messages:
  - Your current plan cannot export PDF.
```

Business Rule は「なぜ不可なのか」を説明し、アクションのケースは「その結果、画面で何が起きるか」を書きます。

## エラー表示を書く

バリデーションは判定だけでは不十分です。ユーザーに見える表示先も書きます。

- 入力欄の直下に出す: `target: E-EmailInput.error`
- フォーム全体に出す: `E-FormMessage`
- アクション結果として出す: `display` で target と message を指定する
- エラー状態を持つ: `state: input-error` や `state: submit-error`

独立した表示用要素が必要なら、`tone: danger` の `Text` や `Paragraph` として `## Elements` に置きます。

<div id="080-で表示と必須チェックをそろえる"></div>

## 表示と必須チェックに同じ判定を使う

[Decisions](../../../examples/showcase/decisions.html) の `R-Field` は `#### Results` の `field` に、`from: ${model.profile.code}` と `map` で区分を定義します。`E-Name` の `visible when: ${rule.field} != hidden` と `V-Name` の `when: confirm AND ${rule.field} = required` を比較してください。

| code | field | 名前欄 | confirm で必須チェック |
| --- | --- | --- | --- |
| `"0"` | required | 表示 | 実行 |
| `"1"` | optional | 表示 | 省略 |
| `"2"`、`"3"` | hidden | 非表示 | 省略 |

ここでの `optional` はこの画面が付けた列挙値です。値が未供給なら判定できません。非表示と決めつけず、プレビューで理由を確認します。

同じ作例の `R-Restore` は `#### Inputs` に `hasErrors: ${model.profile.errors}` と書き、同じルールの Results で `${input.hasErrors}` と読みます。説明は自然文で残し、評価する条件は式で示します。[判定の仕様](../reference/rules.md)・[検証条件](../reference/validations.md)

## 迷ったとき

- 1つのフィールドだけで判定できるなら `## Field Validations`。
- 複数フィールドを比較するなら `## Cross-field Validations`。
- 業務条件を見るなら `## Business Rules`。
- サーバー応答で決まるなら `## Actions` の `case:`。
- ユーザーに何を見せるかは `display` とエラー要素で書く。
- レビューでエラーケースをプレビューしたいなら、該当する `case:` を指す [シナリオ](./scenarios.md) を追加する。

## 次に読むもの

- [要素](./elements.md)
- [アクション](./actions.md)
- [シナリオ](./scenarios.md)
- [ビジネスルール](../reference/rules.md)
- [バリデーションリファレンス](../reference/validations.md)
- [Single Field Validation](../../../examples/showcase/single-field-validation.html)
- [Login](../../../examples/showcase/login-basic.html)
