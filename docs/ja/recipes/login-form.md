# ログインフォーム

[Login の作例](../../../examples/showcase/login-basic.html)の **Markdown source** を先頭の `---` から最後までコピーし、VS Code で `login.vspec.md` として保存します。メールアドレスとパスワードを送信し、失敗の原因に応じてフォームの上にメッセージを出す画面です。

## 完成イメージ

入力中は `idle`、応答待ちは `authenticating` です。成功時は `SCR-HOME` に進みます。失敗時は `idle` で入力をやり直せます。

英語の作例で **mobile** のフォームを見てください。入力欄の上の **Message area** が、エラーを表示する場所です。

![入力中のフォーム。メールアドレスとパスワードの下に Sign in ボタンがある](../../assets/walkthrough/login-idle.png)

<div id="dsl"></div>

<div id="ここを見る"></div>

## 送信先とメッセージを変える

1. `E-SignInButton` から `A-SubmitLogin` をたどります。`P1` は `V-LoginForm.result` を受け取り、入力漏れなら送信を止めます。
2. 入力が有効なら `P2` に進みます。次の抜粋は変更前の `POST /login` です。送信先を `/sign-in` にするには、`request` の `path` だけを変えます。画面を開く URL は冒頭の `route: /login` のままにします。項目名を変える場合は `params` の参照もそろえます。

```markdown markvspec-skip reason=requires-actions-context
- request:
  - method: POST
  - path: /login
  - params:
    - email: E-EmailInput.value
    - password: E-PasswordInput.value
    - rememberMe: E-RememberMe.value
```

3. `A-HandleLoginResponse` の `success`（200）で `navigate: SCR-HOME` を `navigate: SCR-DASHBOARD` に変更します。
4. `failure`（401）の `display` が指す `E-AuthErrorBanner` を `## Elements` で探します。`text` を「Check your email and password, then try again.」に変更し、保存します。

## 確認方法

編集したファイルで `MarkVSpec: Open Preview` を実行します。プレビューはログイン要求を送信しません。エラー文が変わっていても、送信先や成功時の遷移先が元のままの可能性があります。まず **Action Details** で次の3か所を確認します。

| 処理 | 確認する値 |
| --- | --- |
| `A-SubmitLogin` の `P2` | メソッドは `POST`、パスは `/sign-in`。`/login` なら送信先が変更されていません。 |
| `A-HandleLoginResponse` の `success` | 200 の遷移先が `SCR-DASHBOARD`。`SCR-HOME` が残っていたらこの分岐の `navigate` を直します。 |
| 同じ処理の `failure` | 401 で `idle` に戻り、`L-MessageArea` に `E-AuthErrorBanner` を表示します。 |

次に **State Views** の **mobile → idle** で次のシナリオを比較し、各表示の **Display Content Spec** で文言を確認します。

- `idle-validation-error` は入力漏れ。`E-ValidationMessage` を確認します。
- `idle-request-error` は送信失敗。`E-RequestErrorBanner` を確認します。
- `idle-auth-error` は認証失敗。変更した `E-AuthErrorBanner` の文言がここに出ます。

ワイヤーフレームに「Message area」とだけ出る場合も、**Display Content Spec** の次の行で変更を確認できます。

![文言変更後の E-AuthErrorBanner に再入力を促すメッセージが表示される](../../assets/walkthrough/login-retry.png)

## よくある間違い

`sent` は送信が済んだ段階です。認証結果は `A-SubmitLogin.P2.response` で受け取ります。単独の入力欄に出すエラーは[単項目検証の作例](../../../examples/showcase/single-field-validation.html)を参照してください。アカウントの利用制限などの業務判断は `## Business Rules` に分けます。

## 詳細

- [要素リファレンス](../reference/elements.md)
- [アクションガイド](../guide/actions.md)
- [バリデーションガイド](../guide/validation.md)
- [バリデーションリファレンス](../reference/validations.md)
- [アクションリファレンス](../reference/actions.md)
- [ビジネスルールリファレンス](../reference/rules.md)
