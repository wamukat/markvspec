# サンプル

サンプル一覧から、原稿とブラウザで生成した設計書を並べて確認できます。生成に失敗した場合は、診断と原稿へのリンクを表示します。

## ブラウザで編集する

[Online Live Editor で Hello Screen を開く](../../../examples/editor/hello-screen.html) と、
公開サンプルが読み込まれます。`Hello MarkVSpec` のラベルを編集して、初期状態の
ワイヤーフレームを確認してください。診断の位置を選ぶと該当行を選択します。
列はその行の最初の空白以外の文字を指します。Reset は元のサンプルに戻します。

Copy でコピーするか Download でファイルを保存してください。編集はこのページ内だけで、
再読み込みすると失われます。URL を共有しても相手に届くのは元のサンプルです。
読み込みに失敗した場合は Retry で再試行できます。

編集には JavaScript が必要です。無効な場合も元のファイルやサンプルへのリンクを利用できます。
単一画面の試作に使い、テンプレート、部分画面、プロジェクトの編集や HTML/PDF 出力には
[VS Code 拡張](../start/index.md) を使います。

- [サンプルカタログ](../../../examples/)
- [Hello Screen サンプル](../../../examples/showcase/hello-screen.html)
- [Login サンプル](../../../examples/showcase/login-basic.html)
- [Form Submit Flow サンプル](../../../examples/showcase/form-submit-flow.html)
- [Profile Home サンプル](../../../examples/showcase/profile-page-with-template.html)
- [プロジェクト文書サンプル](../../../examples/project/account-project.html)

## 目的で選ぶ

| 目的 | 最初に見る例 | 使う場面 |
| --- | --- | --- |
| はじめて書く | [Hello Screen](../../../examples/showcase/hello-screen.html) | プレビューで開ける最小ファイルを知りたい。 |
| フォームとバリデーション | [Login](../../../examples/showcase/login-basic.html) | 必須項目、送信、応答ごとの分岐、エラーメッセージが必要。 |
| 読み込み / 空 / エラー | [Async Fetching](../../../examples/showcase/async-loading.html) | リクエスト中、空の結果、エラー表示を扱う。 |
| 部分更新 | [Profile Home](../../../examples/showcase/profile-page-with-template.html) | アクション結果に応じて画面の対象領域を更新する。 |
| ナビゲーションと重ね合わせ表示 | [Action Menu](../../../examples/showcase/action-menu.html) | タブ、メニュー、ダイアログ、ポップオーバー、トーストを扱う。 |
| 再利用とテンプレート | [Account Shell](../../../examples/showcase/template-shell.html) | 複数画面でシェルや slot を共有する。 |
| プロジェクトプレビュー / 文書一覧 | [Project Documents](../../../examples/project/account-project.html) | project preview や `export document-list` の入力になる `.vspec.project.md` が必要。 |

<div id="080-の画面データと業務判定"></div>

### 画面をまたぐデータの流れを追う

[入力](../../../examples/showcase/enroll.html) → [確認](../../../examples/showcase/review.html) → [完了](../../../examples/showcase/receipt.html) の順に、値を保存し、次の画面で使い終えるまでを確認できます。[一覧](../../../examples/showcase/catalog.html) では初回応答と追加取得を区別します。既存の設計書には[移行ガイド](../guide/migration.md)を使ってください。

## おすすめ順

1. `Hello Screen`: 最小ファイルの形をつかむ。
2. `Login`: バリデーションと応答ごとの分岐を含むフォームの流れを写す。
3. `Async Fetching`: 読み込み、空、エラーの状態を書く。
4. `Search List`: フィルター、結果、ページング、差し替えを組み合わせる。
5. `Profile Home`: テンプレート構成と partial 更新を見る。
6. `Project Documents`: project index を開き、document list を出力する。

## 自分の画面に使う

- 近い `.vspec.md` を自分の作業ディレクトリにコピーする。
- プロジェクトプレビューでは、`.vspec.project.md` と列挙された screen、template、partial
  ファイルをまとめてコピーする。
- Front Matter の `id`、`title`、`route` を変える。
- 状態、レイアウトグループ、要素、アクションを自分の画面名に変える。
- 実装方法を書く前に、画面で何が変わるかを意味で書く。
- プレビューを開き、状態、アクション、メッセージが見えることを確認する。

## 関連ドキュメント

- [はじめる: 最初の画面](../start/first-screen.md)
- [ガイド: Markdownモデル](../guide/markdown-model.md)
- [ガイド: アクション](../guide/actions.md)
- [ガイド: 部分更新](../guide/partial-updates.md)
- [リファレンス: ファイル形式](../reference/file-format.md)
- [レシピ: ログインフォーム](../recipes/login-form.md)
