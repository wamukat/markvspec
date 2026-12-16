# ログインフォーム

ログイン画面を書くときの最小パターンです。入力フィールド、送信ボタン、送信リクエスト、成功時の遷移、失敗時のメッセージを1つの画面仕様にまとめます。

## 完成イメージ

- `idle`: email、password、Sign in ボタン。
- `submitting`: 送信中の状態。
- `auth-error`: 認証エラーメッセージ。
- `required` などの入力メタデータは入力要素に書く。
- 明示的なエラーメッセージが必要な検証は `## Field Validations` に書く。
- locked account などの業務判断は `## Business Rules` に分ける。

[Login example をプレビューで見る](../../../examples/showcase/login-basic.html)

## DSL

```markdown markvspec-skip reason=requires-validation-context
## States

- idle*
- submitting
- auth-error

## Layout: mobile

### L-Page Login page

- stack
- gap: md

#### Items

- E-EmailInput
- E-PasswordInput
- E-SignInButton
- L-MessageArea

### L-MessageArea Message area

- stack
- gap: sm

## Elements

### E-EmailInput Input

- label: Email
- required

### E-PasswordInput Input

- label: Password
- type: password
- required

### E-SignInButton Button

- label: Sign in
- variant: primary
- action: A-SubmitLogin

### E-AuthError Banner

- tone: danger
- text: Sign-in failed. Please try again.

## Actions

### A-SubmitLogin Submit login

#### From
- idle
- auth-error
#### P1: Process Send login request
- request:
    - POST /login
    - params:
      - email: E-EmailInput.value
      - password: E-PasswordInput.value
- case: sent
    - state: submitting

### A-HandleLoginResponse Handle login response

#### From
- submitting
#### P1: Process Apply login response
- receive:
    - response: A-SubmitLogin.P1.response
- case: success
    - navigate: SCR-DASHBOARD
- case: failure
    - state: auth-error
    - display:
      - target: L-MessageArea
      - element: E-AuthError
```

## ここを見る

- ボタンが何を起こすか: `E-SignInButton` の `action`。
- 入力フィールドのメタデータ: `E-EmailInput` / `E-PasswordInput` の `required`。
- 送信先: `request:` の下に書く `POST /login`。
- 送信する値: `params`。
- 成功時: `case: success`。
- 失敗時: `case: failure`。
- 失敗時は `display.target` の領域に `display.element` で指定したバナーを表示します。

## よくある間違い

- `action: submit` だけで終わらせる。
- required や format を文章だけで説明する。
- 明示的なエラーメッセージが必要な検証を `## Field Validations` に書かない。
- 単なる required を `## Business Rules` に置く。
- success / failure を文章だけで説明する。
- CSS class やボタン色を書く。
- API の内部仕様を書きすぎる。

## 詳細

- [アクションガイド](../guide/actions.md)
- [バリデーションガイド](../guide/validation.md)
- [バリデーションリファレンス](../reference/validations.md)
- [アクションリファレンス](../reference/actions.md)
- [ビジネスルールリファレンス](../reference/rules.md)
