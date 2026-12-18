# Markdownモデル

見出しの位置を変えずに「Hello」を「Welcome」に直すには、どこを編集すればよいでしょうか。Markdown の見出しで要素を定義し、その下の箇条書きで文言を決めます。配置は別の箇条書きで要素の ID を参照するので、文言だけを変更できます。

[Hello Screen](../../../examples/editor/hello-screen.html) をブラウザで開きます。編集中の内容を残す場合は、**Download** で保存します。保存できたら、編集欄の内容全体を次の例に置き換えてください。初めて試す場合はそのまま置き換えられます。

<div id="最小例"></div>

## 例：配置を保ったまま文言を変える

```markdown markvspec
---
id: SCR-HELLO
type: screen
title: Hello Screen
locale: en
---

# SCR-HELLO Hello Screen

## States

- idle*

## Layout: mobile

### L1:L-Main Main

- stack

#### Items

- E-Title

## Elements

### 1:E-Title Heading

- level: 1
- text: Hello
```

英語の最小例で、`E-Title` の最後の行とプレビューを見比べます。

**変更前**　`- text: Hello` だけが見出しの文言を指定しています。

![見出しに Hello だけが表示される](../../assets/walkthrough/minimal-hello.png)

**変更後**　同じ行を `- text: Welcome` に書き換えます。見出しの位置は変わりません。

![同じ位置の見出しが Welcome に変わる](../../assets/walkthrough/minimal-welcome.png)

VS Code で試す場合は全文を `hello.vspec.md` に保存し、拡張機能の `MarkVSpec: Open Preview` を実行します。

<div id="考え方"></div>

## 見出しで要素を定義し、箇条書きで属性を指定する

1. 先頭の `---` で囲んだ部分に画面の ID やタイトルを書きます。
2. `## Layout: mobile` の `Items` に表示したい要素の ID を並べます。
3. `## Elements` で同じ ID を見つけてください。`### 1:E-Title Heading` が見出しを定義し、箇条書きがその階層と文言を決めます。

`1:E-Title` の `1` は図と表を照合する[マーカー](../reference/ids.md#マーカー付き見出し)です。`Items` には `E-Title` だけを書きます。

今の編集内容を残す場合は **Download** で保存してください。**Reset** で元の作例に戻すと、説明文とボタンも表示されます。

<div id="よくある書き方"></div>

## ID と状態を記述し、説明文を添える

- `SCR-*` は画面、`L-*` はレイアウトグループ、`E-*` は要素、`A-*` はアクション、`R-*` はルールに使う。
- 対象は `### ID Name` または `### marker:ID Name` で書く。目印（`marker`）は省略できます。参照には ID を使います。
- 状態は `## States` の下に箇条書きで書き、初期状態には `*` を1つだけ付ける。
- Front Matter には文書全体の情報だけを書く。個別要素のラベルやアクションは本文に置く。
- `##` セクションは大きな関心ごとで分ける。画面の見え方は `Layout` と `Elements`、振る舞いは `Actions`、業務上の判断は `Business Rules` に書く。
- 1つの入力欄を調べるときは [`## Field Validations`](./validation.md#クライアント単項目チェック)、複数の入力欄を比べるときは [`## Cross-field Validations`](./validation.md#クライアント複合項目チェック) を使う。
- 文章の補足は `## Notes` やセクション直下の本文に置く。構造化された対象の箇条書きと混ぜすぎない。
- 要素やルールは見出しと箇条書きで定義する。Markdown の表は補足説明に使える。

## 次に読むもの

- [文書構造](./document-structure.md)
- [節の推奨順](../reference/sections.md#書ける構文)と[見出しの文法](../reference/grammar.md#entity-headings)
- [状態](./states.md)
- [レイアウト](./layout.md)

- [Hello Screen](../../../examples/showcase/hello-screen.html)
- [リファレンス](../reference/index.md)
