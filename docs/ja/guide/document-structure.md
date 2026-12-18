# 文書構造

画面に表示する言葉と、設計書を読む人への説明を書き分けます。[Hello Screen](../../../examples/editor/hello-screen.html) の `## Elements` で、画面の見出しを定義する `label` を探してください。

[用語を引く](#terms-title) · [項目を並べる](./layout.md) · [要素を編集する](./elements.md) · [データの保存先を決める](./screen-data.md)

## Hello Screen で試す

次は変更前の見出しです。`### 1:E-Title Heading` にある `label` を `Welcome` に変えます。

```text
## Elements               ← 節
└─ ### 1:E-Title Heading  ← 要素
   ├─ - level: 1          ← 階層
   └─ - label: Hello MarkVSpec
                    ↑ 画面の文言
```

プレビューの図で見出しだけが「Welcome」に変わり、下の説明文と「Continue」は残ります。説明文は `### 2:E-Lead Paragraph` の `text` です。

一方、`# SCR-HELLO Hello Screen` 直下の「This example teaches…」で始まる段落は、設計書で画面全体を説明します。この段落を「初めて訪れた人に次の操作を案内する。」に変えても、図の文言は変わりません。

変更の理由は `### 1:E-Title Heading` と箇条書きの間に一段落で書きます。設計書の読者にだけ伝わり、画面の文言は変わりません。

変更の理由を設計書に残さず、編集する人だけに伝える場合は、[作業メモを本文と別の行に書きます](../reference/file-format.md#authoring-comments)。`.vspec.md` を渡すとメモも読めます。

[節の順序と参照範囲](../reference/sections.md)で、ほかの節を追加する位置も確認できます。

<div id="map-title"></div>

<div id="原稿と図を見比べる"></div>

## Markdown と図を見比べる

ここからは別の例で、ログイン画面の説明がどの部分に属するかを見ます。枠の内側は、外側の項目に属します。青い枠は要素をまとめた節、緑の枠はメールアドレスの入力欄、オレンジの枠はプレビューに使う指定です。

<figure class="document-structure-visual" aria-label="ログイン画面の仕様書と各部分の役割">
  <div class="ds-header"><strong>Document Header</strong><code>---<br>id: SCR-LOGIN<br>type: screen<br>title: Login<br>---<br># SCR-LOGIN Login</code></div>
  <div class="ds-prose"><strong>Document Lead</strong><code>登録済みのアカウントでログインする。</code></div>
  <div class="ds-section"><strong>Section</strong><code>## Elements</code>
    <div class="ds-prose"><strong>Section Lead</strong><code>ログインに必要な項目をまとめる。</code></div>
    <div class="ds-entity"><strong>Entity Block</strong><code>### E-EmailInput Input</code>
      <div class="ds-prose"><strong>Entity Lead</strong><code>本人の確認に登録メールアドレスを使う。</code></div>
      <div class="ds-body"><strong>Structured Body</strong><code>- label: Email<br>- type: email</code></div>
      <div class="ds-prose"><strong>Entity Notes</strong><code>メールアドレスの前後の空白は取り除く。</code></div>
    </div>
    <div class="ds-prose"><strong>Section Notes</strong><code>### Section Notes<br><br>すべての入力欄をキーボードで移動できるようにする。</code></div>
  </div>
  <div class="ds-free"><strong>Free-form Section</strong><code>## Notes<br><br>初回ログインの案内は別途検討する。</code></div>
</figure>

<details id="source-title">
<summary>図に対応する Markdown を見る</summary>

```markdown markvspec
---
id: SCR-LOGIN
type: screen
title: Login
---
# SCR-LOGIN Login

登録済みのアカウントでログインする。

## Elements

ログインに必要な項目をまとめる。

### E-EmailInput Input

本人の確認に登録メールアドレスを使う。

- label: Email
- type: email

メールアドレスの前後の空白は取り除く。

### Section Notes

すべての入力欄をキーボードで移動できるようにする。

## Notes

初回ログインの案内は別途検討する。
```

</details>

緑の枠の中にある **Entity Notes** はメールアドレス欄だけの補足です。`### Section Notes` で緑の枠を出ると、そこからは入力欄全体への補足になります。`## Notes` からは独立した節です。

<div id="terms-title"></div>

## 説明の置き場所と用語

- **Document Header**　冒頭の YAML と `# SCR-HELLO Hello Screen`。画面全体の情報です。
- **Document Lead**　最初の `##` までに書く画面全体の説明です。
- **Section**　`## Elements` など、仕様を目的別に分ける節です。
- **Section Lead**　節の見出しの下、最初の定義の前に置く説明です。
- **Entity Block**　`### 1:E-Title Heading` のように、要素やアクションを ID 付きの見出しで定義します。
- **Entity Lead**　定義の冒頭に書く目的や設計意図です。
- **Structured Body**　`- label: Hello MarkVSpec` など、検証や表示に使う指定を箇条書きで書きます。`sample rows:` など、表を使える箇所もあります。
- **Entity Notes**　項目の箇条書きの後に書く、その項目の補足です。
- **Section Notes**　節全体の補足です。最後の定義の後に `### Section Notes` で区切ります。
- **Free-form Section**　`## Notes` や `## Open Questions` など、本文を Markdown のまま残す節です。

<div id="rules-title"></div>

設計書では、**Lead は対象の前、Notes は後** に表示されます。検証や画面の描画に使う指定は **Structured Body** に書きます。独自の `##` 見出しで始めた節は Markdown のまま残ります。

<div id="language-title"></div>

レビューでは「下に追記」よりも「メール欄の Entity Notes に追記」のように、対象と場所を指定すると伝わります。

<div id="comments-title"></div>

## 作業メモを出力から除く

`<!-- 文言を確認 -->` を独立した行に書きます。複数行のコメントもブロック全体がプレビューと出力から除かれ、前後の段落は残ります。段落内のコメントは本文の一部として扱われるため、非表示のメモには使えません。

たとえば `ログインする。<!-- 要確認 -->` は段落内のコメントです。次のように独立させると、設計書に残るのは最初と最後の段落です。

```text
登録済みのアカウントでログインする。

<!-- 文言を確認 -->

<!--
初回ログイン時の案内を確認する。
担当は設計チーム。
-->

パスワードを忘れた場合は再設定できる。
```

<div id="080-のデータの置き場所"></div>
<div id="データの保存先と有効範囲を決める"></div>

URL のページ番号を受け取って後の操作で使う方法は、[画面データ](./screen-data.md) に移りました。
