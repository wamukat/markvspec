# 出力

[最初の画面](./index.md#hello-source)を保存したら、共有先に合わせて形式を選びます。1画面なら VS Code の拡張機能だけで HTML を作れます。

- [HTML](#html) はブラウザで設計書を読み、状態や動作を確認するときに使います。
- [PDF](#pdf) はページ単位で配布・印刷するときに使います。対応ブラウザが必要です。

**複数の画面をまとめる場合**は、[プロジェクト索引](#プロジェクトを出力する)を指定します。例えばダッシュボードと設定画面の一覧や遷移図を渡すなら VS Code の **Export Static HTML** を使います。この HTML に各画面の本文は入りません。2画面の本文も必要なら、VS Code の **Export PDF** か CLI の HTML・PDF を選びます。

**設計書を受け取ったら**、[Login の入力エラーの見方](../reference/output.md#views)を参考にします。プレビューと PDF では `mobile → idle → idle-validation-error` でメールアドレス欄の上にメッセージが出ます。CLI の静的 HTML で「Message area」の枠しか見えない場合は、次の2か所を照合します。

1. **Action Details → A-SubmitLogin → P1 → invalid** で、表示先が `L-MessageArea`、表示する要素が `E-ValidationMessage` であることを確認します。
2. **Display Content Spec** でその要素の行を探すと、「Enter both email and password.」と読めます。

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

`hello.html` を開き、「状態ビュー」で mobile の `idle` を探します。元の Hello Screen なら、見出しは「Hello MarkVSpec」、ボタンは「Continue」です。

![HTML のワイヤーフレームに見出し、説明、Continue ボタンが並ぶ](../../assets/walkthrough/hello-html-ja.png)

HTML はブラウザで開けます。Markdown を読まない人にも画面仕様を共有できます。

静的 HTML には、VS Code の外でレビューするために必要な構造化された仕様も含まれます。状態、レイアウト、要素、アクション、フォームグループ、ビジネスルール、バリデーション、エラーコード、独自のメモ、セクションや対象物の概要を確認できます。編集対象は生成 HTML ではなく、ソースの `.vspec.md` です。

<div id="pdf"></div>

## PDF の表示と改ページを確認する

PDF 出力には Chrome 互換ブラウザが必要です。環境にブラウザが見つからない場合は、HTML 出力を使って内容を確認してください。

`hello.pdf` の目次から mobile の `idle` を開きます。見出しとボタンはプレビューと同じです。ボタンを「Next」に変えた場合は PDF でも「Next」と表示されます。

![PDF の状態ビューに同じ Hello MarkVSpec と Continue が表示される](../../assets/walkthrough/hello-pdf-ja.png)

PDF 出力は、課題の報告、仕様レビュー、開発チーム以外への共有など、固定された見た目で渡したい場合に使います。
内容を直すときは `.vspec.md` ファイルを編集し、共有用の HTML や PDF をもう一度出力します。

### PDF を配る前に確認する

1. [設計書の構成](../reference/output.md#contents)に沿って[状態別ビュー](../reference/output.md#views)を開き、プレビューと同じ状態やシナリオを比べます。
2. 図が出ないときは[遷移表](../reference/output.md#transitions)で行き先を確認します。プロジェクトの[診断](../reference/output.md#diagnostics)は各画面の後にまとまります。
3. [リンク・画像・改ページ](../reference/output.md#print)を点検します。出力に差があれば [PDF 出力の手順](../recipes/pdf-export.md)で条件をそろえます。

<div id="共有する前に"></div>

## 共有するファイルを選ぶ

- レビューに必要なフォームグループ、業務規則、入力検証、エラーコード、補足が HTML 出力に出ているか。
- 共有先が編集する必要があるなら `.vspec.md`、読むだけなら HTML / PDF を渡す。
- Git で仕様書を共有する場合は、`.vspec.md` を管理対象のフォルダーに保存する。

## CLI で出力する場合

CLI で複数ファイルを出す場合は、出力先ディレクトリを明示する。

Node.js 22 以上と npm を使う場合は、`hello.vspec.md` のあるフォルダーで必要なコマンドを実行します。`--out` で出力先を指定します。

```bash
npx @markvspec/cli@latest export html hello.vspec.md --out markvspec-html
```

```bash
npx @markvspec/cli@latest export pdf hello.vspec.md --out markvspec-pdf
```

`markvspec-html/hello.html` または `markvspec-pdf/hello.pdf` を開き、上の例と同じ状態を確認します。

CLI で出力したい場合の詳しいオプションは [CLI リファレンス](../reference/cli.md) を参照してください。

### PDF を VS Code の出力と比較する

VS Code の **Export PDF** と CLI の `export pdf` は同じ印刷レイアウトを使います。
VS Code は開いているファイルや参照先の編集中の内容を使い、自動保存しません。CLI はディスク上のファイルを読みます。
比較するときはファイル・参照先・辞書を保存し、言語、読込可能な範囲、ブラウザーの版、フォントを揃えてください。
辞書は `.vspec.md` と同じフォルダーに置きます。`.vspec.md` の `messages` には辞書の相対パスを、CLI の `--messages` には同じ辞書のパスを指定します。

## プロジェクトを出力する

[作例一式を用意](./preview.md#account-preview)して、`account-project.vspec.project.md` のプレビューで画面、テンプレート、遷移図を確認します。

- VS Code で索引を開いて **Export Static HTML** を実行すると、概要、メモ、一覧、遷移図と遷移表を収録します。各画面の本文まで配るときは **Export PDF** を選び、目次から両画面を開けるか確かめます。
- 本文を含む HTML を作るには、Node.js 22 以上と npm を用意し、索引のあるフォルダーで次のコマンドを実行します。出力した HTML に **Account Dashboard** と **Account Settings** それぞれの状態ビューがあることを確認します。

```bash
npx @markvspec/cli@latest export html account-project.vspec.project.md --out markvspec-html
```

[出力別の収録範囲](../reference/file-format.md#project-outputs)も確認できます。

プロジェクトファイル内の画面、テンプレート、参照先の部分画面を一覧で確認したい場合は、CLI の
`export document-list` を使います。詳しくは [CLI リファレンス](../reference/cli.md) を参照してください。

<div id="次"></div>

## 作例とガイドを読む

- [サンプル](../examples/index.md)
- [ガイド](../guide/index.md)
