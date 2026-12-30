---
id: SCR-PASSWORD-CHANGE-CHECKS-JA
type: screen
title: パスワード変更時の入力検査
route: /demo/password-change-ja
locale: ja
---

# SCR-PASSWORD-CHANGE-CHECKS-JA パスワード変更時の入力検査

架空のデモ用のパスワード条件を使います。A2.P2 でパスワード欄ごとの検査順を追い、どの結果で P3 に進むかを確認できます。

## States

- before-load+
- ready*
- input-error
- error
- change-rejected
- changed

## Layout: desktop

### L1:L-PasswordChange パスワード変更フォーム

- stack

#### Items

- E-Title
- E-ChangeRejected
- E-Changed
- "現在のパスワード": E-CurrentPassword
- E-CurrentPasswordError
- L-DemoSecretPanel
- E-Submit

### L2:L-DemoSecretPanel 新しいパスワード欄

- stack

#### Items

- "新しいパスワード": E-NewPassword
- L-NewPasswordError

### L3:L-NewPasswordError 新しいパスワードのエラー

- stack
- visible when: input-error
- visible when: error

#### Items

- E-NewPasswordError

## Elements

### E-Title Heading

- level: 1
- label: パスワード変更

### E-ChangeRejected Text

- text: 新しいパスワードを保存できませんでした。
- tone: danger
- visible when: change-rejected

### E-Changed Text

- text: 新しいパスワードを保存しました。
- tone: success
- visible when: changed

### E-CurrentPassword Input

- label: 現在のパスワード
- type: password
- initial value: ""
- input rule:
  - max length: 24

### E-CurrentPasswordError Text

- source: data
- src: ${model.currentPasswordError}
- tone: danger
- visible when: input-error

### E-NewPassword Input

- label: 新しいパスワード
- type: password
- initial value: ""
- input rule:
  - max length: 20

### E-NewPasswordError Text

- source: data
- src: ${model.newPasswordError}
- tone: danger
- visible when: input-error
- visible when: error

### E-Submit Button

- label: 変更する
- variant: primary
- action: A-SubmitChange

## Events

- page.load: A-LoadChange

## Actions

### A1:A-LoadChange パスワード変更フォームを表示する

#### From
- before-load

#### P1: Process パスワード変更フォームを取得する

- request:
  - method: GET
  - path: /demo/password-change-ja
- case: ready
  - description: デモアカウントの変更フォームを両欄が空の状態で開く。
  - state: ready
  - stop

### A2:A-SubmitChange パスワードを変更する

#### From
- ready
- input-error
- error
- change-rejected
- changed

#### P1: Process パスワード変更要求を送信する

- request:
  - method: POST
  - path: /demo/password-change-ja
  - params:
    - currentPassword: E-CurrentPassword.value
    - newPassword: E-NewPassword.value
- case: sent
  - description: 送信された入力値を P2 に渡す。
  - continue

#### P2: Process 入力を検査する

- server:
  - 省略された欄は空文字として扱い、入力値をそのまま検査する。ブラウザーの入力上限を経由しない直接の POST にも検査を適用する。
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
- case: validation-error
  - description: いずれかの欄で単項目違反が報告された場合は HTTP 422 を返し、両欄を空にする。各欄の違反は E-CurrentPasswordError または E-NewPasswordError に表示し、報告された違反が V1 と V5 なら両方を表示する。
  - state: input-error
  - stop
- case: correlation-validation-error
  - description: 報告された違反が V5 だけの場合は HTTP 422 を返し、両欄を空にして、新しいパスワード欄の直下に再利用のエラーを表示する。
  - state: error
  - display:
    - target: L-NewPasswordError
    - element: E-NewPasswordError
  - stop
- case: valid
  - description: 両欄とも検査を通過したため、P3 へ進む。
  - continue

#### P3: Process 認証してパスワードを変更する

