---
id: SCR-VALIDATION-LOCATIONS-JA
type: screen
title: 受取コード検査の実行場所
locale: ja
---

# SCR-VALIDATION-LOCATIONS-JA 受取コード検査の実行場所

3つの検査章で、クライアント・サーバー・未指定の実行場所を比較できます。A1 では POST の前後に行う検査を確認できます。必須検査は A2 からも参照しています。

## States

- ready*

## Layout: desktop

### L1:L-Page 受取コードのフォーム

- stack

#### Items

- E-Title
- "受取コード": E-Code
- "受取コードの確認入力": E-RepeatCode
- E-Check
- E-Submit

## Elements

### E-Title Heading

- level: 1
- label: 受取コード

### E-Code Input

- label: 受取コード

### E-RepeatCode Input

- label: 受取コードの確認入力

### E-Check Button

- label: 必須欄を確認
- action: A-QuickCheck

### E-Submit Button

- label: コードを送信
- action: A-Submit

## Actions

### A1:A-Submit 受取コードを送信する

#### From
- ready

#### P1: Process 送信前にブラウザーで確認する

- validations for field: E-Code
  - first violation:
    - V-CodeRequired
    - V-CodePrefix
    - V-CodeMatches
- case: invalid
  - description: 違反があれば最初の違反の文言を E-Code の横に表示し、POST の前に終了する。
  - stop
- case: valid
  - continue

#### P2: Process コードを送信する

- request:
  - method: POST
  - path: /demo/pickup
  - params:
    - code: E-Code.value
    - repeatedCode: E-RepeatCode.value
- case: sent
  - continue

#### P3: Process 受信値を検査する

- validations for field: E-Code
  - first violation:
    - V-CodeFormat
    - V-RepeatMatches
    - V-CodeAvailable
- case: invalid
  - description: 違反があれば、最初のエラーを HTTP 400 で返し、E-Code の横に表示する。
  - stop
- case: valid
  - description: コードを受け付ける。
  - stop

### A2:A-QuickCheck 必須欄を確認する

#### From
- ready

#### P1: Process コードを送信せずに確認する

- validations for field: E-Code
  - first violation:
    - V-CodeRequired
- case: invalid
  - display:
    - target: E-Code.error
    - message: V-CodeRequired.messages
  - stop
- case: valid
  - stop

## Field Validations

### V1:V-CodeRequired 受取コードの必須検査

- target: E-Code
- run: client
- when: 送信操作または必須欄の確認操作を行ったとき。
- check: 受取コードを必須とする。
- message: 受取コードを入力してください。

### V2:V-CodeFormat 受取コードの形式検査

- target: code
- run: server
- when: POST を受信した後。
- check: P に続けて半角数字4桁を指定する。
- rules:
  - 受信値が指定の形式に合わない
    - error code: DEMO-CODE-FORMAT

### V3:V-RepeatRequired 確認入力の必須検査

- target: E-RepeatCode
- check: 確認入力を必須とする。

## Cross-field Validations

### V4:V-CodeMatches 送信前の確認入力との照合

- target: E-Code
- inputs:
  - E-Code
  - E-RepeatCode
- run: client
- check: 2つの入力値が一致すること。
- message: 2つのコードが一致しません。

### V5:V-RepeatMatches 受信した2つのコードの照合

- target: E-Code
- inputs:
  - E-Code
  - E-RepeatCode
- run: server
- when: 直接送信を含め、POST を受信した後。
- check: 受信した2つのコードが一致すること。
- message: 送信されたコードと確認入力が一致しません。

### V6:V-PrefixMatches 2つの先頭文字の照合

- target: E-RepeatCode
- inputs:
  - E-Code
  - E-RepeatCode
- when: 両欄に値があるとき。
- check: 先頭の1文字が一致すること。
- message: 2つのコードの先頭文字をそろえてください。

## Validations

### V7:V-CodePrefix 受取コードの先頭文字の検査

- target: E-Code
- run: client
- check: 先頭文字が P であること。
- messages:
  - コードの先頭は P にしてください。
  - 受取案内に記載のコードを確認してください。

### V8:V-CodeAvailable 受取コードの利用可否の検査

- target: E-Code
- run: server
- when: 受取を受け付けている間。
- check: 今回の受取向けに発行された未使用のコードであること。
- message: このコードは受け付けられません。

### V9:V-CodeReadable 受取コードの判読性の確認

- target: E-Code
- when: 印刷された案内からコードを転記したとき。
- check: 転記した文字を1文字ずつ判読できること。
- message: 印刷されたコードを見直してください。
