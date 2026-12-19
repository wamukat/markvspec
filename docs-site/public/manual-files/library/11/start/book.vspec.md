---
id: SCR-BOOK
type: screen
title: 本の予約
locale: ja
---

# SCR-BOOK 本の予約

## States

- ready*
- waiting
- done
- failed

## Layout: desktop

### L-Page 予約画面

- stack

#### Items

- E-Book
- E-BranchLabel
- E-Branch
- E-Error
- E-Reserve
- E-Wait
- E-Done

## Elements

### E-Book Heading

- level: 1
- label: 銀河鉄道の夜

### E-Reserve Button

- label: この本を予約
- action: A-Reserve
- disabled when: waiting
- hidden when: done

### E-BranchLabel Text

- value: 受取館
- hidden when: done

### E-Branch Select

- initial value: 中央館
- options:
  - 中央館
  - 北館
- disabled when: waiting
- hidden when: done

### E-Wait Text

- value: 予約中です
- visible when: waiting

### E-Done Text

- value: 予約を受け付けました
- visible when: done

### E-Error Banner

- tone: danger
- text: 受付が混み合っています。少し待ってから、もう一度予約してください。
- visible when: failed

## Actions

### A-Reserve 予約を送る

#### From
- ready
- failed

#### P1: Process 受取館を送る
- request:
  - method: POST
  - path: /books/42/reservations
  - params:
    - branch: E-Branch.value
- case: sent
  - state: waiting

### A-Receive 予約の返事を読む

#### From
- waiting

#### P1: Process 受付結果を確認する
- receive:
  - response: A-Reserve.P1.response
- case: success
  - response: 201 created
  - state: done
- case: failure
  - response: 503 unavailable
  - state: failed
