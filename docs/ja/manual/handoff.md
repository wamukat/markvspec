# 次の画面に値を渡す

確認画面から「戻る」を選ぶと入力を復元し、申込を確定したら下書きを消して結果だけを完了画面へ渡します。戻って何度も読める値と、一度表示したら使い終わる値を分けて書きます。

新しいフォルダー `flow` を作り、各ページの **Download** で原文を保存します。後半の確認には [CLI](cli.md) を使います。

- [入力画面](../../../examples/editor/enroll.html) → `enroll.vspec.md`
- [確認画面](../../../examples/editor/review.html) → `review.vspec.md`
- [完了画面](../../../examples/editor/receipt.html) → `receipt.vspec.md`

## 戻っても入力を残す

入力画面の `## Screen Data` で `draft` を見つけます。`source` は値の出所、`scope` はどこまで使うか、`fields` は受け渡す項目です。

```markdown markvspec-skip reason=requires-cross-section-context
- draft: object
  - source: external Profile contract
  - scope: Through confirmation
  - fields:
    - name: string
```

確認画面に進む `A-Go` の P1 で、この値を `draft` という名前で保存します。

```markdown markvspec-skip reason=requires-cross-section-context
- case: next
  - save: draft = ${model.draft}
  - navigate: SCR-REVIEW
```

`save` の左側は保存名、右側は今の画面のデータです。`navigate` はどこへ進むかだけを指定します。保存先の識別には **画面 ID・操作 ID・処理番号・結果名・保存名** を使います。この例では `SCR-ENROLL.A-Go.P1.next.draft` です。

確認画面で読み込むときは、`restore` の左辺に上の識別子、右辺に確認画面の受け取り先 `${model.draft}` を書きます。

```markdown markvspec-skip reason=requires-cross-section-context
- case: read
  - restore: SCR-ENROLL.A-Go.P1.next.draft = ${model.draft}
  - stop
```

`restore` は保存した値を残すので、入力画面に戻ったときも `back` で同じ値を読めます。一方、確認画面で申込が拒否されたときは `rejected` で `attempt` に保存し、入力画面の `retry` から読みます。拒否されたときに元の `next.draft` を読んでしまうと、両方とも同じ型なので検査を通っても古い値を表示しかねません。

## 確定したら下書きを消す

確認画面の `accepted` と完了画面の `first` を並べます。

```markdown markvspec-skip reason=requires-cross-section-context
- case: accepted
  - save: completion = ${model.receipt}
  - discard: SCR-ENROLL.A-Go.P1.next.draft
  - navigate: SCR-RECEIPT
```

```markdown markvspec-skip reason=requires-cross-section-context
- case: first
  - consume: SCR-REVIEW.A-Go.P1.accepted.completion = ${model.receipt}
  - stop
- case: redisplay
  - description: 申込を再送せず現在の結果を表示する。
  - stop
```

`discard` は保存した値を取り除き、`consume` は読み込んだ後に取り除きます。再表示では再び `consume` せず、既に受け取った値を使います。別の保存名 `attempt` まで自動的に消えるわけではありません。拒否後の再申込でどの値をいつ消すかも決めておきます。

この例の `first` と `redisplay` は操作の分岐名です。名前だけで初回の判定や自動実行が行われるわけではありません。画面を開いたときに実行する要件は[初回表示の処理](load.md)に書きます。保存場所や有効期限、直接アクセスで値がない場合の扱いもサービス側と決めます。

## 3画面の項目を照合する

`flow` の親フォルダーで次を実行します。

```bash
markvspec export project-summary flow --out report --fail-on-warnings
```

`report/project-summary.md` の `Diagnostics` で、参照元のファイルと行を確認します。試しに完了画面の `accepted.completion` だけを `accepted.result` に変えて再出力し、`Missing or ambiguous publication` が出ることを確認して元に戻します。保存後に同じ集計コマンドをもう一度実行します。新しい `Diagnostics` からその診断が消えたことを確認してください。保存元の画面が対象に含まれない場合や、画面 ID が重複している場合も調べます。

識別子が合っていても、受け取る画面が必要とする項目を渡せなければ修正が要ります。

