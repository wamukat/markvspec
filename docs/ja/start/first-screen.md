# 最初の画面

ボタンの名前を変えて、画面に表示する言葉とボタンの動作を別々に指定できることを確かめます。

<div id="作る"></div>

## Hello Screen を作り、ボタンの文言を変える

1. VS Code で空のフォルダーを開き、[Hello Screen の全文](./index.md#hello-source)を `hello.vspec.md` に保存します。MarkVSpec 拡張が必要です。
2. コマンドパレットから `MarkVSpec: Open Preview` を実行します。

`## Elements` にある `E-ContinueButton` の `- label: Continue` を `- label: Next` に変えて保存します。

**変更前と変更後**　ボタンの横の2つの ID を見比べます。

![Continue の横に E-ContinueButton と A-Continue](../../assets/walkthrough/continue.png) ![文言は Next に変わり、2つの ID は同じ](../../assets/walkthrough/next.png)

ボタンだけが「Next」に変わります。`action: A-Continue` は同じなので、押した後の状態は `idle` のままです。

<div id="確認すること"></div>

## このファイルが表しているもの

`hello.vspec.md` は「1つの画面を、レビュー可能な Markdown として書く」ための最小単位です。
実装時の部品の分け方や CSS の指定ではなく、画面に必要な情報を次の順に置きます。

- `id` / `type` / `title` / `route`: 文書全体の情報。
- `# SCR-*`: 画面の見出し。画面の名称と画面 ID を合わせて確認できます。
- `States`: プレビューやアクションが参照する画面状態。
- `Layout`: 画面のまとまりと、表示要素の並び。
- `Elements`: 見出し、説明文、ボタンなどの意味。
- `Actions`: ユーザー操作で起きる変化。

<div id="次に直すとしたら"></div>

## Hello Screen を自分の画面に変える

Hello Screen を自分の画面に変える場合は、次の順に変えると崩れにくくなります。

1. Front Matter の `id`、`title`、`route` を実画面に合わせる。
2. `Elements` のラベル（`label`）や表示文（`text`）を実画面の文言に変える。
3. `Layout` の `Items` を、表示したい順番に並べ直す。
4. ボタンやリンクの `action` を、画面で起きる動きに合わせる。

入力欄、バリデーション、サーバーリクエストが必要になったら、Hello Screen に足し続けるより
[ガイド](../guide/index.md) と [レシピ](../recipes/index.md) の該当ページを見ながら増やしてください。

<div id="次"></div>

## プレビューの使い方へ進む

- [プレビュー](./preview.md)
