---
id: SCR-REDEMPTION-RECEIPT-JA
type: screen
title: ポイント交換の完了
route: /points/redemption/ja/receipt?itemId=:itemId&submissionId=:submissionId
locale: ja
---

# SCR-REDEMPTION-RECEIPT-JA ポイント交換の完了

## States

- opening+
- complete*

## Layout: desktop

### L-Page 交換の完了

- stack
- visible when: complete

#### Items

- E-Title
- E-ReceiptNumber

## Elements

### E-Title Heading

- text: ポイント交換の完了
- level: 1

### E-ReceiptNumber Text

- label: 受付番号
- source: data
- sample: RC-1042
- description: 識別子に対応する成功結果の受付番号（${model.savedResult.receiptNumber}）を表示する。

## Events

- page.load: A-OpenReceipt

## Actions

### A1:A-OpenReceipt 保存した受付番号を表示する

#### From
- opening

#### P1: Process 完了画面GETで保存結果を取得する
- server:
  - 同じセッション・会員・操作・商品・送信識別子の保存済み結果を読む。
- case: recorded-success
  - description: 保存した受付番号を表示する。結果は次回も読めるよう保持する。交換要求は追加しない。
  - state: complete
  - stop
- case: missing-context
  - navigate: /points/redemption/ja/items
  - stop

## Screen Data

- savedResult: object
  - source: 初回確定で記録した成功結果
  - scope: 同じセッション・会員・操作・商品・識別子で読める。新しい識別子を発行した後も、セッション失効までは使える。
  - fields:
    - receiptNumber: string
