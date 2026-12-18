# アクション

「Sign in」を押しても、入力漏れがあれば送信を止めます。送信できても、パスワードが違えばログインできません。送信と応答を別々のアクションに分けると、いつ認証中の表示に切り替え、どの結果でホーム画面へ進むかを決められます。

受け取った設計書で送信結果やエラーの表示先を探すときは、[HTML・PDF の読み方](../reference/output.md)を参照してください。

[Login](../../../examples/showcase/login-basic.html) のファイルで `E-SignInButton` の `action: A-SubmitLogin` から順にたどります。プレビューでは処理の定義と表示結果を確認できます。実際の認証要求は送りません。

<div id="まずこれだけ"></div>

## 送信と応答をたどる

1. **入力を確認する。** `A-SubmitLogin` は `idle` で始まります。`P1` で [`V-LoginForm` の判定](./validation.md)を受け取り、`invalid` ならメッセージを表示して停止します。`valid` なら `P2` に進みます。
2. **送信する。** `P2` は `POST /login` にメールアドレス、パスワード、ログイン保持の選択を送ります。`send-failed` なら `idle` に戻ります。`sent` で[認証中](./states.md)に移っても、まだログインは確定していません。
3. **応答を読む。** `A-HandleLoginResponse` の `P1` が `A-SubmitLogin.P2.response` を受け取ります。`200` なら `SCR-HOME` へ進み、`401` なら `idle` に戻って `L-MessageArea` に `E-AuthErrorBanner` を表示します。

英語の作例で **Sign in** の横にある **A1** を手がかりに、処理の詳細を見ます。**P1 Check validation** の `invalid` は **stop process** で終わります。

![入力漏れなら L-MessageArea に E-ValidationMessage を表示し、処理を停止](../../assets/walkthrough/login-invalid.png)

入力がそろっていれば、**P2 Submit login** の `sent` から **A2** の **P1 Handle response** に進みます。ホームへの移動が書かれているのは、応答を受け取る側です。

![Submit login の sent は authenticating に進み、send-failed は idle に戻る](../../assets/walkthrough/login-submit.png) ![Handle response は 200 でホームへ進み、401 でエラーを表示する](../../assets/walkthrough/login-response.png)

### 入力漏れがあれば送信を止める

[Login のファイル](../../../examples/showcase/login-basic.html)から、`A-SubmitLogin` の最初の処理を抜粋します。`receive` で受け取るのは入力検証の結果です。

```markdown markvspec-skip reason=requires-actions-context
#### P1: Process Check validation
- receive:
  - validation: V-LoginForm.result
- case: invalid
  - description: required field missing
  - display:
    - target: L-MessageArea
    - element: E-ValidationMessage
  - stop
- case: valid
  - description: all required fields are valid
  - continue
```

入力漏れのときは `stop` で処理が終わります。**State Views** で `idle-validation-error` を探します。図に「Message area」の枠しか見えないときも、**Display Content Spec** の `E-ValidationMessage` で文言を確認できます。`continue` を通ったときだけ、次の `P2` がログイン要求を送ります。

<div id="書く判断"></div>

<div id="よく使う形"></div>

## 自分の画面に書くとき

操作の起点はボタンの `action`、初回表示などの起点は `## Events` に書きます。`#### From` で開始できる状態を絞り、`#### P1: Process ...` に処理を書きます。送信は `request`、受け取りは `receive`、結果ごとの処理は `case` に分けます。

