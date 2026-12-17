# 出力

[最初の画面](./index.md#hello-source)を保存したら、共有先に合わせて形式を選びます。複数の画面をまとめる場合は `.vspec.project.md` を開きます。

- [HTML](#html) はブラウザで設計書を読み、状態や動作を確認するときに使います。
- [PDF](#pdf) はページ単位で配布・印刷するときに使います。対応ブラウザが必要です。

VS Code では保存先を選びます。CLI の例は `hello.vspec.md` のあるフォルダーで実行し、`markvspec-html/hello.html` と `markvspec-pdf/hello.pdf` を開きます。どちらも見出しとボタンが最新のファイルと一致するか確かめます。

## VS Code

VS Code のコマンドパレットから次のどちらかを実行します。

```text
MarkVSpec: Export Static HTML
MarkVSpec: Export PDF
```

![VS Code コマンドパレットで MarkVSpec の HTML / PDF 出力コマンドを表示している画面](../../assets/walkthrough/export-commands.png)

初めて試す場合は、VS Code 拡張からの出力が一番簡単です。

CLI で出力したい場合の詳しいオプションは [CLI リファレンス](../reference/cli.md) を参照してください。

## HTML

```bash
npx @markvspec/cli@latest export html hello.vspec.md --out markvspec-html
```

`hello.html` を開き、「状態ビュー」で mobile の `idle` を探します。元の Hello Screen なら、見出しは「Hello MarkVSpec」、ボタンは「Continue」です。

![HTML のワイヤーフレームに見出し、説明、Continue ボタンが並ぶ](../../assets/walkthrough/hello-html-ja.png)

HTML はブラウザで開けます。Markdown を読まない人にも画面仕様を共有できます。

静的 HTML には、VS Code の外でレビューするために必要な構造化された仕様も含まれます。状態、レイアウト、要素、アクション、フォームグループ、ビジネスルール、バリデーション、エラーコード、独自のメモ、セクションや対象物の概要を確認できます。編集対象は生成 HTML ではなく、ソースの `.vspec.md` です。

プロジェクトの CLI HTML には読み込んだ各画面の仕様を収録します。VS Code の Static HTML には概要、メモ、一覧、遷移図と遷移表を収録します。

プロジェクトファイル内の画面、テンプレート、参照 partial を一覧で確認したい場合は、CLI の
`export document-list` を使います。詳しくは [CLI リファレンス](../reference/cli.md) を参照してください。

## PDF

VS Code の **Export PDF** と CLI の `export pdf` は同じ印刷レイアウトを使います。
VS Code は開いているファイルや参照先の編集中の内容を使い、自動保存しません。CLI はディスク上のファイルを読みます。
比較するときはファイル・参照先・辞書を保存し、言語、読込可能な範囲、ブラウザーの版、フォントを揃えてください。
辞書は `.vspec.md` と同じフォルダーに置きます。`.vspec.md` の `messages` には辞書の相対パスを、CLI の `--messages` には同じ辞書のパスを指定します。

```bash
npx @markvspec/cli@latest export pdf hello.vspec.md --out markvspec-pdf
```

`hello.pdf` の目次から同じ状態を開き、HTML と見出しやボタンを見比べます。文言を「Next」に変えた場合は、両方に「Next」と表示されます。

![PDF の状態ビューに同じ Hello MarkVSpec と Continue が表示される](../../assets/walkthrough/hello-pdf-ja.png)

PDF 出力には Chrome 互換ブラウザが必要です。環境にブラウザが見つからない場合は、HTML 出力を使って内容を確認してください。

PDF 出力は、issue、仕様レビュー、非エンジニア向け共有など、固定された見た目で渡したい場合に使います。
内容を直すときは `.vspec.md` ファイルを編集し、共有用の HTML や PDF をもう一度出力します。

### PDF を配る前に確認する

1. [設計書の掲載順](../reference/output.md#contents)に沿って[状態別ビュー](../reference/output.md#views)を開き、プレビューと同じ状態やシナリオを比べます。
2. 図が出ないときは[遷移表](../reference/output.md#transitions)で行き先を確認します。プロジェクトの[診断](../reference/output.md#diagnostics)は各画面の後にまとまります。
3. [リンク・画像・改ページ](../reference/output.md#print)を点検します。出力に差があれば [PDF 出力の手順](../recipes/pdf-export.md)で条件をそろえます。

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
