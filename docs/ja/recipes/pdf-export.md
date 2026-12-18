# PDF出力

<div id="いつ使うか"></div>

<div id="完成イメージ"></div>

## 配布用の PDF を作る

[最初の画面](../start/index.md#hello-source)を `hello.vspec.md` として保存します。先に[ブラウザとファイルを準備](#pdf-environment)します。

1. 1画面を手元で確認するなら [VS Code](#vs-code-から出力する)、繰り返し出力するなら [CLI](#cli-で出力する) を選びます。
2. PDF は単独で出力できます。ここでは印刷時の崩れを見分けるために、同じファイルから比較用の HTML も出力します。CLI の例はファイルのあるフォルダーで実行します。
3. `hello.html` と `hello.pdf` を開き、見出しやボタンを比較します。複数の状態がある画面では、表の右端や改ページの前後で文字が欠けていないか確認します。

<div id="pdf-environment"></div>

<div id="配布前に原稿と環境をそろえる"></div>

<div id="配布前にファイルと環境をそろえる"></div>

## ブラウザとファイルを準備する

- **ブラウザ**　PDF を作るマシンに Chrome、Edge、Brave、Chromium のいずれかをインストールします。CI でも画面を開かずに印刷できる環境と日本語フォントを用意してください。macOS はアプリケーションフォルダー、Windows は標準のインストール先、Linux は `google-chrome` や `chromium` などのコマンドを探します。
- **画像がある場合**　例えば画像の相対パスが `screen.png` なら、画像を参照する仕様書と同じフォルダーに `screen.png` を置きます。画像は仕様書からの相対パスで指定し、配布用の出力先にだけ置いても読み込めません。VS Code では仕様書のフォルダーを開き、信頼できるワークスペースで作業します。単独のファイルを開いただけの場合や信頼されていない場合は、画像の代わりに代替テキストとパスが出ます。
- **表示ラベルを変える場合**　仕様書と同じフォルダーに [辞書](../reference/configuration.md#renderer-message-files)を置きます。例えば VS Code では冒頭の YAML に `messages: ./labels.yml` を追加し、同じフォルダーで実行する CLI では `export html` と `export pdf` の各コマンドの末尾に `--messages labels.yml` を付けます。

**VS Code と CLI の出力を比べる場合**は、両方が同じ印刷レイアウトを使うため、入力や環境の違いを先に確認します。VS Code で出力元に未保存の変更があると、確認が表示されます。**Export** を選ぶと、開いている参照先も含めて編集中の内容を使います。仕様書は自動保存されません。CLI は保存済みの内容を読みます。仕様書・参照先・辞書を保存し、言語、読み込める範囲、ブラウザの版、フォントをそろえます。

## VS Code から出力する

1. `.vspec.md` を VS Code で開く。
2. `MarkVSpec: Open Preview` でプレビューを確認する。
3. コマンドパレットで `MarkVSpec: Export Static HTML` と `MarkVSpec: Export PDF` を順に実行し、それぞれ保存する。
4. 出力された HTML / PDF を開き、画面タイトル、状態、ワイヤーフレーム、メッセージが読めることを確認する。

VS Code から出力すると、プレビューで見たものと出力結果の対応を確認しやすくなります。手元で1画面を共有したい場合はこの方法を優先してください。

## CLI で出力する

対応ブラウザに加えて Node.js 22 以上と npm が必要です。`hello.vspec.md` のあるフォルダーで実行します。`npx` は npm に含まれます。

以下は Bash の例です。`&&` でつないだコマンドは、直前の終了コードが 0 のときだけ実行されます。警告やエラーで止まったら、仕様書を直して検証からやり直してください。

自分の画面で試すには、`hello.vspec.md` を手元のファイルのパスに置き換えます。

```bash
npx @markvspec/cli@latest validate hello.vspec.md --fail-on-warnings &&
npx @markvspec/cli@latest export html hello.vspec.md --out markvspec-html &&
npx @markvspec/cli@latest export pdf hello.vspec.md --out markvspec-pdf
```

### 複数画面の検証と出力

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

## 確認方法

PDF の目次で「状態ビュー」から mobile の `idle` に移動します。下の例では、見出し「Hello MarkVSpec」、説明文の末尾「useful preview.」、ボタン「Continue」が同じページに収まっています。ページ番号は環境によって変わります。

![状態遷移表の下に Hello Screen のワイヤーフレーム全体が収まった PDF の1ページ](../../assets/walkthrough/hello-pdf-ja.png)

1. 同じ状態の HTML と PDF を開き、タイトル、見出し、ボタン、メッセージを照合します。長い表の右端や改ページの前後で文字が切れていないか確認します。
2. [リンクと画像](../reference/output.md#print)を確認します。相対リンクは印字されたパスを照合します。画像が代替テキストとパスになったら、[配置と読み込み条件](#pdf-environment)を見直します。
3. 遷移図が出ないときは[遷移表](../reference/output.md#transitions)で起点と行き先を追います。
4. 読む人には確認した PDF を渡します。編集する人には、必要に応じて仕様書と参照先一式へのリンクを添えます。

<div id="よくある落とし穴"></div>

## 出力できない、または表示が崩れるとき

- PDF が作られない場合は、まず HTML を出力します。HTML が正しければ、実行環境で対応ブラウザを起動できるか確認します。PDF だけで文字が欠ける場合はフォントや改ページを確認します。
- HTML にも同じ誤りがあれば、仕様書と参照先を確認し、`.vspec.md` を直してから再出力します。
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
