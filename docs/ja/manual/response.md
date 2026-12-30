# 送信から応答までを追う

申し込みを送った後、返事を待つ間にもう一度ボタンを押せると、二重に申し込むおそれがあります。送信できたかどうかと、申し込みが受理されたかどうかを別々の操作で扱い、応答待ちの間はフォームを無効にします。メールアドレスの重複を知らされたときにその場で訂正できるよう、受理の返事が来てから完了画面に進みます。

白紙から作った画面に初めて送信と受信を書く方は、すぐ下の実習へ進みます。既に送信がある画面に検査を加える方は、[受信した入力をサーバーで検査し、欄ごとにエラーを出す作例](checks.md#submitted-field-checks)へ。既に検査がある[申込フォームの送信先を変更する場合](#送信する処理を差し替える)はリンク先へ進んでください。

既存の画面が送信後に `submitting` に入り、応答後にその状態を抜けるなら、再操作を止めるにはフォームを囲む Layout に `- disabled when: submitting` を足すだけです。既存の送信処理を使い、`idle` の図では操作でき、`submitting` の図では入力欄と送信ボタンが無効になることを確かめます。

## 白紙から作った画面に送信と受信を加える

[申込フォームを置く](screen.md#申込フォームを置く)で作った `apply.vspec.md` を開きます。メールとプランを送り、受理されたら完了画面へ進む例です。

ブラウザーだけで試すときは、この手順を開いたまま、別のタブで[原文の入力欄](screen.md#原文を確認する)を開きます。作成済みの原文が入ったタブがあれば、そのまま使います。そこで原文を編集し、変更のたびに **状態ごとの図を作る** を押してください。ページを離れる前に、編集した原文全体を手元にコピーします。

1. `## States` の `- idle*` の下に `- submitting` を追加します。
2. `### L-Form 申込欄` の `- stack` の下に `- disabled when: submitting` を追加します。画面幅ごとに配置を作った場合は、どちらの `L-Form` にも追加します。
3. `### E-Apply Button` の `- variant: primary` の下に `- action: A-Apply` を追加します。
4. ファイル末尾に次を追記します。利用開始日も追加済みなら、`plan` と同じ深さに `- start: E-Start.value` を加えます。

```markdown markvspec-skip reason=requires-cross-section-context
## Actions

### A-Apply 申し込む

#### From
- idle

#### P1: Process 申込を送信
- request:
  - method: POST
  - path: /subscriptions
  - params:
    - email: E-Email.value
    - plan: E-Plan.value
- case: sent
  - state: submitting
- case: send-failed
  - state: idle

### A-Receive 受付結果を確認する

#### From
- submitting

#### P1: Process 応答を受け取る
- receive:
  - response: A-Apply.P1.response
- case: success
  - response: 201 created
  - navigate: SCR-THANK-YOU
- case: rejected
  - response: 400 invalid input
  - state: idle
```

`submitting` の図では入力欄と「申し込む」が無効になります。[後から配置を増やす](layout.md)ときも、幅ごとに `L-Form` の無効化を確かめます。ブラウザーの入力欄では図だけが表示されるため、失敗時の戻り先は原文で確認します。`A-Apply` の `send-failed`（送信できなかった場合）と `A-Receive` の `rejected`（送信後に 400 が返った場合）はどちらも `state: idle` です。VS Code では操作の詳細でも照合できます。この例では失敗の案内を省いています。[表示先と文言](actions.md#表示する場所と内容を選ぶ)は各 `case` に追加できます。

`A-Apply.P1.response` の `P1` は**送信した工程**です。入力検査を先頭に追加して送信を P2 に移したら、受信元も `A-Apply.P2.response` に変えます。受信側の工程番号は P1 のままで構いません。

ブラウザーまたは VS Code 拡張だけで続ける場合は、次の CLI での確認を飛ばして[同じ申込画面に空欄の検査を加える](#同じ申込画面に空欄の検査を加える)へ進みます。

<div id="送信の条件を確かめる"></div>

### 工程の条件と送信候補を CLI で確かめる

`From` は操作の開始状態を表します。`evaluate` は操作できるかを判定せず、工程の送信候補を調べます。

[CLI](cli.md) で次の二つを確認できます。まず `markvspec validate apply.vspec.md --fail-on-warnings` で記述の誤りを調べます。次に以下を `values.json` として同じフォルダーに保存し、`markvspec evaluate apply.vspec.md values.json` で送る値を確認します。

```json
{"state":"idle","elements":{"E-Email":{"value":"a@example.com"},"E-Plan":{"value":"標準"}}}
```

利用開始日も送る場合は、`elements` の中で `"E-Plan":{"value":"標準"}` の直後に `,"E-Start":{"value":"2027-04-01"}` を加えます。

出力の `requests` で `step` が `A-Apply.P1` の項目を探します。`params` のメールとプランの `status` はどちらも `send` です。`state` を `submitting` に変えても、結果は変わりません。

工程自体にも条件を付けてみましょう。`- request:` の直前に同じ深さで `- when: idle` を足します。もう一度実行すると、`submitting` では両方が `skipped`、`idle` に戻すと `send` になります。実際の通信は発生しません。

### 同じ申込画面に空欄の検査を加える

上の手順で送信と受信を加えた `apply.vspec.md` を使います。[入力済みの例](elements.md#空欄と入力済みを区別する)で `E-Email` に `- initial value: hana@example.jp` を追加した場合は、先にその行を削除します。エラーの分岐を選んでも、入力欄の初期値は消えません。ブラウザーの入力欄で作業する場合は、ページを離れる前に原文全体を手元にコピーしてください。

この例の `V-Email` は [`run`](../reference/validations.md#validation-run) を省略しているため、検査場所は未指定です。P1 が送信前にあることは検査の順序を示します。ブラウザーで検査する設計なら `run: client`、サーバーで検査する設計なら `run: server` を `V-Email` に指定します。

1. `A-Apply` の `#### P1: Process 申込を送信` を `#### P2: Process 申込を送信` に変えます。`A-Receive` の `response: A-Apply.P1.response` も `response: A-Apply.P2.response` に変えます。受信側の見出しは P1 のままです。
2. 変更した **送信側の P2 の直前** に次の検査を挿入します。`invalid` ではメール欄に理由を出して止まり、`valid` でだけ送信へ進みます。

```markdown markvspec-skip reason=requires-cross-section-context
#### P1: Process メールアドレスを検査

- receive:
  - validation: V-Email.result
- case: invalid
  - display:
    - target: E-Email.error
    - message: V-Email.messages
  - stop
- case: valid
  - continue
```

3. ファイルの末尾に、空欄の図と必須検査を追加します。

```markdown markvspec-skip reason=requires-cross-section-context
## Preview Scenarios

### empty-email

- state: idle
- cases:
  - A-Apply.P1.invalid

## Field Validations

### V1:V-Email メールアドレスの必須検査

- target: E-Email
- constraints:
  - required:
    - message: メールアドレスを入力してください。
```

4. VS Code では `apply.vspec.md` を保存し、**MarkVSpec: Open Preview** を実行して **状態ビュー** を開きます。ブラウザーでは変更した原文全体を[原文の入力欄](screen.md#原文を確認する)に貼り、**状態ごとの図を作る** を押します。`idle` ではエラーがなく、`empty-email` ではメール欄に「メールアドレスを入力してください。」と出ます。`submitting` ではメール欄、プラン、「申し込む」が無効です。

状態ビューは各場面の表示例です。実際に入力して検査を実行する画面ではありません。空欄で送信しないことは、原文の `A-Apply` で P1 の `invalid` に `stop` があり、`request:` が P2 にあることを確かめます。送信候補をもう一度調べる場合も `A-Apply.P2` を見ます。

<div id="送信する処理を差し替える"></div>

## 別の申込フォームで送信処理を HTTP に変える

`apply.vspec.md` は保存して閉じます。ここからは別の[申込フォーム](../../../examples/editor/form-submit-flow.html)を使います。この作例では送信後に `submitting` に入り、`L-Form` の `- disabled when: submitting` で再操作を止めています。自分の画面にも同じ応答待ち状態があり、再操作だけを止めたい場合は、既存の送信処理を使い、フォームを囲む Layout にこの条件を追加します。

送信先も変更する場合は、`POST /subscriptions` を例に、サービス名で書いてある処理を HTTP の仕様に変えます。入力した2つの値をどの名前で送るか、送れなかったときと拒否されたときにどう戻るかを確認します。

この見本で送信する操作は、原文の `A1:A-SubmitRequest` です。処理表では `A1` で探せます。P1 はそのまま残し、P2 の見出しから次の操作の直前までを置き換えます。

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

この例では 409 をメール重複として扱い、一般エラーの `failure` から除いています。5xx では登録が成立しないと仮定します。ここに、登録が成立したか分からないタイムアウトを加えましょう。利用者が結果を確認せず再送するのを防ぐためです。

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

ブラウザーで編集した場合は **Download** で原文を保存します。編集画面は初期表示だけなので、[VS Code のプレビュー](editor.md)か[保存した原文から出力した PDF](share.md)を開きます。

まず仕様書の **Action Details**（アクション詳細）で `A-HandleSubmitResponse` を探します。**receive**（受信）で送信元が A1 の P2 だと確かめます。`failure` の応答条件が `409 を除く 4xx、または 5xx`で、409 を受け取るのは `business-rule-violation` だけだと確認してください。除外を書き忘れても、次の図ではシナリオが分岐を指定するため、重複を見抜けません。

次の順でプレビューの状態とシナリオを調べます。各行で次の操作を始められるか、**Start state**（原文の `From`）と画面の両方を確認してください。

| 調べる表示 | そこに至る経路 | 確認すること |
|---|---|---|
| `idle-validation-error` | 送信前に不備 | メール欄に案内、P1 で停止 |
| `idle-submit-error` | P2 で送信できず | エラーバナー、再操作可 |
| `submitting` | 送信できた | フォームが無効、応答待ち |
| `idle-submit-response-error` | 一般の失敗応答 | エラーバナー、再操作可 |
| `idle-duplicate-email` | 409 | メール欄に重複の理由、訂正可 |
| `unconfirmed` | タイムアウト | 履歴を確認する案内、送信ボタンなし |

成功は `201 created` の `navigate: SCR-THANK-YOU` で確認します。遷移先に受付番号などが必要なら[次の画面に値を渡します](handoff.md)。

ここでは一般の失敗応答を受けた場合に登録が成立しないこと、履歴を別途確認できることを仮定しています。5xx でも登録済みになり得るなら、該当する応答を `failure` から除き、`unconfirmed` に振り分けます。再送時の重複防止や履歴への経路も実際のサービスと照合してください。

<div id="実際に送る名前と値を照合する"></div>

## evaluate で送信予定の名前と値を照合する

ここまでの図と処理表で、申込フォームを再操作できる条件を確認できます。送信予定のキーや値も照合したいときは、この節の CLI 手順を使います。

<details>
<summary>申込フォームの送信予定値を評価する</summary>

元の見本と同じ画面 ID なので、集計対象外の新しいフォルダーを作ります。変更した原文を `response.vspec.md`、次の値を `response-values.json` としてそこに保存し、[CLI](cli.md) で確認します。

```json
{"elements":{"E-EmailInput":{"value":"a@example.com"},"E-PlanSelect":{"value":"Pro"}}}
```

```bash
markvspec validate response.vspec.md --fail-on-warnings
markvspec evaluate response.vspec.md response-values.json
```

`requests` の `A-SubmitRequest.P2` で、`params` に `email` と `a@example.com`、`plan` と `Pro` がそれぞれ対になって現れます。試しに `email: E-PlanSelect.value` と書くと、検査を通っても評価結果は `email` が `Pro` になります。確認したら参照先を戻します。

`ready: true` は与えた値から送信内容を組み立てられることを示します。評価では HTTP 通信は発生せず、P1 の入力検証や応答分岐も実行されません。

</details>

<div id="選んだ行だけフラグを送る"></div>

### 全行の ID と名前に、選択行だけフラグを加える

<details>
<summary>別の作例で行ごとの送信条件を評価する</summary>

[興味のある項目を選ぶ例](../../../examples/editor/preferences.html)では、全行の ID と名前を送り、チェックした行だけフラグも送ります。工程全体の実行条件とは別に、`request.params` でフラグのキーに条件を付けます。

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

`interestList[0].interestFlg` は `omitted` です。`true` にすると `send` で文字列 `"1"` になります。条件が偽なら値を読まず、そのキーだけを省きます。ただし、宣言した項目の値がない場合と、項目そのものが未定義の場合は異なります。未定義の `E-Bad.value` を書けば、条件が偽でも仕様の検査でエラーになります。条件を判定できない場合や、送る値が未指定または `null` の場合は `blocked` になります。`0`、`false`、空文字は送信できます。処理全体の `when` や `skip when` で送らない場合は `skipped` になります。[質問と選択肢のような二重の配列](../../../examples/editor/question-options.html)は仕様に書けますが、評価では入れ子の行を展開できず `blocked` になります。

</details>

## 画面の一部を更新する

別の作例で、応答後に画面の一部だけを更新する場合を確認します。[プロフィール更新の例](../../../examples/showcase/profile-page-with-template.html)では、プロフィールの取得に成功した場合だけ次を指定します。

```markdown markvspec-skip reason=requires-cross-section-context
- case: success
  - response: 200 partial HTML
  - state: idle
  - display:
    - target: L-ProfileSummaryHost
    - partial: PRT-PROFILE-SUMMARY
  - stop
```

`target` は親画面の領域、`partial` はそこに出す部分仕様です。親の `idle` が部分仕様の `loaded` に対応すること、失敗時の `fetch-error` でも再取得を開始できることを[合成後の画面](reuse.md)で確認します。

差し替える断片の名前まで伝える場合は、工程に次の指定を加えます。更新方法は `replace` に対応しています。

```markdown markvspec-skip reason=requires-cross-section-context
- update:
  - target: L-ProfileSummaryHost
  - mode: replace
  - fragment: profileSummary
```

更新する領域の外に入力欄がある場合は、入力途中で領域を差し替えても値が残るか、実装した画面で確認します。

画面内の値を変える場合も、工程に変更を書けます。宣言済みの整数をリセットするなら `- model: ${model.total} = 0`、説明欄を閉じるなら `- view: ${view.showHelp} = false` です。プレビューでは代入を実行しません。

- 説明欄を閉じた図を作るには、`## View Context Samples` に `### closed` を作り、`- ${view.showHelp}: false` を書きます。[追加のシナリオ](views.md)で `- view: closed` を指定します。
- 合計が 0 のときの表示式を確かめるには、`value: ${model.total}` を持つ要素を用意し、[CLI の評価](../reference/cli.md#評価)に `{"model":{"total":0}}` を渡します。その要素の `display` の行で `result.value` が `0` か確認します。シナリオの `model` に整数は指定できません。

初回に複数の領域を同時に取得する場合は[並行処理の例](load.md)へ進みます。
