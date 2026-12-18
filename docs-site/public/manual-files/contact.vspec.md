---
id: SCR-CONTACT
type: screen
title: 問い合わせ
locale: ja
---

# SCR-CONTACT 問い合わせ

## States

- idle*
- submitting

## Layout: desktop

### L-Form 問い合わせフォーム

- stack
- disabled when: submitting
- gap: sm

#### Items

- "連絡先": E-Contact
- E-Send

## Elements

### E-Contact Input

- placeholder: 電話かメール
- width: medium

### E-Send Button

- label: 送信
- variant: primary
- action: A-Send

## Actions

### A-Send 問い合わせを送信する

#### From
- idle

#### P1: Process 連絡先を検査する

- receive:
  - validation: V-Contact.result
- case: invalid
  - description: 連絡先が空欄
  - display:
    - target: E-Contact.error
    - message: V-Contact.messages
  - stop
- case: valid
  - description: 連絡先を入力済み
  - continue

#### P2: Process 連絡先を送信する

- request:
  - method: POST
  - path: /contact
  - params:
    - contact: E-Contact.value
- case: sent
  - state: submitting
- case: send-failed
  - state: idle

### A-Receive 受付結果を確認する

#### From
- submitting

#### P1: Process 応答を受け取る

- receive:
  - response: A-Send.P2.response
- case: success
  - response: 201 created
  - state: idle
- case: rejected
  - response: 400 invalid input
  - state: idle

## Preview Scenarios

### empty-contact

- state: idle
- cases:
  - A-Send.P1.invalid

## Field Validations

### V1:V-Contact 連絡先の必須検査

- target: E-Contact
- constraints:
  - required:
    - message: 連絡先を入力してください。
