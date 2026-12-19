---
id: SCR-SEARCH
type: screen
title: 蔵書検索
locale: ja
template:
  id: TPL-LIBRARY
  src: ./frame.vspec.md
---

# SCR-SEARCH 蔵書検索

## States

- idle*
- searching
- found
- empty
- failed

## Slot: main: desktop

### L-Page 蔵書検索

- stack

#### Items

- L-Search
- E-Results
- E-Open
- E-Empty
- E-Error

### L-Search 検索欄

- row

#### Items

- "本のタイトル": E-Query
- E-Search

## Slot: main: mobile

### L-Page 蔵書検索

- stack

#### Items

- "本のタイトル": E-Query
- E-Search
- E-Results
- E-Open
- E-Empty
- E-Error

## Elements

### E-Query Input

- label: 本のタイトル
- required: true
- source: data
- sample: 銀河
- disabled when: searching

### E-Search Button

- label: 蔵書を検索
- action: A-Search
- disabled when: searching

### E-Results Table

- source: data
- Columns:
  - bookId: 本ID
  - title: 本のタイトル
- sample rows:
  - row:
    - bookId: 42
    - title: 銀河鉄道の夜
- visible when: found

### E-Open Button

- label: この本の予約へ
- action: A-Open
- visible when: found

### E-Empty Text

- value: 該当する本がありません。別の本のタイトルで検索してください。
- visible when: empty

### E-Error Banner

- tone: danger
- text: 検索できません。しばらくしてから再検索してください。
- visible when: failed

## Actions

### A-Search 蔵書を検索する

#### From
- idle
- found
- empty
- failed

#### P1: Process 本のタイトルを確認する
- receive:
  - validation: V-Query.result
- case: invalid
  - state: idle
  - display:
    - target: E-Query.error
    - message: V-Query.messages
  - stop
- case: valid
  - continue

#### P2: Process 本のタイトルを送る
- request:
  - method: GET
  - path: /books
  - params:
    - q: E-Query.value
- case: sent
  - state: searching

### A-Receive 検索結果を受け取る

#### From
- searching

#### P1: Process 結果を読み取る
- receive:
  - response: A-Search.P2.response
- case: found
  - response: 200 1件
  - state: found
- case: empty
  - response: 200 0件
  - state: empty
- case: failure
  - response: 503 unavailable
  - state: failed

### A-Open 予約画面を開く

#### From
- found

#### P1: Process 1件だけ見つかった本のIDを渡す
- case: selected
  - navigate: SCR-BOOK
  - params:
    - bookId: 42

## Validations

### V1:V-Query 本のタイトルの入力

- target: E-Query
- check: required
- message: 本のタイトルを入力してください。
