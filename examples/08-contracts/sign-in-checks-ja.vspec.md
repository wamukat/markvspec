---
id: SCR-SIGN-IN-CHECKS-JA
type: screen
title: ログイン時の入力検査
route: /demo/sign-in-ja
locale: ja
---

# SCR-SIGN-IN-CHECKS-JA ログイン時の入力検査

A2.P1 の POST、A2.P2 のサーバー検査、A1.P1 の GET 後のエラー表示を順に追えます。

## States

- before-load+
- ready*
- input-error
- id-error
- password-error
- authentication-error

## Layout: desktop

### L1:L-SignIn ログインフォーム

- stack

#### Items

- E-Title
- E-InputSummary
- E-AuthenticationError
- "ログインID": E-LoginId
- E-LoginIdError
- "パスワード": E-Password
- E-PasswordError
- E-Submit

## Elements

### E-Title Heading

- level: 1
- label: ログイン

### E-InputSummary Text

- text: 指摘された入力欄を確認してください。
- tone: danger
- visible when: input-error
- visible when: id-error
- visible when: password-error

### E-AuthenticationError Text

- text: ログインできませんでした。
- tone: danger
- visible when: authentication-error

### E-LoginId Input

- label: ログインID
- type: text

### E-LoginIdError Text

- source: data
- src: ${model.loginIdError}
- tone: danger
- visible when: input-error
- visible when: id-error

### E-Password Input

- label: パスワード
- type: password
- input rule:
  - max length: 32
- description: ブラウザーの入力上限を32文字にする（HTML の maxlength）。

### E-PasswordError Text

- source: data
- src: ${model.passwordError}
- tone: danger
- visible when: input-error
- visible when: password-error

### E-Submit Button

- label: ログイン
- variant: primary
- action: A-SubmitLogin

## Events

- page.load: A-LoadSignIn

## Actions

### A1:A-LoadSignIn ログインフォームを表示する

#### From
- before-load

#### P1: Process ログインフォームを取得する

GET では、保存された入力エラーを取得して削除する。整形後のログインIDを復元し、パスワード欄は空にする。

- request:
  - method: GET
  - path: /demo/sign-in-ja
- case: input-error
  - description: HTTP 200。両欄に違反があるため、E-InputSummary に概要を1件、E-LoginIdError と E-PasswordError に各欄の保存済みメッセージを表示する。
  - state: input-error
  - stop
- case: id-error
  - description: HTTP 200。ログインIDだけに違反があるため、概要と E-LoginIdError を表示する。
  - state: id-error
  - stop
- case: password-error
  - description: HTTP 200。パスワードだけに違反があるため、概要と E-PasswordError を表示する。
  - state: password-error
  - stop
- case: ready
  - description: HTTP 200。保存された入力エラーがなければフォームを表示する。
  - state: ready
  - stop

### A2:A-SubmitLogin ログインする

#### From
- ready
- input-error
- id-error
- password-error
- authentication-error

#### P1: Process サインインのためにデモ用の要求を送る

- request:
  - method: POST
  - path: /demo/sign-in-ja
  - params:
    - loginId: E-LoginId.value
    - password: E-Password.value
- case: sent
  - continue

#### P2: Process デモ用の入力を確認してサインインを判定する

- server:
  - POST を受信したら、未指定値を空文字に置き換える。両欄の値の前後から U+0020 以下の文字を除去してから検査する。
  - 両欄が検査を通過した場合だけ認証へ進む。
- validations for field: E-LoginId
  - first violation:
    - V-LoginIdRequired
    - V-LoginIdFormat
    - V-LoginIdLength
- validations for field: E-Password
  - first violation:
    - V-PasswordRequired
    - V-PasswordFormat
    - V-PasswordLength
- case: validation-error
  - description: 片方または両方が違反した場合は、概要、各欄の最初のエラー、整形後のログインIDを保存する。パスワードは保存しない。認証を行わず HTTP 302 を返す。リダイレクト後の GET で A1 が保存済みエラーを表示する。
  - navigate: /demo/sign-in-ja
  - stop
- case: authentication-error
  - description: 入力検査は両欄で通過したが、認証に失敗した。E-AuthenticationError を表示する。
  - state: authentication-error
  - stop
- case: success
  - description: 認証に成功したため、ログイン後のホームへ遷移する。
  - navigate: /demo/home-ja
  - stop

## Preview Scenarios

### both-fields-blank

- state: input-error
- cases:
  - A-LoadSignIn.P1.input-error
- samples:
  - E-LoginIdError: ログインIDを入力してください。
  - E-PasswordError: パスワードを入力してください。

## Field Validations

### V1:V-LoginIdRequired ログインIDの必須検査

- target: loginId
- run: server
- when: A2.P2 で受信値の前後を除去した後。
- check: 空文字、または U+3000 を含む空白だけの値を拒否する。
- rules:
  - 整形後のログインIDが空白だけ、または空文字
    - error code: E0015
    - message: ログインIDを入力してください。

### V2:V-LoginIdFormat ログインIDの文字種検査

- target: loginId
- run: server
- check: U+0021 から U+007E の文字だけを許可する。途中の空白は拒否する。
- rules:
  - 許可範囲外の文字を含む
    - error code: E0011
    - message: ログインIDは半角の英数字・記号で入力してください。

### V3:V-LoginIdLength ログインIDの長さの検査

- target: loginId
- run: server
- check: 255文字以内とする。
- rules:
  - ログインIDが256文字以上
    - error code: E0003
    - message: ログインIDは255文字以内で入力してください。

### V4:V-PasswordRequired パスワードの必須検査

- target: password
- run: server
- when: A2.P2 で受信値の前後を除去した後。
- check: 空文字、または U+3000 を含む空白だけの値を拒否する。
- rules:
  - 整形後のパスワードが空白だけ、または空文字
    - error code: E0015
    - message: パスワードを入力してください。

### V5:V-PasswordFormat パスワードの文字種検査

- target: password
- run: server
- check: U+0021 から U+007E の文字だけを許可する。
- rules:
  - 許可範囲外の文字を含む
    - error code: E0011
    - message: パスワードは半角の英数字・記号で入力してください。

### V6:V-PasswordLength パスワードの長さの検査

- target: password
- run: server
- when: 直接送信も含め、A2.P2 が POST を受信した後。
- check: 32文字以内とする。
- rules:
  - パスワードが33文字以上
    - error code: E0003
    - message: パスワードは32文字以内で入力してください。
