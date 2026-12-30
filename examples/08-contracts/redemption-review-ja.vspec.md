---
id: SCR-REDEMPTION-REVIEW-JA
type: screen
title: ポイント交換の確認
route: /points/redemption/ja/review?itemId=:itemId
locale: ja
---

# SCR-REDEMPTION-REVIEW-JA ポイント交換の確認

別タブの入力で確定結果がどう変わるかは、この設計書の Actions 末尾にある「別タブで入力し直した場合」を参照してください。

## States

- opening+
- reviewing*

## Layout: desktop

### L-Page 交換の確認

- stack
- visible when: reviewing

#### Items

- E-Title
- E-Points
- E-Confirm

## Elements

### E-Title Heading

- text: ポイント交換の確認
- level: 1

### E-Points Text

- label: 交換ポイント
- source: data
- sample: 100
- description: 確認画面GETで作り直した表示用詳細のポイント（${model.confirmationDetails.requestedPoint}）を表示する。

### E-Confirm Button

- label: 交換する
- action: A-Confirm

## Events

- page.load: A-OpenReview

## Actions

### A1:A-OpenReview 確認画面を表示する

#### From
- opening

#### P1: Process 確認画面GETの応答を作る
- server:
  - 選択商品または候補から対象商品を特定し、同じ商品・セッションの最新申込を読む。最新申込に基づき、画面に出す詳細を作り直す。
- case: success
  - restore: SCR-REDEMPTION-ENTRY-JA.A-SubmitEntry.P2.success.latest = ${model.latest}
  - save: details = ${model.confirmationDetails}
  - description: 確認画面GETが成功するたびに、ポイントが同じ場合も新しい送信識別子を発行する。確認した商品とポイントをその識別子に固定し、同じセッション・同じ操作の未処理の旧識別子を失効させる。
  - state: reviewing
  - stop
- case: missing-context
  - navigate: /points/redemption/ja/items
  - stop

### A2:A-Confirm 交換を確定する

#### From
- reviewing

#### P1: Process 確定要求を送信する
- request:
  - method: POST
  - path: /points/redemption/ja/confirm
  - params:
    - itemId: ${model.confirmed.itemId}
    - submissionId: ${model.confirmed.submissionId}
- case: sent
  - continue

#### P2: Process 保存結果を検索し、初回なら照合する
- server:
  - まず同じセッション・会員・操作・商品・識別子の処理済み結果を探す。初回は有効な識別子を一度だけ使えるように消費し、対応する商品と最新申込を取得する。V1、V2の順に検査してから交換要求へ進む。
- case: replay-success
  - description: 保存した受付番号を返す。最新申込の再検査や交換要求は行わない。
  - navigate: SCR-REDEMPTION-RECEIPT-JA
  - params:
    - itemId: ${model.submission.itemId}
    - submissionId: ${model.submission.id}
  - stop
- case: replay-failure
  - description: 保存したエラーと遷移先を返す。最新申込の再検査や交換要求は行わない。保存した検証エラーや取引エラーの場合は商品詳細に戻る。
  - navigate: SCR-REDEMPTION-ENTRY-JA
  - params:
    - itemId: ${model.submission.itemId}
    - submissionId: ${model.submission.id}
  - stop
- case: missing-context
  - description: 失効済みや不明な識別子の場合、または初回の確定に必要なデータがなければ、交換要求を出さず商品一覧へ戻る。
  - navigate: /points/redemption/ja/items
  - stop
- case: rejected
  - description: V1またはV2で最初に検出したエラー、HTTPステータスを識別子別に保存する。取得済みの商品詳細があれば、併せて保存する。交換要求を出さず、商品詳細へ戻る。
  - navigate: SCR-REDEMPTION-ENTRY-JA
  - params:
    - itemId: ${model.submission.itemId}
    - submissionId: ${model.submission.id}
  - stop
- case: allowed
  - description: 交換要求の直前に最新申込を消去する。
  - consume: SCR-REDEMPTION-ENTRY-JA.A-SubmitEntry.P2.success.latest = ${model.latest}
  - continue

#### P3: Process 交換を要求する
- server:
  - 識別子に固定した商品とポイントを使い、数量1で交換要求を1回送る。
- case: success
  - description: 受付番号を識別子別に保存し、選択商品、候補一覧、確認表示用の詳細を消去する。
  - discard: SCR-REDEMPTION-REVIEW-JA.A-OpenReview.P1.success.details
  - navigate: SCR-REDEMPTION-RECEIPT-JA
  - params:
    - itemId: ${model.submission.itemId}
    - submissionId: ${model.submission.id}
  - stop
- case: service-failure
  - description: 取引エラーを識別子別に保存する。取得済みの商品詳細があれば併せて保存し、商品詳細へ戻る。
  - navigate: SCR-REDEMPTION-ENTRY-JA
  - params:
    - itemId: ${model.submission.itemId}
    - submissionId: ${model.submission.id}
  - stop

### Section Notes

別タブで入力し直した場合

同じ会員が、同じセッションのタブAとBを使います。最初に、ポイントを指定できる同じ商品の詳細を両方のタブで開きます。残高は十分で、数量は1です。Aで100ポイントを入力して送信し、確認画面を開きます。確認画面GETが成功すると100ポイントが表示され、送信識別子T-Aが発行されます。Aの確認画面を開いたまま、途中で通常の商品詳細を開き直さないでください。商品詳細の A1.P1.regular でも新しい識別子が発行され、未処理のT-Aが失効するためです。各例はこの共通の状態から始めます。

