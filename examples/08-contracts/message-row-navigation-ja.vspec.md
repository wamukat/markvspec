---
id: SCR-MESSAGE-ROW-NAVIGATION
type: screen
title: 押した行からメッセージを開く
locale: ja
---

# SCR-MESSAGE-ROW-NAVIGATION 押した行からメッセージを開く

モバイル一覧で、同じ「お問い合わせ」というタイトルの2件目を開く例です。押した行の番号を A3.P1 から MSG02 の遷移先までたどれます。

## States

- loaded*
- loaded-no-pager
- panel-loading
- empty
- panel-error

## Layout: desktop

### L1:L-Page メッセージ一覧

- stack

#### Items

- E-Title
- E-MessageTable
- E-NextPage
- E-Loading
- E-Empty
- E-PanelError

## Layout: mobile

### L1:L-Page メッセージ一覧

- stack

#### Items

- E-Title
- L-MobileMessage
- E-NextPage
- E-Loading
- E-Empty
- E-PanelError

### L2:L-MobileMessage メッセージカード

- stack
- visible when: loaded
- visible when: loaded-no-pager
- visible when: panel-loading
- repeat:
  - src: ${view.messageList.messages}

#### Items

- E-MessageNo
- E-MessageTitle
- E-MessageTime
- E-DetailLink

## Elements

### E-Title Heading

- level: 1
- label: メッセージ一覧

### E-MessageTable Table

- visible when: loaded
- visible when: loaded-no-pager
- visible when: panel-loading
- description: PC 幅では番号、タイトル、日時、詳細導線の列を表示します。詳細セルは説明用の文字です。Table には E-DetailLink を配置していないため、desktop で押した行の起点は未照合です。
- Columns:
  - messageNo: 番号
  - title: タイトル
  - sentAt: 日時
  - details: 詳細

### E-MessageNo Text

- text: ${row.messageNo}

### E-MessageTitle Text

- text: ${row.title}

### E-MessageTime Text

- text: ${row.sentAt}

### E-DetailLink Link

- label: 詳しく見る
- action: A-ReadThreadItem

### E-NextPage Link

- label: 次のページ
- href: /messages?page=2
- visible when: loaded
- visible when: panel-loading

### E-Loading Text

- text: メッセージを更新中…
- visible when: panel-loading

### E-Empty Text

- text: メッセージはありません。
- visible when: empty

### E-PanelError Banner

- tone: danger
- text: メッセージを取得できませんでした。
- visible when: panel-error

## Actions

### A3:A-ReadThreadItem 詳しく見る

#### From

- loaded
- loaded-no-pager
- panel-loading

#### P1: Process メッセージ詳細へ遷移

- row from: E-DetailLink
- case: selected
  - description: 同じタブで詳細を開きます。同じ「お問い合わせ」の2件目をクリックするか Enter で開くと、その行の番号 MSG02 を使って /messages/MSG02 に遷移します。更新中に開いた場合、押した後に応答で一覧が入れ替わっても、押した時点の行を使います。
  - navigate: /messages/{messageNo}
  - params:
    - messageNo: ${row.messageNo}
  - stop

## Preview Scenarios

### loaded

- samples:
  - L-MobileMessage:
    - rows:
      - row:
        - messageNo: MSG01
        - title: お問い合わせ
        - sentAt: 2026-08-10 09:00
      - row:
        - messageNo: MSG02
        - title: お問い合わせ
        - sentAt: 2026-08-11 09:00
  - E-MessageTable:
    - rows:
      - row:
        - messageNo: MSG01
        - title: お問い合わせ
        - sentAt: 2026-08-10 09:00
        - details: 詳しく見る
      - row:
        - messageNo: MSG02
        - title: お問い合わせ
        - sentAt: 2026-08-11 09:00
        - details: 詳しく見る

### loaded-no-pager

- samples:
  - L-MobileMessage:
    - rows:
      - row:
        - messageNo: MSG01
        - title: お問い合わせ
        - sentAt: 2026-08-10 09:00
      - row:
        - messageNo: MSG02
        - title: お問い合わせ
        - sentAt: 2026-08-11 09:00
  - E-MessageTable:
    - rows:
      - row:
        - messageNo: MSG01
        - title: お問い合わせ
        - sentAt: 2026-08-10 09:00
        - details: 詳しく見る
      - row:
        - messageNo: MSG02
        - title: お問い合わせ
        - sentAt: 2026-08-11 09:00
        - details: 詳しく見る

### panel-loading

- samples:
  - L-MobileMessage:
    - rows:
      - row:
        - messageNo: MSG01
        - title: お問い合わせ
        - sentAt: 2026-08-10 09:00
      - row:
        - messageNo: MSG02
        - title: お問い合わせ
        - sentAt: 2026-08-11 09:00
  - E-MessageTable:
    - rows:
      - row:
        - messageNo: MSG01
        - title: お問い合わせ
        - sentAt: 2026-08-10 09:00
        - details: 詳しく見る
      - row:
        - messageNo: MSG02
        - title: お問い合わせ
        - sentAt: 2026-08-11 09:00
        - details: 詳しく見る

### loading-without-previous-rows

直前の明細がない状態で取得を待っています。一覧に詳細リンクはありません。

- state: panel-loading
- samples:
  - L-MobileMessage:
    - rows: []
  - E-MessageTable:
    - rows: []

## Notes

詳細へ渡すのはメッセージ番号だけです。既読更新の要否は詳細画面側で判定します。ページ送りはメッセージ行から独立しています。
