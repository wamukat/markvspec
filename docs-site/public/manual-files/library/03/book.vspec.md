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

## Layout: desktop

### L-Page 予約画面

- stack

#### Items

- E-Book
- E-BranchLabel
- E-Branch
- E-Reserve
- E-Wait

## Elements

### E-Book Heading

- level: 1
- label: 銀河鉄道の夜

### E-Reserve Button

- label: この本を予約
- disabled when: waiting

### E-BranchLabel Text

- value: 受取館

### E-Branch Select

- initial value: 中央館
- options:
  - 中央館
  - 北館
- disabled when: waiting

### E-Wait Text

- value: 予約中です
- visible when: waiting
