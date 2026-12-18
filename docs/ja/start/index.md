# はじめる

最初の目標は、見出しとボタンのある画面をプレビューで確認することです。どちらの方法でもリポジトリの取得は不要です。

- **ブラウザで試す**　[見学会の申し込み画面を作る](../guide/index.md#workshop)と、文言や並び順を変えた結果をすぐに確認できます。インストールは不要です。再読み込みの前に **Download** で `hello-screen.vspec.md` を保存してください。
- **VS Code で編集を続ける**　拡張機能を入れたら、保存したファイルを開いて [Step 3](#open-preview) に進みます。これから作る場合は Step 2 の `hello.vspec.md` を使います。

<div id="5分で試す"></div>

## VS Code で画面を作る

### Step 1: 拡張を入れる

[MarkVSpec for VS Code](https://marketplace.visualstudio.com/items?itemName=wamukat.markvspec) を VS Code Marketplace から入れます。

ターミナルから入れる場合は、次のコマンドを使います。

```bash
code --install-extension wamukat.markvspec
```

<div id="hello-source"></div>

### Step 2: Hello Screen を作る

VS Code で空のフォルダーを開き、`hello.vspec.md` を作ります。次の内容を貼り付けて保存します。

この作例の見出しは `E-Title` の `label` で変更できます。新しい見出しには [`level` と `text`](../reference/elements.md#textlabelvalue) を使います。

```markdown markvspec
---
id: SCR-HELLO
type: screen
title: Hello Screen
route: /hello
locale: ja
---

# SCR-HELLO Hello Screen

## States

- idle*

## Layout: mobile

### L-Page Hello page

- stack
- gap: md
- align: center

#### Items

- E-Title
- E-Lead
- E-ContinueButton

## Elements

### E-Title Heading

- level: 1
- label: Hello MarkVSpec

### E-Lead Paragraph

- text: This is the minimum screen specification that still renders a useful preview.

### E-ContinueButton Button

- label: Continue
- variant: primary
- action: A-Continue

## Actions

### A-Continue Continue

#### From

- idle

#### P1: Process Stay on the current screen

- state: idle
```

<div id="open-preview"></div>

### Step 3: プレビューを開く

VS Code で `.vspec.md` を開いたまま **F1** を押し、コマンドパレットから次の項目を選びます。

```text
MarkVSpec: Open Preview
```

左の Markdown に対応するプレビューが右に開きます。見学会の例なら、変更した見出しやボタンの文言を確認します。

Hello Screen では「状態ビュー」で mobile の idle を探します。「Hello MarkVSpec」、説明文、「Continue」の順に表示されれば成功です。ボタンの動作は同じ画面にとどまる設定です。

Hello Screen を作ったら、[最初の画面](./first-screen.md)でボタンの文言を変えてみましょう。診断が出たら、[プレビューから編集箇所に戻る手順](./preview.md#プレビューから編集箇所に戻る)を確認します。

![VS Code で hello.vspec.md と MarkVSpec プレビューを並べて表示している画面](../../assets/walkthrough/hello-ja.png)

### Step 4: HTML / PDF を出力する

ここからは共有するときだけ行います。F1 を押し、コマンドパレットで `MarkVSpec: Export` と入力します。[出力](./export.md)で HTML と PDF の違いを確認できます。

```text
MarkVSpec: Export Static HTML
MarkVSpec: Export PDF
```

![VS Code コマンドパレットで MarkVSpec の HTML / PDF 出力コマンドを表示している画面](../../assets/walkthrough/export-commands.png)

Node.js 22 以上と npm があれば、CLI でも出力できます。`hello.vspec.md` のあるフォルダーでターミナルを開きます。詳しいオプションは [CLI](../reference/cli.md) を参照してください。

```bash
npx @markvspec/cli@latest export html hello.vspec.md --out markvspec-html
npx @markvspec/cli@latest export pdf hello.vspec.md --out markvspec-pdf
```

## 詳細

- [最初の画面](./first-screen.md): Hello Screen の読み方。
- [プレビュー](./preview.md): VS Code ライブプレビューの開き方。
- [出力](./export.md): HTML / PDF 出力の使い方。

最初は1画面につき1つの `.vspec.md` で始めます。複数の画面 / テンプレートをまとめて
確認したくなったら、後から `.vspec.project.md` を追加します。プロジェクトファイルは
[ファイル形式](../reference/file-format.md) で説明しています。

## 次に読む

- [サンプル](../examples/index.md): 追加で読める例。
- [ガイド](../guide/index.md): MarkVSpec の基本。
- [リファレンス](../reference/index.md): 記法の詳細。
