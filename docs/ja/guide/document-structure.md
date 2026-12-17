# 文書構造

画面に表示する言葉と、設計書を読む人への説明を書き分けます。[Hello Screen](../../../examples/editor/hello-screen.html) の `## Elements` で、画面の見出しを定義する `label` を探してください。

[用語を引く](#terms-title) · [データの保存先を決める](#データの保存先と有効範囲を決める) · [要素を編集する](./elements.md)

<div id="map-title"></div>

## 原稿と図を見比べる

文書の構造が見えるように、ログイン画面を簡略化した例です。枠の内側は、外側の項目に属します。青い枠は要素をまとめた節、緑の枠はメールアドレスの入力欄、オレンジの枠はプレビューに使う指定です。

<figure class="document-structure-visual" aria-label="ログイン画面の原稿と各部分の役割">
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
<summary>図の原稿を Markdown で見る</summary>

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

### Hello Screen で試す

今度は Hello Screen の見出しの定義だけを見てみましょう。

```text
## Elements               ← 節
└─ ### 1:E-Title Heading  ← 要素
   ├─ - level: 1          ← 階層
   └─ - label: Hello MarkVSpec
                    ↑ 画面の文言
```

`label` を書き換えると画面の見出しが変わります。変更の理由は `### 1:E-Title Heading` と箇条書きの間に一段落で書きます。設計書の読者にだけ伝わり、画面の文言は変わりません。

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

## データの保存先と有効範囲を決める

[一覧画面](../../../examples/showcase/listing.html) の `page` を例に、URL から受け取ったページ番号の保存先を確かめます。文書には必要な節だけを追加します。

1. `## Entry Points` の `### GET route` で URL の `page` を受け取ります。この例ではキーがなければ 1 です。初回処理だけで使う `restoreInput` は型を指定し、`${entry.restoreInput}` で読みます。
2. 後から使うページ番号は `target: ${model.検索条件.ページ番号}` で保存先を指定します。`## Screen Data` の `fields` に `ページ番号: integer` を宣言します。`source` と `scope` に取得元と有効範囲を書きます。単一の処理で宣言する場合は [Actions の Data](../../../examples/showcase/screen-data.html) も使えます。
3. 表示用のタブ選択などは `## View Context` に分けます。[業務判定](./validation.md)は `## Business Rules`、通信や画面間の受け渡しは [Actions](./actions.md) に書きます。

[節の推奨順と参照範囲](../reference/sections.md) も確認してください。
