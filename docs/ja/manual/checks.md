# 入力エラーと業務上の判断を分ける

[申込フォーム](../../../examples/editor/form-submit-flow.html)にメールの形式チェックを加えます。空欄と形式違いなら送信を止め、形式が正しくても登録済みなら送信後に理由を示します。どちらも同じ欄に出るので、**いつ、誰が判定できるか**で書く場所を決めます。

手元の `apply.vspec.md` を使うなら、[送信と受信を加えてから空欄を検査する](response.md#白紙から作った画面に送信と受信を加える)手順へ進みます。

この実習はブラウザーで開いた元の見本から始めます。[白紙から作った画面](screen.md)とは項目の ID や処理が異なります。ほかの練習で変更したファイルは別に残してください。

## 送信前に形式を確かめる

`E-EmailInput` の `label: Email` の下に次の3行を加えます。入力欄の種類と、入力時に期待する形式を示します。

```markdown markvspec-skip reason=requires-cross-section-context
- type: email
- input rule:
  - type: email
```

`## Field Validations` にある定義を次の内容に置き換えます。ID を残すと、既存の操作から同じ検証を参照できます。

```markdown markvspec-skip reason=requires-cross-section-context
### V1:V-SubmitRequest Required subscription email

- target: E-EmailInput
- constraints:
  - required:
    - message: メールアドレスを入力してください。
  - email:
    - message: メールアドレスの形式を確認してください。
```

`A-SubmitRequest` の P1 で `invalid` と `valid` の説明を更新します。P1 全体は次の形です。P2 は残します。

```markdown markvspec-skip reason=requires-cross-section-context
#### P1: Process Check validation

- receive:
  - validation: V-SubmitRequest.result
- case: invalid
  - description: メール未入力または形式不正
  - display:
    - target: E-EmailInput.error
    - message: V-SubmitRequest.messages
  - stop
- case: valid
  - description: メール入力済みで形式も正しい
  - continue
```

`required` は何を検査するかの指定です。空欄で送信を止めるのは `invalid` の `stop` です。`continue` が `valid` の下だけにあるか確かめます。

ブラウザーで編集した場合は **Download** で保存します。ブラウザーの編集画面に出るのは初期表示だけです。保存した原文を [VS Code でプレビュー](editor.md#拡張をインストールしてプレビューを開く)し、状態別の図で `idle-validation-error` を探します。

`.result` で判定を受け取り、`.messages` で表示文を参照します。`idle-validation-error` の見本ではメール欄に **2文とも** 出ます。この見本は契約に含まれるメッセージをまとめて示します。空欄なら1文目だけを出したい場合は、その優先順も `description` に明記してください。判定の実行や実際の文言の出し分けは実装側で試します。

<details>
<summary>PDF でも文言の印刷位置を確認する場合</summary>

[編集後の原文から PDF を作り](share.md)、印刷用の入力検証表で、共通の文言は検証全体の行、個別の文言は該当する条件の行にあることを確かめます。[文言の書式と表への反映](../reference/validations.md#error-messages)も参照してください。

</details>

## 検証の単位を変える

- 1項目の条件が増えたら `constraints` に並べます。[ユーザー名の例](../../../examples/editor/single-field-validation.html)では `input rule` に `min length`、`max length`、`pattern` を置き、`length: element` で長さの定義を再利用します。数値なら `min`、`max` を入力側に書き、`range: element` で参照します。条件ごとに `when`、`message`、`error code` を付けられます。
- 複数の項目を独立に確かめる場合はそれぞれに検証 ID を付け、同じ `receive` の下に `- validation: V-EmailRules.result` のような行を検証 ID ごとに1行ずつ書きます。1件でも不合格なら止めるかを `invalid` に書きます。別の欄の不備までメール欄に表示していないか確認します。
- 組み合わせで決まる条件には `## Cross-field Validations` を使います。下は[ログイン画面](../../../examples/editor/login-basic.html)で2項目をまとめる例です。

```markdown markvspec-skip reason=requires-cross-section-context
## Form Groups

### F-LoginForm ログイン情報

- marker: F1
- fields: E-EmailInput, E-PasswordInput
- submit: A-SubmitLogin
```

```markdown markvspec-skip reason=requires-cross-section-context
## Cross-field Validations

### V-LoginForm ログインに必要な項目

- marker: V1
- target: F-LoginForm
- inputs:
  - E-EmailInput
  - E-PasswordInput
- check: メールとパスワードの両方が入力済み
- message: メールとパスワードを入力してください。
```

`fields` はグループの構成、`inputs` はその検証が読む項目です。どちらにも要素 ID を使います。`submit` は送信操作との対応を示します。ボタンの `action` も照合します。表示先には[実際の領域か入力欄](actions.md)を選びます。

`target` は必須です。複数の欄を並べた領域 `L-…` を複合検証の対象にすると警告が出ます。比較する欄を `F-…` にまとめて指定します。`range: element` に警告が出たら、入力欄の `min`、`max` を確認してください。どちらか一方があれば範囲が決まります。`step` だけでは決まりません。

## 確認欄と画面上部を比べる

パスワードを2回入力してもらう画面で、一致しないときの案内を確認欄の下から画面上部へ移します。申込フォームはそのまま残し、次の原文を別の `password.vspec.md` に保存して[プレビュー](editor.md)を開きます。

<details>
<summary>パスワード変更画面の原文を開く</summary>

```markdown markvspec
---
id: SCR-PASSWORD
type: screen
title: Change password
locale: en
---

# SCR-PASSWORD Change password

## States

- idle*
- saved

## Layout: mobile

### L1:L-Page Change password

- stack

#### Items

- E-Notice
- "Password": E-PasswordInput
- "Confirm password": E-PasswordConfirmInput
- E-Save

## Elements

### 1:E-Notice Text

- value: Enter a new password.

### 2:E-PasswordInput Input

- label: Password

### 3:E-PasswordConfirmInput Input

- label: Confirm password

### 4:E-Save Button

- label: Save
- action: A-Save

## Form Groups

### F-PasswordForm Passwords

- marker: F1
- fields: E-PasswordInput, E-PasswordConfirmInput
- submit: A-Save

## Actions

### A1:A-Save Save

#### From
- idle

#### P1: Process Compare passwords
- receive:
  - validation: V-PasswordMatches.result
- case: invalid
  - display:
    - target: E-PasswordConfirmInput.error
    - message: V-PasswordMatches.messages
  - stop
- case: valid
  - state: saved

## Preview Scenarios

### mismatch

- state: idle
- cases:
  - A-Save.P1.invalid

## Cross-field Validations

### V-PasswordMatches Match passwords

- marker: V1
- target: F-PasswordForm
- inputs:
  - E-PasswordInput
  - E-PasswordConfirmInput
- check: passwords match
- message: Passwords do not match.
```

</details>

まず `mismatch` の図で **Confirm password** のすぐ下を見てください。`A-Save` の P1 は `invalid` で `V-PasswordMatches.messages` を `E-PasswordConfirmInput.error` に出し、`stop` で処理を止めます。

![変更前は確認欄と Save の間に Passwords do not match. が出る。](../../assets/manual-editing/password-field.png)

次に P1 の `invalid` にある `display` の下だけを `- target: E-Notice` に変えます。同じ `mismatch` を開くと、画面上部の **Enter a new password.** がエラーの文に置き換わります。確認欄の下には残りません。

![変更後は最初の Password の上に Passwords do not match. が出る。](../../assets/manual-editing/password-top.png)

検証の対象はどちらも `V-PasswordMatches` の `target: F-PasswordForm` です。`inputs` の2項目、比較条件、文言は変わりません。[ログインの例](examples.md#送信前と応答待ちを見分ける)では、同じように2項目を検査し、表示には領域と要素を使います。

## 登録済みなら応答で拒否する

申込フォームの末尾で `R-EmailMustBeUnique` を探してください。`## Business Rules` の `description` はメールアドレスの重複を認めない方針、`messages` は利用者に示す理由です。応答処理にはその ID を書きます。

```markdown markvspec-skip reason=requires-cross-section-context
- case: business-rule-violation
  - response: 409 duplicate email
  - business rule: R-EmailMustBeUnique
  - error code: ERR-EMAIL-ALREADY-REGISTERED
  - state: idle
  - display:
    - target: E-EmailInput.error
    - message: R-EmailMustBeUnique.messages
```

`## Error Codes` の `ER1:ERR-EMAIL-ALREADY-REGISTERED` まで進み、`business rule`、`target`、`message`、`display: inline` を照合します。コードごとにこの4項目が必須です。`display` には `inline`、`form`、`global`、`banner`、`toast`、`dialog`、`none` のいずれかを指定します。

エラー一覧の文言はこの例では直接書いてあります。翻訳する場合はルールと一覧を両方直し、`idle-duplicate-email` に新しい文言が出るか確認します。

最後に「形式は正しいが登録済み」の1件を追います。P1 の `valid` から P2 に進み、409 で初めてメール欄に拒否理由が出れば意図どおりです。一般エラーの条件から 409 が除かれていることも[送信と応答](response.md)で確認します。

ルールに適用先や優先度を記録するには [Business Rules の属性](../reference/rules.md)を使います。優先度の記録だけで、重なった応答条件の一方が選ばれることはありません。

## 業務上の判断を表示と検証で共有する

[氏名欄の表示を決める例](../../../examples/editor/decisions.html)では、応答のコードから「必須・任意・非表示」のいずれかを選びます。`## Business Rules` に名前付きの結果を置きます。

```markdown markvspec-skip reason=requires-cross-section-context
### R-Field Name policy

#### Results

- field: enum(required, optional, hidden)
  - from: ${model.profile.code}
  - map:
    - "0": required
    - "1": optional
    - "2": hidden
    - "3": hidden
```

これで欄には `visible when: ${rule.field} != hidden`、`## Validations` 内の `V-Name` には `when: confirm AND ${rule.field} = required` と書けます。確認状態であっても、任意なら必須検証を省けます。

- 結果名は画面内で重複させません。二択なら `boolean`、区分なら異なる値を2つ以上並べた `enum(...)` を使います。`map` の左側では文字列 `"0"` と整数 `0` を区別します。
- 長い参照は同じルール内の `#### Inputs` で `- code: ${model.profile.code}` と名付け、`from: ${input.code}` で使えます。[複数の欄に同じ区分を使う例](../../../examples/editor/rule-results.html)の `each` は結果名ごとに入力を列挙します。
- 比較には `=`、`!=`、組み合わせには `AND`、`OR`、`NOT` と丸括弧を使えます。人が読む自由文だけで判断する場合、機械評価では結果を確定できないことがあります。

文字列の比較では `"required"` のように二重引用符で囲みます。`${rule.field} = required` で引用符を省けるのは、左辺の列挙型にその候補があるためです。未登録の候補や `map` にない入力で判定できない場合は、偽と決めずに評価結果の理由を確認します。

<details>
<summary>CLI で入力を変えて検証条件を確かめる場合</summary>

[CLI を準備](share.md)してから、例の原文を `decisions.vspec.md` として保存し、次を `rule.json` に保存します。

```json
{"query":"","state":"confirm","model":{"profile":{"code":"0","errors":false,"number":"17","mail":false,"social":false,"failed":false}}}
```

```bash
markvspec evaluate decisions.vspec.md rule.json
```

`results.field.value` は `required`、`validations.V-Name.value` は `true` です。後者は検証を**行う条件**が成立したことを示します。氏名が正しいかはここでは分かりません。`"0"` を `"2"` に変えると `hidden` になり、検証条件も偽になります。別の結果 `restore` に `Expired entry` が出たら、[入口の値を使える時点](load.md)を確認してください。

</details>
