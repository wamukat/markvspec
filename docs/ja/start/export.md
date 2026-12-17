# 出力

[最初の画面](./index.md#hello-source)を保存したら、共有先に合わせて形式を選びます。複数の画面をまとめる場合は `.vspec.project.md` を開きます。

- [HTML](#html) はブラウザで設計書を読み、状態や動作を確認するときに使います。
- [PDF](#pdf) はページ単位で配布・印刷するときに使います。対応ブラウザが必要です。

VS Code では保存先を選びます。CLI の例は `hello.vspec.md` のあるフォルダーで実行し、`markvspec-html/hello.html` と `markvspec-pdf/hello.pdf` を開きます。どちらも見出しとボタンが最新の原稿と一致するか確かめます。

## VS Code

VS Code のコマンドパレットから次のどちらかを実行します。

```text
MarkVSpec: Export Static HTML
MarkVSpec: Export PDF
```

![VS Code コマンドパレットで MarkVSpec の HTML / PDF 出力コマンドを表示している画面](../../assets/start/vscode-export-command.png)

初めて試す場合は、VS Code 拡張からの出力が一番簡単です。

CLI で出力したい場合の詳しいオプションは [CLI リファレンス](../reference/cli.md) を参照してください。

## HTML

```bash
npx @markvspec/cli@latest export html hello.vspec.md --out markvspec-html
```

出力先には `hello.html` が作られます。レビューや共有用に、ソースと別の静的成果物として扱えます。

HTML 出力は、ブラウザで開ける軽い成果物が必要なときに使います。pull request にソースを置き、
レビュー用成果物として HTML を共有すると、Markdown を読まない人にも画面仕様を見せられます。

静的 HTML には、VS Code の外でレビューするために必要な構造化された仕様も含まれます。状態、レイアウト、要素、アクション、フォームグループ、ビジネスルール、バリデーション、エラーコード、独自のメモ、セクションや対象物の概要を確認できます。編集対象は生成 HTML ではなく、ソースの `.vspec.md` です。

プロジェクトの CLI HTML には読み込んだ各画面の仕様を収録します。VS Code の Static HTML には概要、メモ、一覧、遷移図と遷移表を収録します。

プロジェクトファイル内の画面、テンプレート、参照 partial を一覧で確認したい場合は、CLI の
`export document-list` を使います。詳しくは [CLI リファレンス](../reference/cli.md) を参照してください。

## PDF

VS Code の **Export PDF** と CLI の `export pdf` は同じ印刷レイアウトを使います。
VS Code は開いている原稿や参照先の編集中の内容を使い、自動保存しません。CLI はディスク上のファイルを読みます。
比較するときは原稿・参照先・辞書を保存し、言語、読込可能な範囲、ブラウザーの版、フォントを揃えてください。
辞書を指定する場合は原稿と同じディレクトリに置き、原稿の `messages` に相対パスを、CLI の `--messages` に同じファイルを指定します。

状態定義、比較、遷移図、マトリクス、遷移明細に続いて状態別の仕様を掲載します。
シナリオごとのワイヤーと表示更新を見比べられます。属性表ではマーカーとIDの対応、専用列に収まらない属性を確認できます。
プロジェクトでは概要、メモ、一覧、画面間遷移に続いて宣言順に各画面の本文を掲載し、最後に診断をまとめます。
図を描画できない場合も遷移表を確認できます。画像は原稿と同じディレクトリに置いてください。読み込めない画像は代替テキストとパスで示します。

PDFでは、Markdownの相対リンクをリンク文言と元のパスで表示します。
一時ファイルや出力先を基準に誤ったファイルを開くのを防ぐため、相対リンクはクリックできません。
文書内リンクとHTTPSのURLは引き続きクリックできます。
ワイヤー上のリンクも相対パスや画面IDをファイルとして開かず、参照先を仕様表に掲載します。
業務規則のメッセージ欄には判定に使う値を掲載します。`messages` と `message` を併記すると、
`messages` の値をメッセージ欄に、単数の `message` の原文を規則本文に掲載します。

```bash
npx @markvspec/cli@latest export pdf hello.vspec.md --out markvspec-pdf
```

PDF 出力には Chrome 互換ブラウザが必要です。環境にブラウザが見つからない場合は、HTML 出力を使って内容を確認してください。

PDF 出力は、issue、仕様レビュー、非エンジニア向け共有など、固定された見た目で渡したい場合に使います。
生成物はソースの代わりではありません。正本は `.vspec.md` のままにし、HTML / PDF は共有用成果物として扱います。

## 出力前に見ること

- プレビューで、主要な状態、要素、アクションが読めるか。
- プロジェクトファイルの場合は、出力前にプロジェクトプレビューで対象の画面、テンプレート、遷移図を確認する。
- レビューに必要な Form Groups、Business Rules、Validations、Error Codes、Notes が HTML 出力に出ているか。
- ソースが Git に残る場所に置かれているか。
- 共有先が編集する必要があるなら `.vspec.md`、読むだけなら HTML / PDF を渡す。
- 関連する画面群を1つの成果物にしたい場合は `.vspec.project.md` を使う。一覧だけなら `document-list` を使う。
- CLI で複数ファイルを出す場合は、出力先ディレクトリを明示する。

## 次

- [サンプル](../examples/index.md)
- [ガイド](../guide/index.md)
