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

<div id="id-と状態を記述し説明文を添える"></div>

## 自分の画面に項目を足すときの書き分け

文書全体の情報は先頭の Front Matter に置きます。個々の項目は、次の表で書く場所を決めてから見出しと箇条書きで定義します。

| 決めたいこと | 書く場所 |
| --- | --- |
| 何を、どの順で見せるか | `## Elements` で要素を定義し、`## Layout: mobile` などの `Items` に ID を並べる |
| 最初にどの状態を見せるか | `## States` で初期状態の名前に `*` を付ける。印は一つだけ |
| ボタンを押したら何をするか | `## Actions` に処理を書き、ボタンから `action` で参照する |
| 入力が正しいか | 1項目は [`## Field Validations`](./validation.md#クライアント単項目チェック)、複数の項目を比べるなら [`## Cross-field Validations`](./validation.md#クライアント複合項目チェック) |
| 業務上どの条件で許可するか | `## Business Rules` |
| 設計書の読者に何を補足するか | [節の冒頭の段落や `## Notes`](./document-structure.md)。補足には Markdown の表も使える |

画面には `SCR-*`、配置のまとまりには `L-*`、要素には `E-*`、操作には `A-*`、業務ルールには `R-*` を使います。`### 1:E-Title Heading` の `1:` は図と定義を対応付ける目印（`marker`）で、省略できます。`### E-Title Heading` と書いても、`Items` から参照する ID は `E-Title` です。

## 次に読むもの

- [文書構造](./document-structure.md)
- [節の推奨順](../reference/sections.md#書ける構文)と[見出しの文法](../reference/grammar.md#entity-headings)
- [状態](./states.md)
- [レイアウト](./layout.md)

- [Hello Screen](../../../examples/showcase/hello-screen.html)
- [リファレンス](../reference/index.md)
