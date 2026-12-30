---
id: SCR-REDEMPTION-ENTRY-JA
type: screen
title: ポイント交換の入力
route: /points/redemption/ja/entry?itemId=:itemId&submissionId=:submissionId
locale: ja
---

# SCR-REDEMPTION-ENTRY-JA ポイント交換の入力

## States

- opening+
- editing*
- submitting
- rejected

## Layout: desktop

### L-Page ポイント交換

- stack

#### Items

- E-Title
- E-Error
- E-Points
- E-Review

## Elements

### E-Title Heading

- text: ポイント交換の入力
- level: 1

### E-Error Text

- source: data
- sample: 入力したポイントが変わりました。もう一度確認してください。
- description: 確定時に保存したエラー（${model.savedFailure.message}）を表示する。
- visible when: rejected
- tone: danger

### E-Points Input

- label: 交換ポイント
- type: number
- disabled when: submitting

### E-Review Button

- label: 確認へ進む
- action: A-SubmitEntry
- disabled when: submitting

## Events

- page.load: A-OpenEntry

## Actions

### A1:A-OpenEntry 商品詳細を開く

#### From
- opening

#### P1: Process 商品詳細を取得する
- server:
  - 一覧で選んだ商品を取得する。候補一覧だけを保持している場合は最初に一致した候補を選択する。
- case: regular
  - description: 通常の商品詳細GETが成功すると新しい送信識別子を発行する。同じセッション・同じ操作で発行済みの未処理の識別子は、別商品の分も含めて失効する。
  - state: editing
  - stop
- case: saved-failure
  - description: 送信識別子付きで戻った場合は、同じセッション・会員・操作・商品・識別子に対応する失敗結果を参照し、保存したエラーを表示する。保存済みの商品詳細があれば併せて表示する。失敗結果は再表示後も保持する。
  - state: rejected
  - stop
- case: missing-context
  - navigate: /points/redemption/ja/items
  - stop

### A2:A-SubmitEntry 入力したポイントを送る

#### From
- editing
- rejected

#### P1: Process 確認へ進むための入力を送信する
- request:
  - method: POST
  - path: /points/redemption/ja/entry
  - params:
    - itemId: ${model.item.id}
    - requestedPoint: E-Points.value
- case: sent
  - description: 別タブの操作順は、設計書「ポイント交換の確認」の Actions 末尾にある「別タブで入力し直した場合」を参照。
  - state: submitting
  - continue

#### P2: Process 受け取った申込を処理する
- server:
  - 選択済みの商品または候補から対象商品を特定し、受け取った入力値を最新申込として保存する。成功分岐はサーバー側の検査をすべて通過した場合を表す。
- case: success
  - description: セッションの最新申込を置き換える。このPOSTでは現在の識別子は変わらない。次の識別子は、この応答の後の確認画面GETで発行する。
  - save: latest = ${model.latest}
  - navigate: SCR-REDEMPTION-REVIEW-JA
  - params:
    - itemId: ${model.latest.itemId}
  - stop
- case: missing-context
  - navigate: /points/redemption/ja/items
  - stop

## Screen Data

- item: object
  - source: 一覧で選んだ商品、または最初に一致した候補
  - scope: 同じセッションの商品詳細GETと入力POSTで読む。商品選択が成功すると選択商品を置き換える。商品一覧GETで選択商品を消去し、一覧の内容の取得に成功すると候補を置き換える。交換成功またはセッション失効で選択商品と候補を消去する。
  - fields:
    - id: string

- latest: object
  - source: 入力POSTで受け取った商品とポイント
  - scope: 同じセッションの確認表示と初回確定で使う。再入力で上書きし、交換要求の直前に消費する。商品一覧GET、商品選択の成功、またはセッション失効で消去する。
  - fields:
    - itemId: string
    - requestedPoint: integer

- savedFailure: object
  - source: 送信識別子に対応する保存済みの失敗結果
  - scope: 同じセッション・会員・操作・商品・識別子の商品詳細GETで、セッションが失効するまで読める。
  - fields:
    - message: string

## Preview Scenarios

### editing
- samples:
  - E-Points: 100
