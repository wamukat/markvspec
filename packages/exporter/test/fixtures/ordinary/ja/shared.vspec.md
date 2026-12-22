---
id: SCR-SHARED
type: screen
title: 検索
locale: ja
---

# SCR-SHARED 検索

## States

- idle*
- waiting

## Layout: desktop

### L1:L-Page 検索画面

- stack

#### Items

- E-Top
- E-Bottom
- L-Results

### L2:L-Results 結果

- stack

## Elements

### 1:E-Top Button

- label: 検索
- action: A-Search

### 2:E-Bottom Button

- label: 再検索
- action: A-Search

### 3:E-Found Text

- text: 一致しました。

### 4:E-Empty Text

- text: 一致しません。

## Actions

### A1:A-Search 検索を開始

#### From
- idle

#### P1: Process 検索要求
- request:
  - method: GET
  - path: /search
- case: sent
  - state: waiting

### A2:A-Read 検索結果を確認

#### From
- waiting

#### P1: Process 結果の受信
- receive:
  - response: A-Search.P1.response
- case: found
  - response: 200 OK
  - description: 1件以上
  - state: idle
  - display:
    - target: L-Results
    - element: E-Found
  - stop
- case: empty
  - response: 200 OK
  - description: 0件
  - state: idle
  - display:
    - target: L-Results
    - element: E-Empty
  - stop