- 送信側と受信側の項目名と型をそろえます。送信側が `string?` なら `null` の可能性があるので、受信側で必ず文字列とみなすことはできません。
- `receipt.number` は `string?` です。受付番号がない場合は `"number":null` とします。項目そのものを省略する場合とは異なります。
- `mail` と `social` は `required when: ${model.receipt.number} != null` です。番号があるときは両方必要です。送信側で条件付きなら受信側の条件も照合します。
- `source` が `external ` で始まり、外部にしか定義がない項目には `Unverified external field` が出ることがあります。外部仕様で型と供給条件を確認してください。

## 受け取った後の値を確かめる

次の2ファイルを `flow` の親フォルダーに作ります。最初の `accepted.json` は、下書きが残っていて受付番号はまだない場合です。

```json
{
  "transferCase": "A-Go.P1.accepted",
  "model": {"receipt":{"number":null,"failed":false}},
  "handoffs": {"SCR-ENROLL.A-Go.P1.next.draft":{"name":"青木"}}
}
```

```bash
markvspec evaluate flow/review.vspec.md accepted.json
```

結果の `transfer.handoffs` には `completion` だけが残ります。この値を次の入力の `handoffs` に写したものが `first.json` です。評価ごとに入力を用意します。

```json
{
  "transferCase": "A-Go.P1.first",
  "handoffs": {
    "SCR-REVIEW.A-Go.P1.accepted.completion": {"number":null,"failed":false}
  }
}
```

```bash
markvspec evaluate flow/receipt.vspec.md first.json
```

`transfer.status` は `applied`、`transfer.model.receipt` に結果が入り、`transfer.handoffs` は空になります。ここで `handoffs` を空にして同じ `first` を指定すると `Missing payload` です。再表示を試すには、最初に `applied` になった結果の `transfer.model` を `model` に写し、`transferCase` を `A-Go.P1.redisplay` に変えます。

例えば次を `redisplay.json` に保存し、`markvspec evaluate flow/receipt.vspec.md redisplay.json` を実行します。

```json
{"transferCase":"A-Go.P1.redisplay","model":{"receipt":{"number":null,"failed":false}},"handoffs":{}}
```

`transfer.status` が `applied` になり、`transfer.handoffs` が空でも `transfer.model.receipt` に前回の結果が残ります。

受け取った値で何が表示されるかは、[表示式を別に評価します](views.md#表示式と画面データ)。上の `redisplay.json` の `model` だけを残した `{"model":{"receipt":{"number":null,"failed":false}}}` を `notice.json` に保存し、`markvspec evaluate flow/receipt.vspec.md notice.json` を実行します。`display` で `E-Notice` の `result.value` が `email` になることを確認します。

値を渡す画面を増やしたら、[プロジェクト全体で参照と診断を確認](project.md)します。

## 別タブからの入力と確定を照合する

確認画面に残っているポイントは、別タブで入力し直した後も交換に使えるでしょうか。[ポイント交換の入力](../../../examples/08-contracts/redemption-entry-ja.vspec.md)、[ポイント交換の確認](../../../examples/08-contracts/redemption-review-ja.vspec.md)、[ポイント交換の完了](../../../examples/08-contracts/redemption-receipt-ja.vspec.md) を開きます。「ポイント交換の確認」の Actions 末尾にある **別タブで入力し直した場合** を探してください。各例は同じ前提から始まります。

自分の画面仕様書を直すときは、`Screen Data` の `source` と `scope` を Actions と照合し、値を作る操作、読む操作、値が消える条件を確かめます。入力画面では、同じ公開パスへの `save` が最新申込を上書きする箇所を探します。確認画面では `restore` が値を残して読む箇所を探し、表示用の詳細、最新申込、識別子に固定した値を見比べます。初回確定でどの値を照合し、どれを `consume` で読んでから取り除くか、どれを `discard` で破棄するかをたどり、再送で先に読む保存済み結果も確かめます。補足では、別タブの入力 POST 後に確認 GET を挟む場合と挟まない場合や、再送する場合の分岐、遷移先、交換に使う値と要求回数を見比べてください。

[受け渡しの検査](../reference/actions.md#ケースごとの画面間データ)では公開パスや項目の型を照合できます。操作順、識別子の有効性、交換結果と要求回数は、補足の期待結果を Actions と検証定義に照らし合わせ、業務アプリ側で確認します。
