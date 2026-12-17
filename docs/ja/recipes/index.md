# レシピ

<div id="目的別"></div>

## 作りたいものを選ぶ

- [ログインフォーム](./login-form.md)　入力漏れ、送信失敗、認証失敗でメッセージを変える。
- [読み込みとエラー](./loading-error.md)　一覧が空のときと、取得に失敗したときの表示を分ける。
- [サーバー部分更新](./server-partial-update.md)　プロフィールの概要欄だけを更新する。
- [PDF 出力](./pdf-export.md)　設計書を配布する前に改ページや表を確認する。

<div id="読む順番"></div>

<div id="レシピの使い方"></div>

## 自分の画面に合わせる

1. 作例をコピーし、変更前のプレビューを確認します。抜粋を使う場合は、必要な状態と参照先の定義も用意します。
2. 画面の `.vspec.md` を編集して保存します。テンプレートや部分画面への参照を保ち、ID を変えたら参照元も直します。
3. 同じ保存済みのファイルからプレビューを更新し、[HTML や PDF を出力](../start/export.md)します。`case` ごとの状態、表示先、遷移先を照合し、違いがあればファイルを直して再出力します。

## サンプルで見る

- [Hello Screen](../../../examples/showcase/hello-screen.html): 最小の文書構造。
- [Login](../../../examples/showcase/login-basic.html): フォーム、バリデーション、認証の流れ。
- [Async Fetching](../../../examples/showcase/async-loading.html): 読み込み / 空 / エラーの状態遷移。
- [Display Updates](../../../examples/showcase/display-effects.html): メッセージ、トースト、ダイアログ、フィールドのフィードバック。
- [Profile Home](../../../examples/showcase/profile-page-with-template.html): テンプレートと部分更新。

## リファレンスで引く

- [ガイド](../guide/index.md): 書く流れを学ぶ。
- [アクション](../guide/actions.md): リクエスト、分岐、表示更新。
- [部分更新](../guide/partial-updates.md): framework-neutral な対象領域の表示更新モデル。
- [CLI](../reference/cli.md): バリデーション、HTML/PDF 出力、プロジェクトの `document-list` 出力。
- [リファレンス](../reference/index.md): セクション、ID、要素、ルール。
