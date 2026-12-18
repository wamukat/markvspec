# サンプル

[作例一覧](../../../examples/)で画面を選ぶと、Markdown とプレビューが並びます。まずファイルの要素 ID を探し、設計書の **State Views** で同じ要素がどの状態に現れるかを見比べてください。表示されない場合は[プレビューの確認手順](#preview)に進みます。

文言を変えて試すなら[ブラウザで編集](#ブラウザで編集する)、複数ファイルを使うなら[自分の画面に使う](#自分の画面に使う)へ進みます。

## 目的で選ぶ

| 目的 | 最初に見る例 | 使う場面 |
| --- | --- | --- |
| はじめて書く | [Hello Screen](../../../examples/showcase/hello-screen.html) | プレビューで開ける最小ファイルを知りたい。 |
| フォームとバリデーション | [Login](../../../examples/showcase/login-basic.html) | 必須項目、送信、応答ごとの分岐、エラーメッセージが必要。 |
| 読み込み / 空 / エラー | [Async Fetching](../../../examples/showcase/async-loading.html) | リクエスト中、空の結果、エラー表示を扱う。 |
| 部分更新 | [Profile Home](../../../examples/showcase/profile-page-with-template.html) | アクション結果に応じて画面の対象領域を更新する。 |
| メニュー | [Action Menu](../../../examples/showcase/action-menu.html) | メニューから操作を選ぶ。 |
| タブと通知 | [Tabs](../../../examples/showcase/tabs-settings.html) / [Toast](../../../examples/showcase/toast-feedback.html) | タブの切り替えや操作後の通知を確認する。 |
| 再利用とテンプレート | [Account Shell](../../../examples/showcase/template-shell.html) | 複数画面で共通枠や差し込み位置を共有する。 |
| プロジェクトプレビュー / 文書一覧 | [Project Documents](../../../examples/project/account-project.html) | プロジェクトプレビューや `export document-list` の入力になる `.vspec.project.md` が必要。 |

### 画面内で値を追う

[Listing](../../../examples/showcase/listing.html) で URL の `page` を受け取る [Entry Points](../reference/actions.md#entry-points) から、格納先の [Screen Data](../reference/actions.md#screen-data) へ進みます。[Registration](../../../examples/showcase/screen-data.html) の操作直下にある `Data` と宣言場所を比べるには、ガイドの[画面データ](../guide/screen-data.md)を参照してください。

<div id="080-の画面データと業務判定"></div>

### 画面をまたぐデータの流れを追う

[入力](../../../examples/showcase/enroll.html) → [確認](../../../examples/showcase/review.html) → [完了](../../../examples/showcase/receipt.html) の順に、値を保存し、次の画面で使い終えるまでを確認できます。[一覧](../../../examples/showcase/catalog.html) では初回応答と追加取得を区別します。既存の設計書には[移行ガイド](../guide/migration.md)を使ってください。

## ブラウザで編集する

[Hello Screen の閲覧画面](../../../examples/showcase/hello-screen.html)で、まず英語の作例を読みます。**Markdown source** の `## Elements` にある `E-Title` が見出しです。

![Markdown で E-Title の label に Hello MarkVSpec と指定している](../../assets/walkthrough/showcase-markdown.png)

**Dynamic Preview** の **State Views** で `idle` のワイヤーフレームの下にある **Display Content Spec** を見ます。同じ `E-Title` の行に「Hello MarkVSpec」があります。

![表示内容仕様の E-Title の行に label と Hello MarkVSpec が並ぶ](../../assets/walkthrough/showcase-id.png)

文言を試すには、作例の上部で **Open editor** を選びます。

![編集画面を開く Open editor は View on GitHub の左にある](../../assets/walkthrough/showcase-open.png)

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

<div id="おすすめ順"></div>

## 作例を組み合わせて読む

[フォーム送信](../../../examples/showcase/form-submit-flow.html)では、入力漏れとメールの重複を比較できます。[検索一覧](../../../examples/showcase/search-list.html)では、検索条件、ページ送り、結果の差し替えを一緒に確認できます。

<div id="preview"></div>

## 作例のプレビューが表示されないとき

閲覧画面では、ブラウザが JavaScript で公開中の仕様書から設計書を生成します。生成できなくても、以前の HTML が代わりに表示されることはありません。

1. 画面に診断が出ていれば、ファイル名と行番号を控え、**Markdown source** の該当箇所を確認します。参照先のファイルも **View on GitHub** からたどれます。
2. ソースは見えてもプレビューが空のときは、JavaScript を実行できる環境でページを開き直します。
3. 手元で確かめる場合は、参照先を含めてファイルを保存し、[VS Code のプレビュー](../start/preview.md)で同じ箇所を確認します。

## 自分の画面に使う

作りたい画面に近い `.vspec.md` をコピーします。例えば [Hello Screen](../../../examples/editor/hello-screen.html) のボタンを「次へ」にするなら、`E-ContinueButton` の `label` を変えます。`action: A-Continue` と `Actions` の `### A1:A-Continue Continue` はそのままなので、操作後も `idle` にとどまります。

別の画面として使う場合は、[改名の手順](../start/first-screen.md#次に直すとしたら)に沿って次の箇所を確認します。

1. 冒頭の `id`、`title`、`route` を決め、最初の `#` 見出しにも同じ画面 ID とタイトルを書きます。`id: SCR-WELCOME` と `title: ようこそ` なら `# SCR-WELCOME ようこそ` です。警告が出たら、片方に元の名前が残っていないか見比べます。
2. 状態や配置、操作の結果を画面に合わせます。要素や操作の ID は必要なときだけ変え、定義と参照をそろえます。例えば `action: A-Next` に変えるなら、操作の見出しも `### A1:A-Next Continue` にします。
3. プロジェクトでは[索引と参照先の一式](../guide/project-documents.md#コピーできる例)を同じ配置でコピーします。索引の `screens` にある `id`、`path`、指定していれば `title` を合わせます。別の画面から古い画面 ID や経路を指定していたら、遷移先も確認します。
4. プレビューで警告やエラーがないか調べ、状態ごとに文言やメッセージ、ボタンに対応する操作とその結果を確認します。

## 関連ドキュメント

- [はじめる: 最初の画面](../start/first-screen.md)
- [ガイド: Markdownモデル](../guide/markdown-model.md)
- [ガイド: アクション](../guide/actions.md)
- [ガイド: 部分更新](../guide/partial-updates.md)
- [リファレンス: ファイル形式](../reference/file-format.md)
- [レシピ: ログインフォーム](../recipes/login-form.md)