前の結果が必要なら工程を順に並べます。プロフィールとポイントを別々に取得し、両方を見て表示を決めるなら、[並列工程と集約](../reference/actions.md#parallel-and-resolve)を参照してください。

## 遷移とエラーをどこに書くか

ログインの `401` はメッセージ領域に表示しました。登録済みのメールアドレスを示す `409` なら、修正する欄の下に表示します。[受信と結果の書き分け](../reference/actions.md#receive-and-result)を確認し、[フォーム送信例](../../../examples/showcase/form-submit-flow.html) の
`A-HandleSubmitResponse` の P1 から、登録成功とメールアドレス重複の分岐を抜粋します。
分岐ごとに結果を書き、判定の理由と表示文言は ID で参照します。

```markdown markvspec-skip reason=requires-actions-context
- case: success
  - response: 201 created
  - navigate: SCR-THANK-YOU
- case: business-rule-violation
  - response: 409 duplicate email
  - business rule: R-EmailMustBeUnique
  - error code: ERR-EMAIL-ALREADY-REGISTERED
  - state: idle
  - display:
    - target: E-EmailInput.error
    - message: R-EmailMustBeUnique.messages
```

| 変更したい内容 | 修正する箇所 |
| --- | --- |
| 成功後の行き先 | `success` の `navigate`。業務ルールに遷移先を転記しません。 |
| 重複とみなす条件 | Business Rules の `R-EmailMustBeUnique` に業務上の条件を書きます。応答の判別方法が変わるときは P1 の `response` も確認します。 |
| エラー文言 | 同じルールの `messages` を直します。表示処理は `R-EmailMustBeUnique.messages` を参照します。 |
| 表示場所 | `business-rule-violation` の `display.target`。入力欄に付ける場合は `E-EmailInput.error` です。 |

Error Codes の `ERR-EMAIL-ALREADY-REGISTERED` は、エラー一覧だけでも読めるように
`business rule` に加えて `message`、`target`、`display` を再掲します。
この例の一覧の文言と表示先は、ルールや処理から自動転記されません。文言・表示場所の変更時には一覧も更新します。

VS Code プレビュー、静的 HTML、PDF のワイヤーフレームで、次のシナリオを比較します。
メール欄の下に出る文言を確認してください。仕様表には他の結果も掲載されます。

- **入力漏れ**（`idle-validation-error`）では、`A-SubmitRequest.P1.invalid` が `V-SubmitRequest.messages` を参照します。
- **登録済み**（`idle-duplicate-email`）では、`A-HandleSubmitResponse.P1.business-rule-violation` が `R-EmailMustBeUnique.messages` を参照します。
- `idle`、`idle-submit-error`、`idle-submit-response-error` では、メール欄にどちらのメッセージも表示しません。

Action Details の `A-HandleSubmitResponse` → `409 duplicate email` で
`E-EmailInput.error` と `R-EmailMustBeUnique.messages` を確認し、
Error Codes で同じルールと対象を持つ ER1 の文言を読みます。
遷移先を変えるときは、シナリオの `cases` が指す結果をたどり、[その結果の `navigate`](../reference/actions.md#navigation) を直します。

<div id="080-で受信と送信を分ける"></div>

## 受信と送信を分ける

[Catalog](../../../examples/showcase/catalog.html) を開き、一覧にアクセスしてから、利用者がボタンを押す前までに何回データを取りに行くかを確かめます。

1. **入口を見つける。** `## Entry Points` の `GET route` は、画面を開いたときの `GET /catalog` で検索条件を受け取ります。この要求をもう一度送る必要はありません。
2. **アクセス権を確認する。** `## Events` の `page.load: A-Prepare` から `A-Prepare` の `P1` に進みます。`server` は初回の要求を処理している途中の判定です。
3. **分岐ごとに追加の要求を数える。** `allowed` では `loading` の画面を返し、`after initial display: A-Content` から `GET /content` を **1回** 送ります。`denied` は `/signin` への遷移と `stop` で終わるので、`/content` の取得は **0回** です。

設計書の **Action Details** で `A-Content` の要求先を確認します。`A-Receive` はその応答を受け取るだけです。表示後に条件を変える `A-Filter` の要求は、初回の取得には含めません。実際の回数は実装したアプリの通信記録で確かめます。

## 画面をまたいで値を渡す

[Enroll](../../../examples/showcase/enroll.html) の `next` で `save: draft = ${model.draft}` を実行します。[Review](../../../examples/showcase/review.html) の `read` は `restore: SCR-ENROLL.A-Go.P1.next.draft = ${model.draft}` で元の値を残して読みます。成功時には完了情報を保存し、`discard` で下書きを破棄します。[Receipt](../../../examples/showcase/receipt.html) の `first` で `consume` すると、同じ情報はもう消費できません。

関連文書をまとめて検証し、保存先や有効期限は実装側とも照合してください。[受信・送信・受け渡しの仕様](../reference/actions.md)

## 見る例

- [URL で受け取ったページ番号を補正する](./screen-data.md#受信結果を-cli-で確かめる)
- [選択した行のフラグだけを送る](./migration.md#送信を省く項目を行ごとに決める)

- [Form Submit Flow](../../../examples/showcase/form-submit-flow.html)
- [Display Updates](../../../examples/showcase/display-effects.html)
- [シナリオ](./scenarios.md)
- [アクションリファレンス](../reference/actions.md)

旧記法の `- From` や `- Process P1` を見つけたら、[移行例](./migration.md)で修正前後の診断を比較できます。
