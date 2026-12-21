# 近い画面を見つけて使う

[作例の一覧](../../../examples/)から開くと、仕様の原文と、その内容からブラウザーで作った設計書を比べられます。英語の作例で日本語の画面を作る場合、まず見出しやボタンの文言だけを置き換えてみましょう。

申込フォームで閲覧から編集に移るには、[見本を開いて原文を保存する](editor.md#見本を開いて原文を保存する)を参照してください。

## 作りたい画面から選ぶ

| 目的 | 開いたらここを見る |
| --- | --- |
| まず一つボタンを置く | [Hello Screen](../../../examples/showcase/hello-screen.html) の `E-ContinueButton`。原文の `action` から操作へ進む |
| アドレスの重複を知らせる | [申込フォーム](../../../examples/showcase/form-submit-flow.html)の `idle-duplicate-email`。入力漏れとの違いを比較 |
| サインイン後に移動する | [ログイン](../../../examples/showcase/login-basic.html)で `POST` と成功時の `navigate` を別々に探す |
| 申込中の操作を止める | [本の予約](../../../examples/showcase/book.html)で `waiting` と `failed` のボタンを比較 |
| 一覧の 0 件と取得失敗を見分ける | [一覧の表示例](../../../examples/showcase/scenario-samples.html)の `loaded-empty-account` と `initialize-error` を比べる |
| 複数の初回取得をまとめる | [並行処理](../../../examples/showcase/parallel-initial-load.html)で各取得処理と結果の集約を追う |
| ラベルと入力値を別々に変える | [判断と表示](../../../examples/showcase/decisions.html)の名前欄で `label` と `value` の参照を比較 |
| 操作の候補を開く | [メニュー](../../../examples/showcase/action-menu.html)で開いた状態と項目を選べない状態を比較 |
| ヘッダーを残し、概要欄を再取得する | [プロフィール](../../../examples/showcase/profile-page-with-template.html)で `L-ProfileSummaryHost` を探す |
| 入力から確認、完了までをつなぐ | [入力](../../../examples/showcase/enroll.html)、[確認](../../../examples/showcase/review.html)、[完了](../../../examples/showcase/receipt.html)で同じ値がどこに残るかを追う |

<div id="一覧の取得に失敗したら"></div>

### 契約一覧の取得失敗と 0 件を見分ける

一覧の表示例では、0 件でも HTTP 200 なら `A-HandleAccountResponse` の `empty` から `loaded` に進みます。`loaded-empty-account` はそのときの表示例で、表の `rows: []` が空の一覧を表します。通信失敗なら `failure` から `initialize-error` に移るので、件数は分かりません。

失敗後にもう一度取得する例は[プロフィール](reuse.md)で確認できます。`E-RefreshProfileButton` が呼ぶ `A-RefreshProfile` の `From` に `fetch-error` が含まれます。再送できたときの状態は `fetching` です。

### ログインの送信先だけを変える

[ログイン画面を編集する](../../../examples/editor/login-basic.html)を開きます。以下の変更を加えたら **Download** で原文を保存してください。

ログインの作例では、画面を開く URL と認証の送信先がどちらも `/login` です。認証先だけを変更するときは、`A-SubmitLogin` の P2 で `path: /sign-in` と書き、先頭の `route: /login` は残します。変更後のファイルを[プレビュー](editor.md)で開き、処理の詳細表で `A-SubmitLogin` の P2 が `POST /sign-in` になったことを確認します。続いて、送れなかったときは `E-RequestErrorBanner`、送信後に 401 が返ったときは `E-AuthErrorBanner` が同じ `L-MessageArea` に出ることも照合します。

## 変更して残す

1. [Hello Screen を編集する](../../../examples/editor/hello-screen.html)で `E-ContinueButton` の `label` を「次へ」にします。ボタンの文字が変わり、見出しは変わらないことを確認します。表記を変えても操作は元の `A-Continue` です。
2. **Download** で保存し、[VS Code](editor.md)で開き直します。別画面にするにはファイル名、先頭の `id`、`title`、最初の見出しを変えます。画面を開く URL も必要に応じて `route` に指定します。
3. 他のファイルを参照する画面では同じフォルダー構成を保ちます。例えばプロフィールなら [05-reuse のファイル一式](https://github.com/wamukat/markvspec/tree/main/examples/05-reuse)から画面、共通枠、部分画面を取り出し、[合成する手順](reuse.md)で親を開きます。

変更を渡すときは、作業用の `.vspec.md` を保存し、同じファイルでプレビューを確認してから [HTML または PDF を作り直します](share.md)。変更した文言を両方で照合してください。

プレビューが出ないときは JavaScript が動作するブラウザーで開き、表示された診断を確認します。設計書の生成に失敗したときも原文を入手できれば、[手元で原因を切り分けられます](fix.md)。