- server:
  - デモアカウントの現在のパスワードを照合してから、新しいパスワードを保存する。結果を返すときは両欄を空にする。
- case: changed
  - description: 現在のパスワードが一致し、新しいパスワードを保存した。
  - state: changed
  - stop
- case: rejected
  - description: 照合または保存に失敗したため、E-ChangeRejected を表示する。
  - state: change-rejected
  - stop

## Preview Scenarios

### both-fields-blank

- state: input-error
- cases:
  - A-SubmitChange.P2.validation-error
- samples:
  - E-CurrentPasswordError: 現在のパスワード欄が空です。入力してください。
  - E-NewPasswordError: 新しいパスワード欄が空です。入力してください。

### same-overlength-password

- state: input-error
- cases:
  - A-SubmitChange.P2.validation-error
- samples:
  - E-CurrentPasswordError: 現在のパスワードは24文字まで入力できます。
  - E-NewPasswordError: 新しいパスワードには現在と異なる値を入力してください。

### same-password

- state: error
- cases:
  - A-SubmitChange.P2.correlation-validation-error
- samples:
  - E-NewPasswordError: 新しいパスワードには現在と異なる値を入力してください。

## Field Validations

### V1:V-CurrentPasswordRequiredAndLength 現在のパスワードの必須・上限検査

- target: E-CurrentPassword
- run: server
- when: A2.P2 で変更要求を受信した後。
- check: 空白以外の文字を含む値を必須とし、24文字以内とする。
- rules:
  - 空文字または空白だけ
    - error code: DEMO-PASSWORD-REQUIRED
    - message: 現在のパスワード欄が空です。入力してください。
  - 空白以外の文字を含み、かつ24文字を超える
    - error code: DEMO-CURRENT-PASSWORD-LENGTH
    - message: 現在のパスワードは24文字まで入力できます。

### V2:V-NewPasswordRequired 新しいパスワードの必須検査

- target: E-NewPassword
- run: server
- check: 空文字または空白だけの値を拒否する。
- rules:
  - 空文字または空白だけ
    - error code: DEMO-PASSWORD-REQUIRED
    - message: 新しいパスワード欄が空です。入力してください。

### V6:V-NewPasswordAllowedCharacters 使用可能文字の検査

- target: E-NewPassword
- run: server
- check: 半角の英字、数字、ハイフン、アンダースコアだけを許可する。
- rules:
  - 新しいパスワードに許可範囲外の文字を含む
    - error code: DEMO-PASSWORD-CHARACTERS
    - message: 新しいパスワードには半角英数字、ハイフン、アンダースコアだけを使ってください。

### V7:V-NewPasswordCharacterKinds 必要な文字の種類の検査

- target: E-NewPassword
- run: server
- check: 半角英字と半角数字をそれぞれ1文字以上含むこと。
- rules:
  - 新しいパスワードに半角英字または半角数字が含まれていない
    - error code: DEMO-PASSWORD-COMPOSITION
    - message: 新しいパスワードには英字と数字を1文字以上ずつ入れてください。

### V8:V-NewPasswordLength 新しいパスワードの長さの検査

- target: E-NewPassword
- run: server
- check: 10～20文字とする。
- rules:
  - 新しいパスワードが10文字未満または20文字を超える
    - error code: DEMO-NEW-PASSWORD-LENGTH
    - message: 新しいパスワードは10～20文字にしてください。

## Cross-field Validations

### V5:V-PasswordChanged 現在と新しいパスワードの不一致検査

- target: E-NewPassword
- inputs:
  - E-CurrentPassword
  - E-NewPassword
- run: server
- when: A2.P2 で現在のパスワード欄の V1 の成否を問わず適用する。
- check: 現在と新しいパスワードの値が異なること。
- rules:
  - 現在と新しいパスワードが一致する
    - error code: DEMO-PASSWORD-REUSED
    - message: 新しいパスワードには現在と異なる値を入力してください。
