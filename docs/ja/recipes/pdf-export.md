# PDF出力

<div id="いつ使うか"></div>

<div id="完成イメージ"></div>

## 配布用の PDF を作る

[最初の画面](../start/index.md#hello-source)を `hello.vspec.md` として保存します。PDF の作成には Chrome、Edge、Brave、Chromium のいずれかが必要です。

1. 1画面を手元で確認するなら [VS Code](#vs-code-から出力する)、繰り返し出力するなら [CLI](#cli-で出力する) を選びます。
2. PDF は単独で出力できます。ここでは印刷時の崩れを見分けるために、同じファイルから比較用の HTML も出力します。CLI の例はファイルのあるフォルダーで実行します。
3. `hello.html` と `hello.pdf` を開き、見出しやボタンを比較します。複数の状態がある画面では、表の右端や改ページの前後で文字が欠けていないか確認します。

**VS Code と CLI の出力を比べる場合だけ**、先に仕様書・参照先・辞書を保存し、言語、読み込める範囲、ブラウザの版、フォントをそろえます。VS Code は未保存の編集も使いますが、CLI は保存済みの内容を読みます。

## VS Code から出力する

1. `.vspec.md` を VS Code で開く。
2. `MarkVSpec: Open Preview` でプレビューを確認する。
3. コマンドパレットで `MarkVSpec: Export Static HTML` と `MarkVSpec: Export PDF` を順に実行し、それぞれ保存する。
4. 出力された HTML / PDF を開き、画面タイトル、状態、ワイヤーフレーム、メッセージが読めることを確認する。

VS Code から出力すると、プレビューで見たものと出力結果の対応を確認しやすくなります。手元で1画面を共有したい場合はこの方法を優先してください。

## CLI で出力する

CLI を使う場合は、対応ブラウザに加えて Node.js 22 以上と npm が必要です。`npx` は npm に含まれます。

以下は Bash の例です。`&&` でつないだコマンドは、直前の終了コードが 0 のときだけ実行されます。警告やエラーで止まったら、仕様書を直して検証からやり直してください。

自分の画面で試すには、`hello.vspec.md` を手元のファイルのパスに置き換えます。

```bash
npx @markvspec/cli@latest validate hello.vspec.md --fail-on-warnings &&
npx @markvspec/cli@latest export html hello.vspec.md --out markvspec-html &&
npx @markvspec/cli@latest export pdf hello.vspec.md --out markvspec-pdf
```

CLI は次の場面に向いています。

- CI で自分の `.vspec.md` を検証する。
- レビュー用 HTML をまとめて生成する。
- リリース成果物として PDF を作る。
- ローカルプレビューを使わずに出力だけ確認する。

複数画面をまとめて出力するには、対象の仕様書だけを `screens` にまとめ、その一つ上のフォルダーで次の順に実行します。直下とサブフォルダーの両方を検証し、警告やエラーがあれば出力に進みません。

```bash
npx @markvspec/cli@latest validate screens --fail-on-warnings &&
npx @markvspec/cli@latest export pdf screens --out review-02
```

例えば2画面のうち1つで冒頭の `id` と見出しの画面 ID が食い違うと、警告で検証の終了コードが 1 になり、PDF はどちらも作られません。ID をそろえて保存し、上の2行をまとめて実行し直します。

### 今回配る PDF を選ぶ

1. 実行ごとに新しい出力先を指定します。前回の `hello.pdf` を残したまま、今回は `review-02` に出力します。
2. 終了コードが 0 以外なら配布を止めます。失敗しても、以前の PDF や途中まで作ったファイルが残ることがあります。
3. 今回の対象と、端末に表示された入力パス・出力先を一つずつ照合します。たとえば `screens/main.vspec.md` と `screens/mobile/form.vspec.md` なら、配るのは `review-02/main.pdf` と `review-02/form.pdf` です。件数だけで判断せず、両方を開いて内容も確認してください。

CLI が同じ場所に作る `.pdf-source.html` は PDF 生成用の中間ファイルです。フォルダーごと渡すと前回の成果物や中間ファイルが混ざるため、確認した PDF だけを選びます。

出力画面のラベルに独自メッセージファイルが必要な場合は `--messages <path>` を使います。
`diagnose input`、入力パターン、メッセージファイル、出力名、PDF ブラウザの詳細は
[CLI リファレンス](../reference/cli.md) を参照してください。

<div id="配布前に原稿と環境をそろえる"></div>

## 配布前にファイルと環境をそろえる

[リンク・画像・改ページ](../reference/output.md#print)を確認します。相対リンクは印字されたパスを照合し、画像が代替テキストとパスになったらファイルから画像を読めるか確認します。図が出なければ[遷移表](../reference/output.md#transitions)で起点と行き先を追います。

## 確認方法

PDF の目次で「状態ビュー」から mobile の `idle` に移動します。下の例では、見出し「Hello MarkVSpec」、説明文の末尾「useful preview.」、ボタン「Continue」が同じページに収まっています。ページ番号は環境によって変わります。

![状態遷移表の下に Hello Screen のワイヤーフレーム全体が収まった PDF の1ページ](../../assets/walkthrough/hello-pdf-ja.png)

- HTML 出力が対象画面の `.html` を作る。
- HTML をブラウザで開き、タイトル、状態、ワイヤーフレーム、アクションが読める。
- PDF 出力で改ページやテキストのはみ出しが目立たない。
- CI で使う場合、コマンド、出力ディレクトリ、ブラウザ依存が明確になっている。
- 共有先には出力物だけでなく、必要ならソース `.vspec.md` へのリンクも添える。

## よくある落とし穴

- PDF だけを確認すると、レイアウト崩れの原因を追いにくくなります。まず HTML 出力を確認します。
- ソースと出力物を別々に修正しない。修正は `.vspec.md` に戻してから再出力します。
- PDF 出力には Chrome、Edge、Brave、Chromium のいずれかが必要です。CI ではブラウザ依存を事前に用意します。
- 別のフォルダーにある同名の `login.vspec.md` をまとめて出力すると、どちらも `login.pdf` になるため失敗します。入力ファイルを一つずつ指定し、別々の出力先に書き出してください。

## 関連サンプル

リンク先では仕様書とブラウザのプレビューを確認できます。PDF の改ページを確認するには、仕様書を保存して出力してください。

- [Hello Screen](../../../examples/showcase/hello-screen.html): 最小構成の画面。
- [Login](../../../examples/showcase/login-basic.html): フォームとアクションを含む画面。
- [Async Fetching](../../../examples/showcase/async-loading.html): 複数の状態がある画面。

## 関連リファレンス

- [出力](../start/export.md)
- [CLI リファレンス](../reference/cli.md)
- [ファイル形式リファレンス](../reference/file-format.md)
- [制限事項リファレンス](../reference/limitations.md)