Bの333ポイントの入力POSTが届き、確認画面GETはまだ処理されていない。 入力画面の A2.P2.success で最新申込が333に変わります。AからT-Aで確定します。識別子はまだ有効ですが、V1で100と333の不一致を検出し、ERR-ENTRY-CHANGED になります。A2.P2.rejected でエラー付きの商品詳細に戻ります。交換要求は 0回 です。

Bの333ポイントの入力後、確認画面GETが先に成功した。 A1.P1.success で333が表示され、新しいT-Bが発行されます。AからT-Aで確定すると、失効済みのため A2.P2.missing-context で商品一覧へリダイレクトします。交換要求は0回です。同じ初期状態からの別の例で、商品一覧GETより先にBからT-Bで確定すると、V1とV2を通過し、A2.P3.success で完了画面に進みます。333ポイントの交換要求が1回発生します。先に商品一覧GETを処理すると、最新申込、選択商品、確認表示用の詳細が消去されます。その後Bから確定しても A2.P2.missing-context で商品一覧へリダイレクトし、交換要求は0回です。

Bが同じ100ポイントを送り直した。 Bの確認画面GETの前にAで確定すると、V1とV2を通過し、A2.P3.success で完了画面に進みます。100ポイントの交換要求が 1回 発生します。Bの確認画面GETが先に成功すると、値が同じでも A1.P1.success でT-Bが発行され、T-Aは失効します。Aからの確定は A2.P2.missing-context で商品一覧に戻り、この場合の交換要求は 0回 です。

Aが成功済みの確定を再送する。 Aで100ポイントの交換に成功した後、別の申込を始めて新しい識別子を発行します。元の商品についてT-Aで再送すると、A2.P2.replay-success で同じ受付番号の完了画面を表示します。交換要求の追加は 0回 です。

Aが拒否済みの確定を再送する。 最初の例で入力変更エラーになった後、もう一度確認画面GETを成功させて新しい識別子を発行し、元の商品についてT-Aで再送します。A2.P2.replay-failure で同じエラー付きの商品詳細に戻ります。交換要求の追加は 0回 です。

Preview Scenarios では各画面の見本を確認できます。操作順ごとの結果、交換要求の回数、識別子の有効期間は、業務アプリの実装とレビューで確認する条件です。

## Screen Data

- item: object
  - source: 商品一覧から保持した選択商品と候補
  - scope: 会員の確認画面GETと初回確定で、選択商品または一致する候補を読む。商品一覧GETで選択商品を消去し、商品選択が成功すると選んだ商品を保存する。一覧の内容の取得に成功すると候補を置き換える。交換成功またはセッション失効で選択商品と候補を消去する。
  - fields:
    - id: string

- latest: object
  - source: 入力POSTで更新した最新申込
  - scope: 確認画面GETで復元し、初回確定で照合する。再入力で上書きし、交換要求の直前に消費する。商品一覧GET、商品選択の成功、またはセッション失効で消去する。
  - fields:
    - itemId: string
    - requestedPoint: integer

- confirmationDetails: object
  - source: 確認画面GETで最新申込と商品詳細から作り直した表示用の詳細
  - scope: 確認画面の表示で読む。確認画面GETが成功すると置き換える。通常の商品詳細GETで保存済みの詳細が置き換わることもある。商品一覧GET、商品選択の成功、交換成功、またはセッション失効で消去する。
  - fields:
    - requestedPoint: integer

- confirmed: object
  - source: 確認画面GETの成功時に発行した識別子に固定する商品とポイント
  - scope: 確定要求は商品IDと識別子を送る。初回確定で識別子に対応する固定値を読み、識別子を消費して検査と交換要求に使う。新規発行時には同じ操作の未処理分を破棄する。識別子が残っていても、商品と最新申込を取得できなければ初回確定には進まない。
  - fields:
    - itemId: string
    - requestedPoint: integer
    - submissionId: string

- submission: object
  - source: 確定POSTから受け取った商品IDと送信識別子
  - scope: 初回確定と再送で結果の照合に使い、完了画面または商品詳細へ渡す。識別子の固定値を消費した後も、同じ識別子で結果を参照する。
  - fields:
    - itemId: string
    - id: string

- savedResult: object
  - source: 初回確定で記録した成功または失敗の結果
  - scope: 同じセッション・会員・操作・商品・識別子での確定の再送および遷移先の画面表示で読む。次の識別子を発行しても保持する。個別の有効期限はなく、セッション失効で失う。
  - fields:
    - receiptNumber: string?
    - message: string?

## Preview Scenarios

### review-333
- state: reviewing
- samples:
  - E-Points: 333

## Validations

### V1:V-MatchingAmount 確認値と最新申込を照合する

- target: ${model.confirmed.requestedPoint}
- check: A2.P2で、識別子に固定したポイントが最新申込の ${model.latest.requestedPoint} と一致することを検査する。
- error code: ERR-ENTRY-CHANGED
- message: 入力したポイントが変わりました。もう一度確認してください。

### V2:V-ConfirmedAmount 確認値を再検査する

- target: ${model.confirmed.requestedPoint}
- check: V1を通過した後、確認値が1以上で、利用可能残高が分かる場合は残高以下であることを検査する。
- message: 確認したポイントと利用可能残高を確認してください。

## Business Rules

### R1:R-ConfirmedRedemption 確認したポイントで交換する

- description: 初回確定では、確認値と最新申込が一致し、確認値の再検査を通過したときに交換を要求する。交換要求には識別子に固定した値を使う。

## Error Codes

### ERR-ENTRY-CHANGED 入力変更

- business rule: R-ConfirmedRedemption
- target: 商品詳細のエラーメッセージ
- message: 入力したポイントが変わりました。もう一度確認してください。
- display: inline
