# 出力

[最初の画面](./index.md#hello-source)を保存したら、共有先に合わせて形式を選びます。1画面なら VS Code の拡張機能だけで HTML を作れます。

- [HTML](#html) はブラウザで設計書を読み、状態や動作を確認するときに使います。
- [PDF](#pdf) はページ単位で配布・印刷するときに使います。対応ブラウザが必要です。

複数画面をまとめる場合は、[プロジェクトの出力手順](#プロジェクトを出力する)に進みます。設計書を受け取った方は[入力エラーの表示先と文言の読み方](../reference/output.md)を参照してください。

## 出力前に見ること

プレビューで主要な状態・要素・操作を確認します。

<div id="vs-code"></div>

## VS Code で出力形式を選ぶ

`hello.vspec.md` を開き、**F1** でコマンドパレットを開いて出力形式に合うコマンドを実行します。

```text
MarkVSpec: Export Static HTML
MarkVSpec: Export PDF
```

![VS Code コマンドパレットで MarkVSpec の HTML / PDF 出力コマンドを表示している画面](../../assets/walkthrough/export-commands.png)

保存先を選び、`hello.html` または `hello.pdf` という名前で保存します。保存したファイルを開き、見出しとボタンがプレビューと一致するか確かめます。

<div id="html"></div>

## HTML をブラウザで確認する

`hello.html` を開き、「状態ビュー」で mobile の `idle` を探します。元の Hello Screen なら、見出しは「Hello MarkVSpec」、ボタンは「Continue」です。文言を「Next」に変更した場合は、同じ位置で「Next」を確認します。

![HTML のワイヤーフレームに見出し、説明、Continue ボタンが並ぶ](../../assets/walkthrough/hello-html-ja.png)

HTML はブラウザで開けます。Markdown を読まない人にも画面仕様を共有できます。

静的 HTML には、VS Code の外でレビューするために必要な構造化された仕様も含まれます。状態、レイアウト、要素、アクション、フォームグループ、ビジネスルール、バリデーション、エラーコード、独自のメモ、セクションや対象物の概要を確認できます。編集対象は生成 HTML ではなく、ソースの `.vspec.md` です。

<div id="pdf"></div>

## PDF の表示と改ページを確認する

PDF 出力には [Chrome 互換ブラウザ](../recipes/pdf-export.md#pdf-environment)が必要です。環境にブラウザが見つからない場合は、HTML 出力を使って内容を確認してください。

`hello.pdf` の目次から mobile の `idle` を開きます。見出しとボタンはプレビューと同じです。ボタンを「Next」に変えた場合は PDF でも「Next」と表示されます。

![PDF の状態ビューに同じ Hello MarkVSpec と Continue が表示される](../../assets/walkthrough/hello-pdf-ja.png)

表の右端やページの末尾で文字が切れていないことを確認します。内容を直すときは `.vspec.md` を編集し、再出力します。

<div id="pdf-を配る前に確認する"></div>

<div id="共有する前に"></div>

## 共有するファイルを選ぶ

- レビューに必要なフォームグループ、業務規則、入力検証、エラーコード、補足が HTML 出力に出ているか。
- 共有先が編集する必要があるなら `.vspec.md`、読むだけなら HTML / PDF を渡す。
- Git で仕様書を共有する場合は、`.vspec.md` を管理対象のフォルダーに保存する。
- PDF の配布前に[図・画像・リンクと改ページ](../recipes/pdf-export.md#確認方法)を確認する。

## CLI で出力する場合

Node.js 22 以上と npm を使う場合は、`hello.vspec.md` のあるフォルダーで必要なコマンドを実行します。`--out` で出力先を指定します。

```bash
npx @markvspec/cli@latest export html hello.vspec.md --out markvspec-html
```

```bash
npx @markvspec/cli@latest export pdf hello.vspec.md --out markvspec-pdf
```

`markvspec-html/hello.html` または `markvspec-pdf/hello.pdf` を開き、上の例と同じ状態を確認します。

CLI で出力したい場合の詳しいオプションは [CLI リファレンス](../reference/cli.md) を参照してください。

<div id="pdf-を-vs-code-の出力と比較する"></div>

PDF を比較するときは [VS Code と CLI の条件をそろえます](../recipes/pdf-export.md#pdf-environment)。

## プロジェクトを出力する

[作例一式を用意](./preview.md#account-preview)して、`account-project.vspec.project.md` のプレビューで画面、テンプレート、遷移図を確認します。

- VS Code で索引を開いて **Export Static HTML** を実行すると、概要、メモ、一覧、遷移図と遷移表を収録します。各画面の本文まで配るときは **Export PDF** を選び、目次から両画面を開けるか確かめます。
- 本文を含む HTML を作るには、Node.js 22 以上と npm を用意し、索引のあるフォルダーで次のコマンドを実行します。出力した HTML に **Account Dashboard** と **Account Settings** それぞれの状態ビューがあることを確認します。

```bash
npx @markvspec/cli@latest export html account-project.vspec.project.md --out markvspec-html
```

[出力別の収録範囲](../reference/file-format.md#project-outputs)も確認できます。

[文書一覧や遷移の調査に使う出力](../reference/vscode.md#project-outputs)も選べます。

<div id="次"></div>

## 作例とガイドを読む

- [サンプル](../examples/index.md)
- [ガイド](../guide/index.md)
