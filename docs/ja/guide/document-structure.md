# 文書構造

<div id="source-title"></div>

<div id="map-title"></div>

画面に表示する言葉と、設計書を読む人への説明を書き分けます。[Hello Screen](../../../examples/editor/hello-screen.html) を開き、`## Elements` を探してください。

## 原稿と図を見比べる

次の図は見出しの定義だけを抜き出し、各行の役割を右に添えたものです。

```text
## Elements                 ← 節
└─ ### 1:E-Title Heading    ← 要素
   ├─ - level: 1            ← 階層
   └─ - label: Hello MarkVSpec
                            ↑ 画面の文言
```

`label` を書き換えると画面の見出しが変わります。変更の理由は `### 1:E-Title Heading` と箇条書きの間に一段落で書きます。設計書の読者にだけ伝わり、画面の文言は変わりません。

[用語を引く](#terms-title) · [データの保存先を決める](#データの保存先と有効範囲を決める) · [要素を編集する](./elements.md)

<div id="terms-title"></div>

<div id="language-title"></div>

<div id="rules-title"></div>

## 説明の置き場所と用語

- **Document Header**　冒頭の YAML と `# SCR-HELLO Hello Screen`。画面全体の情報です。
- **Document Lead**　最初の `##` までに書く画面全体の説明です。
- **Section**　`## Elements` など、仕様を目的別に分ける節です。
- **Section Lead**　節の見出しの下、最初の定義の前に置く説明です。
- **Entity Block**　`### 1:E-Title Heading` から始まる、要素などの定義です。
- **Entity Lead**　定義の冒頭に書く目的や設計意図です。
- **Structured Body**　`- label: Hello MarkVSpec` など、検証や表示に使う指定です。
- **Entity Notes**　項目の箇条書きの後に書く、その項目の補足です。
- **Section Notes**　節全体の補足です。最後の定義の後に `### Section Notes` で区切ります。
- **Free-form Section**　`## Notes` や `## Open Questions` など、本文を Markdown のまま残す節です。

<div id="comments-title"></div>

## 作業メモを出力から除く

`<!-- 文言を確認 -->` を独立した行に書きます。複数行のコメントもブロック全体がプレビューと出力から除かれ、前後の段落は残ります。段落内のコメントは本文の一部として扱われるため、非表示のメモには使えません。

<div id="080-のデータの置き場所"></div>

## データの保存先と有効範囲を決める

[一覧画面](../../../examples/showcase/listing.html) の `page` を例に、入口から表示までを追います。文書には必要な節だけを追加します。

1. `## Entry Points` の `### GET route` で URL の `page` を受け取ります。この例ではキーがなければ 1 です。初回処理だけで使う `restoreInput` は型を指定し、`${entry.restoreInput}` で読みます。
2. 後から使うページ番号は `target: ${model.検索条件.ページ番号}` で保存先を指定します。`## Screen Data` の `fields` に `ページ番号: integer` を宣言します。`source` と `scope` に取得元と有効範囲を書きます。単一の処理で宣言する場合は [Actions の Data](../../../examples/showcase/screen-data.html) も使えます。
3. 表示用のタブ選択などは `## View Context` に分けます。[業務判定](./validation.md)は `## Business Rules`、通信や画面間の受け渡しは [Actions](./actions.md) に書きます。

[節の推奨順と参照範囲](../reference/sections.md) も確認してください。
