# 仕様書から操作の結果を読み取る

「登録済みのメールアドレスで申し込むと、どこに何が表示されるか」を調べてみましょう。[申込フォームの PDF](../../../docs-site/public/manual-files/form.pdf) か [ブラウザーで見る見本](../../../examples/showcase/form-submit-flow.html)を開きます。PDF があれば、原文や編集環境は不要です。

## 受け取ったものから読み始める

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
3. **Action Details**（アクション詳細）で `A-SubmitRequest` の **Trigger** が `E-SubmitButton.click`、**From** が `idle` であることを確認します。これで、待機中にこのボタンを押すと始まる処理だと分かります。
4. 送信先は同じ **Action Details** で **A1 の P2** を見ます。見本の PDF では29ページです。`SubscriptionService.create()` に `email` と `plan` を渡します。

**L2** はフォームの配置範囲です。**Layouts** で `disabled: submitting` を確認できます。**F1** は値をまとめるグループで、**Form Groups** を見ると対象は Email と Plan です。印が省略された資料では、表示名から表を引いて ID で照合します。

PDF の **Properties**（属性）で **F1** を探すと、グループの ID は `F-SubmitRequest` です。属性欄の `-` は、この表に追加で載せる指定がないことを表します。入力欄の一覧は **Form Groups** に戻って確認します。この表には、検証、業務ルール、エラーコードの印や追加の指定も載ります。

## 登録済みのアドレスを送ったら

このページ冒頭の見本 PDF なら、20ページの図と30ページの応答処理を開きます。検索で長い名前が見つからない場合は `409` を探します。別の版ではページ番号が変わるので、状態名と操作 ID を使ってください。

**Action Details** の **Process** を上からたどります。各 **Case** は結果ごとの分岐です。今回は必須欄には入力済みで、送信にも成功したものとします。

1. **A1 の P1** で入力を検査します。`valid` の行に `continue process` とあるので P2 へ進みます。
2. **A1 の P2** で Email と Plan の値を送ります。`sent` で `submitting` に移り、フォームが無効になります。この時点ではまだ登録結果が分かりません。
3. **A2** の `A-HandleSubmitResponse` を見ます。**Trigger** が `A-SubmitRequest.P2.response` なので、今の送信に対する応答をここで扱います。`409 duplicate email` を明記した `business-rule-violation` の行を読みます。
4. 一般エラーの `4xx or 5xx` にも 409 が含まれます。どちらを優先するかは表から断定できません。ここでは重複を明記した行を追います。戻る状態は `idle` です。PDF の display にある **2 E-EmailInput** の `.error` が表示先、message にある **R1 Email must be unique** の `.messages` が文言の参照先です。原文ではそれぞれ `E-EmailInput.error` と `R-EmailMustBeUnique.messages` と書かれています。**Business Rules**（業務ルール）の **R1** と **Error Codes** の **ER1** で文言を照合します。
5. **State Views** に戻り、`idle-duplicate-email` を探します。Email 欄に **This email address is already registered.** が表示されます。待機中に戻るので、入力を変更して再度申し込めます。

`idle-duplicate-email` は特定の結果を描いた表示例です。同じ `idle` でも初期表示にこのエラーはありません。画面図と表で確認できるのは仕様に書かれた想定です。実際のサーバーがどの応答を返すかは実機で確認します。

## ほかの結果と見分ける

| 条件 | アクション詳細で読む行 | 結果と確認場所 |
| --- | --- | --- |
| Email が空欄 | A1 の P1、`invalid` | `stop process` で送信前に終了。**Validations**（HTML では **Validation** の場合もあります）の V1 が必須入力の文言を定め、`idle-validation-error` の Email 欄に出ます。 |
| 送信自体に失敗 | A1 の P2、`send-failed` | `idle-submit-error` でフォームの下の L3（`L-MessageArea`）にエラーを表示します。 |
| 一般エラーの応答 | A2 の P1、`failure` | `idle-submit-response-error` でフォーム下の L3（`L-MessageArea`）に「Request could not be submitted.」を表示します。 |
| 登録成功 | A2 の P1、`success` | `201 created` で `SCR-THANK-YOU` へ移動します。遷移先の内容はその画面の仕様で確認します。 |

ブラウザーの見本や CLI で出力した HTML では、送信失敗と一般エラーの図に L3 の枠だけが見えることがあります。各表示例の **Display Content Spec** で **5**（`E-SubmitError`）の `text` を読み、**Action Details** でそれぞれの `display` が `L-MessageArea` にその要素を出す指定かを照合します。

状態遷移の表だけでは、入力検査で止まる場合や別画面への移動を見落とせます。**Action Details** で `stop`、`display`、`navigate` まで読むと、次の操作を判断できます。

見本の **Input Form Spec** では Email の **Required** は `no` です。送信時の検査は別に指定されているため、空欄で送れるかどうかは A1 の P1 と **Validations** の V1 まで確認します。

## 判断が分かれる点を伝える

指摘には、受け取ったファイル名や版、画面 ID、操作前の状態、操作、根拠の行、確認したい点を添えます。たとえば、見本の一般エラーの範囲には 409 も含まれます。処理の優先順位まで確かめたい場合は次のように伝えられます。

> 申込フォームの見本（SCR-FORM-SUBMIT-FLOW）で、idle から Submit を押し、登録済みのアドレスで 409 が返る場合について確認です。A2 の P1 には「4xx or 5xx」と「409 duplicate email」があります。重複時は idle-duplicate-email の図のとおり、Email 欄だけに重複のメッセージを出し、L3 の一般エラーは出さない理解でよいでしょうか。

仕様を書く側で分岐を確かめるときは[送信から応答までを追う](response.md)、エラー文言の定義を調べるときは[入力エラーと業務上の判断を分ける](checks.md)に進みます。

次は[VS Code で続きを書く](editor.md)手順で、見本の原文とプレビューを並べて変更を確かめます。
