# 仕様書から操作の結果を読み取る

受け取った HTML・PDF に **2　状態と操作**（**2　Views and controls**）があれば、[画面設計書の図から失敗時の処理を読む](share.md#受け取った画面設計書の図から失敗時の処理を読む)に進みます。申込フォームの表示例では、図の上の「処理分岐」（**Branch**）が手掛かりです。**状態ビュー**（**State Views**）がある通常形式は、このページで読み進めます。

「登録済みのメールアドレスで申し込むと、どこに何が表示されるか」を調べてみましょう。[申込フォームの PDF](../../../docs-site/public/manual-files/form.pdf) か [ブラウザーで見る見本](../../../examples/showcase/form-submit-flow.html)を開きます。PDF があれば、原文や編集環境は不要です。

<div id="受け取ったものから読み始める"></div>

## 手元の資料から読み始める

| 手元にあるもの | 最初に探す場所 |
| --- | --- |
| PDF・紙 | 画面名と ID を確認し、**State Views**（状態ビュー）の画面図を探します。PDF なら検索で `Wireframe`、紙なら目次の節名を目印にします。ページをまたいだら状態名も照合します。 |
| HTML | ブラウザーで開き、目次の **State Views** へ移動します。状態遷移図が表示されないときも **State Transitions** の表で移動元と移動先を読めます。 |
| `.vspec.md` | テキストエディターで表示名を検索し、`Items` で見つかった場合は行末の ID（例 `E-EmailInput`）を `## Elements` で探します。ボタンの定義に移り、`action:` の値を `## Actions` で探します。画面と並べるには [VS Code のプレビュー](editor.md)を使います。 |
| 画面図の画像だけ | 読める表示名や番号と状態名を控えます。処理の根拠が写っていなければ、同じ版のアクション詳細と該当する状態の画面図を依頼します。 |

以下では英語の見本の見出しを使います。画面 ID は `SCR-FORM-SUBMIT-FLOW` です。見本の PDF では第5節が画面図、第6節がアクション詳細、第9節が業務ルールです。同じ項目の説明が後の図で省略されていたら、最初の図の表に戻ります。

## ボタンから送信処理を探す

1. **State Views** の `desktop` で、`idle` に `initial` と付いた最初の画面図を見ます。これが初期表示です。Plan の下の「Submit」（編集後は「申し込む」）に **4** と **A1** の印があります。
2. 同じ状態の **Display Content Spec** で **4** を探すと、ボタンの ID は `E-SubmitButton` です。**A1** は操作を表します。**State Transitions** の `A1 Submit request` から処理名も分かります。
3. **Action Details**（アクション詳細）で `A-SubmitRequest` の **Trigger** が `E-SubmitButton.click`、**Start state**（開始状態）が `idle` であることを確認します。これで、待機中にこのボタンを押すと始まる処理だと分かります。
4. 送信先は同じ **Action Details** で **A1 の P2** を見ます。`SubscriptionService.create()` に `email` と `plan` を渡します。

見本の **Input Form Spec** で **Required** は Email が `yes`、Plan が `no` です。空欄のときにどこで送信を止め、何を表示するかは A1 の P1 と V1 で確認します。

**L2** はフォームの配置範囲です。**Layouts** で `disabled: submitting` を確認できます。**F1** は値をまとめるグループで、**Form Groups** を見ると対象は Email と Plan です。印が省略された資料では、表示名から表を引いて ID で照合します。

PDF の **Properties**（属性）で **F1** を探すと、グループの ID は `F-SubmitRequest` です。属性欄の `-` は、この表に追加で載せる指定がないことを表します。入力欄の一覧は **Form Groups** に戻って確認します。この表には、検証、業務ルール、エラーコードの印や追加の指定も載ります。

## 登録済みのアドレスを送ったら

見本 PDF の **State Views** で `idle-duplicate-email` の図を、**Action Details** で `A-HandleSubmitResponse` の応答処理を開きます。検索で長い名前が見つからない場合は `409` を探します。

**Action Details** で P1、P2 の順に処理をたどります。それぞれの処理で、結果ごとに分岐します。今回は必須欄には入力済みで、送信にも成功したものとします。

1. **A1 の P1** で **receive**（受信）を見ます。**Validation result** は V1 の検証結果です。`valid` の行に `continue process` とあるので P2 へ進みます。
2. **A1 の P2** で Email と Plan の値を送ります。**Dispatch results**（送信結果）の `sent` で `submitting` に移り、フォームが無効になります。この時点ではまだ登録結果が分かりません。
3. **A2** の `A-HandleSubmitResponse` を見ます。**Trigger** が `A-SubmitRequest.P2.response` なので、今の送信に対する応答をここで扱います。**receive** の **Response** で送信元が A1 の P2 だと確認します。応答条件が `409 duplicate email` の分岐を探し、その下の `business-rule-violation` を読みます。
4. 一般エラーの `4xx except 409, or 5xx` は 409 を除外しています。重複の場合はメール欄だけにエラーが出ます。戻る状態は `idle` です。PDF の **Location** にある **2 E-EmailInput** の `.error` が表示先、message にある **R1 Email must be unique** の `.messages` が文言の参照先です。原文ではそれぞれ `E-EmailInput.error` と `R-EmailMustBeUnique.messages` と書かれています。**Business Rules**（業務ルール）の **R1** と **Error Codes** の **ER1** で文言を照合します。
5. **State Views** に戻り、`idle-duplicate-email` を探します。Email 欄に **This email address is already registered.** が表示されます。待機中に戻るので、入力を変更して再度申し込めます。

`idle-duplicate-email` は特定の結果を描いた表示例です。同じ `idle` でも初期表示にこのエラーはありません。画面図と表で確認できるのは仕様に書かれた想定です。実際のサーバーがどの応答を返すかは実機で確認します。

## ほかの結果と見分ける

| 条件 | アクション詳細で読む行 | 結果と確認場所 |
| --- | --- | --- |
| Email が空欄 | A1 の P1、`invalid` | `stop process` で送信前に終了。**Validations**（HTML では **Validation** の場合もあります）の V1 が必須入力の文言を定め、`idle-validation-error` の Email 欄に出ます。 |
| 送信自体に失敗 | A1 の P2、`send-failed` | `idle-submit-error` でフォームの下の L3（`L-MessageArea`）にエラーを表示します。 |
| 一般エラーの応答 | A2 の P1、`failure` | `idle-submit-response-error` でフォーム下の L3（`L-MessageArea`）に「Request could not be submitted.」を表示します。 |
| 登録成功 | A2 の P1、`success` | `201 created` で `SCR-THANK-YOU` へ移動します。遷移先の内容はその画面の仕様で確認します。 |

送信失敗と一般エラーは同じ文言でも、失敗した時点が違います。図の L3 と **Display Content Spec** の **5**（`E-SubmitError`）を照合し、**Action Details** で送信時の `send-failed` と応答時の `failure` を区別します。

状態遷移の表だけでは、入力検査で止まる場合や別画面への移動を見落とせます。**Action Details** で **stop process**（処理を停止）、**Location**（表示箇所）、**navigate to**（画面遷移）まで読むと、次の操作を判断できます。

## 判断が分かれる点を伝える

指摘には、受け取ったファイル名や版、画面 ID、操作前の状態、操作、根拠の行、確認したい点を添えます。例えば、別の版で一般エラーから 409 が除外されていなければ、次のように確認します。

> 申込フォームのレビュー版（SCR-FORM-SUBMIT-FLOW）で、idle から Submit を押して 409 が返る場合について確認です。A2 の P1 で「4xx or 5xx」と「409 duplicate email」の両方に当てはまります。Email 欄だけに重複のメッセージを出すなら、一般エラーから 409 を除外してよいでしょうか。

仕様を書く側で分岐を確かめるときは[送信から応答までを追う](response.md)、エラー文言の定義を調べるときは[入力エラーと業務上の判断を分ける](checks.md)に進みます。

次は[VS Code で続きを書く](editor.md)手順で、見本の原文とプレビューを並べて変更を確かめます。
