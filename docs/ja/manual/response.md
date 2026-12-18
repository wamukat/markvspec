# 送信から応答までを追う

[申込フォーム](../../../examples/editor/form-submit-flow.html)の送信先を `POST /subscriptions` と決めたとします。サービス名で書いてある処理を HTTP の仕様に変え、入力した2つの値をどの名前で送るか、送れなかったときと拒否されたときにどう戻るかを確認します。

## 送信する処理を差し替える

`A-SubmitRequest` の P1 はそのまま残します。P2 の見出しから次の操作の直前までを置き換えます。

```markdown markvspec-skip reason=requires-cross-section-context
#### P2: Process 申込を送信

- request:
  - method: POST
  - path: /subscriptions
  - params:
    - email: E-EmailInput.value
    - plan: E-PlanSelect.value
- case: sent
  - state: submitting
- case: send-failed
  - state: idle
  - display:
    - target: L-MessageArea
    - element: E-SubmitError
```

`params` の左は受信側が読む名前、右は値の出所です。送信先が未定で処理内容だけ合意できている段階では、元の例のように `server` の下にサービスの呼び出しと `params` を書き、`result` に処理から得られるものを記します。

`sent` の時点で分かるのは送信できたことまでです。ここで完了画面に移ると、後から重複を知らされた場合に訂正する場所がなくなります。

## 応答の条件を重ならないようにする

同じ画面の `A-HandleSubmitResponse` では `From` が `submitting`、`receive` の中は `response: A-SubmitRequest.P2.response` です。末尾の `.response` の前までが送信元の操作と処理番号です。

この例の `failure` は「4xx or 5xx」なので、重複を表す 409 も該当します。ここでは 409 はすべてメール重複を表す前提で、`failure` の範囲を狭めます。タイムアウトは登録されたか分からないため、無条件の再送を避ける例も加えます。

1. `## States` に `- unconfirmed` を追加し、次の専用案内を `L-Page` の `Items` の末尾に `- E-Unconfirmed` として配置します。
2. `## Elements` の末尾に次の定義を追加します。

```markdown markvspec-skip reason=requires-cross-section-context
### E-Unconfirmed Banner

- tone: warning
- text: 受付状況を確認できません。再送せず、申込履歴をご確認ください。
- visible when: unconfirmed
```

3. `L-Form` に `- hidden when: unconfirmed` を加えます。
4. `A-HandleSubmitResponse` の `case: failure` から `case: business-rule-violation` の直前までを次の内容にします。

```markdown markvspec-skip reason=requires-cross-section-context
- case: failure
  - response: 409 を除く 4xx、または 5xx
  - state: idle
  - display:
    - target: L-MessageArea
    - element: E-SubmitError
- case: timeout
  - response: 制限時間内に応答なし
  - state: unconfirmed
```

次の順でプレビューの状態とシナリオを調べます。各行で次の操作を始められるか、`From` と画面の両方を確認してください。

| 調べる表示 | そこに至る経路 | 確認すること |
|---|---|---|
| `idle-validation-error` | 送信前に不備 | メール欄に案内、P1 で停止 |
| `idle-submit-error` | P2 で送信できず | エラーバナー、再操作可 |
| `submitting` | 送信できた | フォームが無効、応答待ち |
| `idle-submit-response-error` | 一般の失敗応答 | エラーバナー、再操作可 |
| `idle-duplicate-email` | 409 | メール欄に重複の理由、訂正可 |
| `unconfirmed` | タイムアウト | 履歴を確認する案内、送信ボタンなし |

成功は `201 created` の `navigate: SCR-THANK-YOU` で確認します。遷移先に受付番号などが必要なら[次の画面に値を渡します](handoff.md)。

ここでは一般の失敗応答を受けた場合に登録が成立しないこと、履歴を別途確認できることを仮定しています。5xx でも登録済みになり得るなら、その応答を `unconfirmed` に振り分けます。再送時の重複防止や履歴への経路も実際のサービスと照合してください。

## 実際に送る名前と値を照合する

変更した原文を `response.vspec.md`、次の値を `values.json` として同じ場所に保存し、[CLI](cli.md) で確認します。

```json
{"elements":{"E-EmailInput":{"value":"a@example.com"},"E-PlanSelect":{"value":"Pro"}}}
```

```bash
markvspec validate response.vspec.md --fail-on-warnings
markvspec evaluate response.vspec.md values.json
```

`requests` の `A-SubmitRequest.P2` で、`params` に `email` と `a@example.com`、`plan` と `Pro` がそれぞれ対になって現れます。試しに `email: E-PlanSelect.value` と書くと、検査を通っても評価結果は `email` が `Pro` になります。確認したら参照先を戻します。

`ready: true` は与えた値から送信内容を組み立てられることを示します。評価では HTTP 通信は発生せず、P1 の入力検証や応答分岐も実行されません。

## 選んだ行だけフラグを送る

[興味のある項目を選ぶ例](../../../examples/editor/preferences.html)では、全行の ID と名前を送り、チェックした行だけフラグも送ります。

```markdown markvspec-skip reason=requires-cross-section-context
- request:
  - method: POST
  - path: /preferences
  - params:
    - interestList[].attrId: E-Id.value
    - interestList[].attrName: E-Name.value
    - interestList[].interestFlg: "1"
      - send when: E-InterestCheckbox.checked
```

`send when` はそのキーの下に1つ書きます。`.checked` は Checkbox で使います。各要素の `src` は `${data.interestList[].attrId}` のように送信キーと同じ行の範囲を指します。同じ配列で `[]` と固定の `[0]` を混ぜません。

原文を `preferences.vspec.md` として保存し、次を `rows.json` に入れて `markvspec evaluate preferences.vspec.md rows.json` を実行します。

```json
{"rows":{"interestList":[{"E-Id":{"value":"A"},"E-Name":{"value":"音楽"},"E-InterestCheckbox":{"checked":false}}]}}
```

`interestList[0].interestFlg` は `omitted` です。`true` にすると `send` で文字列 `"1"` になります。値がないときの `blocked` は条件が偽と決まった場合とは区別します。処理全体の `when` や `skip when` で送らない場合は `skipped` になります。[質問と選択肢のような二重の配列](../../../examples/editor/question-options.html)は仕様に書けますが、評価では入れ子の行を展開できず `blocked` になります。

## 画面の一部を更新する

[プロフィール更新の例](../../../examples/editor/profile-page-with-template.html)では、プロフィールの取得に成功した場合だけ次を指定します。

```markdown markvspec-skip reason=requires-cross-section-context
- case: success
  - response: 200 partial HTML
  - state: idle
  - display:
    - target: L-ProfileSummaryHost
    - partial: PRT-PROFILE-SUMMARY
  - stop
```

`target` は親画面の領域、`partial` はそこに出す部分仕様です。親の `idle` が部分仕様の `loaded` に対応すること、失敗時の `fetch-error` でも再取得を開始できることを[合成後の画面](reuse.md)で確認します。初回に複数の領域を同時に取得する場合は[並行処理の例](load.md)へ進みます。
