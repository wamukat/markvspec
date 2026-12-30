# 入力エラーと業務上の判断を分ける

[申込フォーム](../../../examples/editor/form-submit-flow.html)にメールの形式チェックを加えます。送信前の入力検査で空欄や形式違いが見つかったら、送信を止めます。形式が正しくても登録済みなら、送信後の 409 応答で業務上の拒否理由を示します。どちらも同じ欄に出るので、**いつ、誰が判定できるか**で書く場所を決めます。

- **送信前**に空欄を見つけて送信を止めるには、[この申込フォームの実習](#送信前に形式を確かめる)へ進みます。
- **送信後**にサーバーが複数の欄を検査する場合は、[欄ごとに最初の違反を表示する作例](#submitted-field-checks)に進みます。
- **ツールの更新後**に検査場所の表示が変わった場合は、[旧版で省略した検査場所の移行手順](upgrade.md#validation-run-migration)を確認します。

手元の `apply.vspec.md` を使うなら、[送信と受信を加えてから空欄を検査する](response.md#白紙から作った画面に送信と受信を加える)手順へ進みます。

## 送信前の入力検査を定義する

<div id="送信前に形式を確かめる"></div>

### 空欄と形式違いで送信を止める

この実習は、冒頭で開いた申込フォームの元の見本から始めます。[白紙から作った画面](screen.md)とは項目の ID や処理が異なります。ほかの練習で変更したファイルは別に残してください。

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
- run: client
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

`run: client` は検査場所、`required` は空欄を違反とする条件です。送信を止めるには `invalid` の `stop` が必要です。`continue` が `valid` の下だけにあるか確かめます。

`.result` で判定を受け取り、`.messages` で表示文を参照します。`idle-validation-error` の図には、メール欄に「メールアドレスを入力してください。」と「メールアドレスの形式を確認してください。」の **2文とも** 出ます。この見本は検証定義に含まれるメッセージをまとめて示します。

ブラウザーで編集した場合は **Download** で保存します。ブラウザーの編集画面に出るのは初期表示だけです。保存した原文を [VS Code でプレビュー](editor.md#拡張をインストールしてプレビューを開く)し、状態別の図で `idle-validation-error` を開いて2文を照合します。

空欄なら1文目だけを出したい場合は、その優先順も `description` に明記してください。判定の実行や実際の文言の出し分けは実装側で試します。既存画面で送信後の入力検査を行う場合は、[検査場所と欄ごとの優先順を書く作例](#submitted-field-checks)を参照してください。

<details>
<summary>PDF でも文言の印刷位置を確認する場合</summary>

[編集後の原文から PDF を作り](share.md)、印刷用の入力検証表で、共通の文言は検証全体の行、個別の文言は該当する条件の行にあることを確かめます。[文言の書式と表への反映](../reference/validations.md#error-messages)も参照してください。

</details>

空欄と形式違いで送信を止める実習はここまでです。[検証の単位](#検証の単位を変える)を変える場合や、続く例で[エラーの表示先](#確認欄と画面上部を比べる)を変える場合は、元の実習稿を保存してから進みます。

形式が正しい登録済みメールが入力検査を通って送信され、409 応答で業務上の拒否理由が示される流れを確認したい場合は、[登録済みメールの作例](#登録済みメールの応答を入力欄のエラーに結び付ける)を参照してください。

<div id="入力や申込が拒否されたときの案内を決める"></div>

<div id="パスワード不一致の表示先を変える"></div>

<div id="送信前の入力検査で複数欄の不一致を表示する"></div>

<div id="確認欄と画面上部を比べる"></div>

### パスワード不一致の案内を確認欄から画面上部へ移す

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

<div id="検証の単位を変える"></div>

## 入力欄の数と組み合わせで検証を分ける

- 1項目の条件が増えたら `constraints` に並べます。[ユーザー名の例](../../../examples/editor/single-field-validation.html)では `input rule` に `min length`、`max length`、`pattern` を置き、`length: element` で長さの定義を再利用します。数値なら `min`、`max` を入力側に書き、`range: element` で参照します。範囲を再利用するには上下限の少なくとも一方が必要です。`step` だけでは範囲は決まりません。条件ごとに `when`、`message`、`error code` を付けられます。
- 複数の項目を独立に確かめる場合はそれぞれに検証 ID を付け、同じ `receive` の下に `- validation: V-EmailRules.result` のような行を検証 ID ごとに1行ずつ書きます。1件でも不合格なら止めるかを `invalid` に書きます。別の欄の不備までメール欄に表示していないか確認します。
- 組み合わせで決まる条件には `## Cross-field Validations` を使います。

### ログインの例でメールとパスワードをまとめる

[ログイン画面](../../../examples/editor/login-basic.html)では、メールとパスワードを一緒に検査します。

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

`target` は必須です。複数の欄を並べた領域 `L-…` を複合検証の対象にすると警告が出ます。比較する欄を `F-…` にまとめて指定します。

## 送信後の業務上の拒否理由を表示する

<div id="登録済みなら応答で拒否する"></div>

### 登録済みメールの応答を入力欄のエラーに結び付ける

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

## 画面の表示と入力検査を同じ判断にそろえる

<div id="業務上の判断を表示と検証で共有する"></div>

### 検証の条件と表示条件で判定結果を参照する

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

<div id="submitted-field-checks"></div>

<div id="送信後に欄ごとの最初の違反を表示する"></div>

## 送信後の入力検査で欄ごとの順序を決める

既に送信処理がある画面で、複数の欄に入力エラーを返す場合を試します。登録済みメールの例では 409 応答に業務ルールの拒否理由を結び付けました。この実習では、サーバーが受け取った値を検査し、欄ごとにどの入力エラーを先に返すかを決めます。[架空のパスワード変更の原文](../../../examples/08-contracts/password-change-checks-ja.vspec.md)を保存してください。元の検査順は[完成例のプレビュー](../../../examples/showcase/password-change-checks-ja.html)でも確認できます。

手順4までは VS Code と MarkVSpec 拡張だけで進められます。版番号だけでは対応を判断できません。原文のプレビューで **アクション詳細** に欄ごとの検査順、検証の定義に **参照元** が表示される拡張を使います。以下の25文字は想定入力です。プレビューでは値の送信や違反の判定は行いません。図には `Preview Scenarios` の固定の見本値が出るため、検査順だけを変えても同じ文言が表示されます。

1. `A-SubmitChange` の P1 が POST を送り、`sent` で P2 に進むことを確認します。P2 では、受信した値を次の順で各欄ごとに検査します。`first violation:` の下では、上から確認して最初の違反でその欄の検査を終えます。

   ```markdown markvspec-skip reason=requires-actions-context
   - validations for field: E-CurrentPassword
     - first violation:
       - V-CurrentPasswordRequiredAndLength
   - validations for field: E-NewPassword
     - first violation:
       - V-NewPasswordRequired
       - V-PasswordChanged
       - V-NewPasswordAllowedCharacters
       - V-NewPasswordCharacterKinds
       - V-NewPasswordLength
   ```

   自分の画面に書くときは、この指定を[入力を検査する工程の直下](../reference/actions.md#field-validation-order)に置き、参照する検証定義それぞれに [`run: server`](../reference/validations.md#validation-run) を書きます。`run` を省くと場所は未指定です。送信の有無と進む工程は `request:` と `case:` で確かめます。エラーの表示先も分岐で確認します。この例の `validation-error` は、現在の欄に `E-CurrentPasswordError`、新しい欄に `E-NewPasswordError` を使います。
2. 同じ25文字（`demo7` を5回繰り返した値）を両欄に入れた要求が直接届いたと考えます。現在の欄は24文字を超えるので `DEMO-CURRENT-PASSWORD-LENGTH` です。新しい欄の値は20文字を超え、現在の値と同じです。先に `V-PasswordChanged` が当たるので、`DEMO-PASSWORD-REUSED`「新しいパスワードには現在と異なる値を入力してください。」になります。ブラウザーにある入力長の制限と、サーバーに届いた値の検査をここで区別できます。
3. 原文のコピーで、新しい欄の `V-PasswordChanged` と `V-NewPasswordLength` の行だけを交換します。同じ値を想定すると、長さの違反が先に見つかり、新しい欄のエラーは `DEMO-NEW-PASSWORD-LENGTH`「新しいパスワードは10～20文字にしてください。」になります。現在の欄は引き続き `DEMO-CURRENT-PASSWORD-LENGTH` です。P1 の POST、P2 で受信する値、`validation-error` の表示先は変更前後の原文で照合します。コピーを保存します。
4. VS Code で変更前の原文を開き、コマンドパレットから **MarkVSpec: Open Preview** を実行します。次の3点を確認し、順位と候補を控えます。次に編集したコピーを開き、同じコマンドでプレビューを切り替えて比較します。

   - 各プレビューで **アクション詳細** の **A2 パスワードを変更する** に進み、**P2 入力を検査する** の **入力検査** を探します。新しい欄の2番目と5番目で、V5（`V-PasswordChanged`、`DEMO-PASSWORD-REUSED`）と V8（`V-NewPasswordLength`、`DEMO-NEW-PASSWORD-LENGTH`）を見比べます。検証は **エラーコード候補** と一緒に入れ替わり、現在の欄の並びは同じです。
   - 一覧にある両方の検証名のリンクを順に開きます。定義の **参照元** で `A2.P2` の新しい欄（`E-NewPassword`）と順位を確かめます。その参照元リンクを押すと、P2 の該当する検証に戻れます。
   - **状態ビュー** で両方の `same-overlength-password` を見比べます。変更後の文言も図に出したい場合は、別の変更としてシナリオの `E-NewPasswordError` の見本値を直し、保存してプレビューを開き直します。

<details>
<summary>任意：CLI で厳格に検証し、変更前後の HTML を保存する</summary>

[CLI を準備し](cli.md#同じ版を使う)、欄ごとの検査順と参照元を HTML に出力できる同一ビルドを変更前後で使います。コマンドを実行するフォルダーに原文を `before.vspec.md`、コピーを `after.vspec.md` として保存します。

```bash
markvspec validate before.vspec.md --fail-on-warnings &&
markvspec validate after.vspec.md --fail-on-warnings &&
markvspec export html before.vspec.md --out before &&
markvspec export html after.vspec.md --out after
```

`before/before.html` と `after/after.html` を開き、手順4と同じ箇所を照合します。`A2.P2` の2件の検証の順位とエラーコード候補を比べ、検証の定義と **参照元** のリンクをたどり、状態ビューの見本も見比べます。P1 の POST、P2 で受信する値、`validation-error` の表示先は、それぞれ出力と原文で照合します。

</details>

[操作のきっかけと結果に戻る](actions.md)・[白紙から作った画面に送信と受信を加える](response.md#白紙から作った画面に送信と受信を加える)・[送信前の入力検査に戻る](#送信前の入力検査を定義する)・[旧版で省略していた検査場所を移行する](upgrade.md#validation-run-migration)
