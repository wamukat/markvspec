# 文書構造を読み、画面の文言を変える

画面の見出しを「Welcome」に変えたいときと、なぜその見出しを置くかを説明したいときでは、書く場所が違います。MarkVSpec は見出しの深さで説明の対象を、箇条書きで画面の内容や動作を読み取ります。

## 一画面の原文を上から読む

次の図は、見本「Hello Screen」の文書構造です。一段深くなると、上の項目の中に入ります。例えば `label` は `E-Title` の指定で、`E-Title` は `Elements` に属します。

```text
--- … ---             種類、ID、タイトル
# SCR-HELLO …         画面
├─ ## States         画面の状態
├─ ## Layout: mobile どこに置くか
│  └─ ### L1:L-Page …    配置をまとめる枠
│     └─ #### Items   上から並べる項目の ID
│        ├─ - E-Title
│        ├─ - E-Lead
│        └─ - E-ContinueButton
├─ ## Elements        何を表示するか
│  ├─ ### 1:E-Title Heading
│  │  ├─ - level: 1
│  │  └─ - label: Hello MarkVSpec
│  ├─ ### 2:E-Lead Paragraph
│  └─ ### 3:E-ContinueButton Button
└─ ## Actions         ボタンを押した結果
   └─ ### A1:A-Continue Continue
```

同じ `E-Title` が二度出てきます。`Items` に置くのは表示する場所を示す参照で、`Elements` に書くのはその中身です。順番を変えるなら前者、見出しの文字を変えるなら後者を編集します。`1:` は図と表を見比べるための番号なので、参照には付けません。

動きがある画面では [状態](views.md)を `## States`、[操作と結果](actions.md)を `## Actions` に書きます。ボタンの `action` にある ID を探すと、その操作を定義した見出しにたどり着きます。

<div id="画面の文言だけを変える"></div>

## 文言を変える場所と並び順を変える場所を比べる

手元のボタン名を変えるときは、[VS Code で原文を開いて](editor.md)、`## Elements` から今のボタン名を探します。`Button` の見出しで ID を確かめ、`label:` の右側だけを書き換えます。

[Hello Screen の編集画面](../../../examples/editor/hello-screen.html)で試しましょう。英語の見本では、`## Layout: mobile` の `#### Items` に `E-Title`、`E-Lead`、`E-ContinueButton` が並びます。図を押すと拡大できます。

![変更前。左の Items の最後が E-ContinueButton で、右の図では説明文の下に Continue がある。](../../assets/manual-editing/hello-initial.png)

`### 3:E-ContinueButton Button` の `- label: Continue` を `- label: 次へ` に変えます。ボタン名だけが変わり、位置と `action: A-Continue` は同じです。

![文言を変えた後。左の label と右のボタンが「次へ」になり、ボタンは説明文の下にある。](../../assets/manual-editing/hello-label.png)

### ボタンを説明文の上に移す

同じ原文の `#### Items` で、`- E-ContinueButton` の行を `- E-Lead` のすぐ上に移します。`## Elements` は触りません。図で「次へ」が見出しと説明文の間に移れば成功です。

![並べ替えた後。左の Items では E-ContinueButton が二番目になり、右では「次へ」の下に説明文がある。](../../assets/manual-editing/hello-order.png)

`- E-ContinueButton` を `- E-Lead` の下に戻してから、次に進みます。

### 見出しと説明文を変える

`#### Items` の先頭の ID、`E-Title` を `## Elements` で探してください。

次は変更前の見出しです。`### 1:E-Title Heading` にある `label` を `Welcome` に変えます。

```text
## Elements               ← 節
└─ ### 1:E-Title Heading  ← 要素
   ├─ - level: 1          ← 階層
   └─ - label: Hello MarkVSpec
                    ↑ 画面の文言
```

プレビューの図で見出しだけが「Welcome」に変わり、下の説明文とボタン名は変わりません。ボタン名は未編集なら「Continue」、先ほど変更した場合は「次へ」です。説明文は `### 2:E-Lead Paragraph` の `text` です。

次に `E-Lead` の `- text:` の右側だけを「続けるには下のボタンを押してください。」に変えます。見出しとボタンの間にある文章が変わります。

一方、`# SCR-HELLO Hello Screen` 直下の「This example teaches…」で始まる段落は、設計書で画面全体を説明します。この段落を「初めて訪れた人に次の操作を案内する。」に変えても、図の文言は変わりません。

変更の理由は `### 1:E-Title Heading` と箇条書きの間に段落で書きます。設計書の読者にだけ伝わり、画面の文言は変わりません。

例えば「初めての利用者を迎える。」と書き、編集画面で **Download** を押します。保存した `hello-screen.vspec.md` を [VS Code でプレビュー](editor.md#拡張をインストールしてプレビューを開く)します。図の見出しは「Welcome」のままです。**Element Summary** の `E-Title` の行を見ると、**Description** に理由の先頭の段落が載ります。

<details>
<summary>二段落目以降も設計書の読者に渡すとき</summary>

[通常形式（classic）の HTML と PDF を作り](share.md)、同じ行に二段落目の末尾まで載っているか確認します。以前の版では PDF も先頭の段落だけになるため、その場合は全文を確認した HTML を渡します。

</details>

変更の理由を設計書に残さず、編集する人だけに伝える場合は、[作業メモを本文と別の行に書きます](../reference/file-format.md#authoring-comments)。`.vspec.md` を渡すとメモも読めます。

[節の順序と参照範囲](../reference/sections.md)で、ほかの節を追加する位置も確認できます。

<div id="map-title"></div>

<div id="原稿と図を見比べる"></div>

## 説明がどの項目に属するかを読む

次はログイン画面から入力欄の定義を抜き出した図です。枠の内側は、外側の項目に属します。青い枠は要素をまとめた節、緑の枠はメールアドレスの入力欄、オレンジの枠はプレビューに使う指定です。

<figure class="document-structure-visual" aria-label="ログイン画面の仕様書と各部分の役割">
  <div class="ds-header"><strong>文書の基本情報</strong><code>---<br>id: SCR-LOGIN<br>type: screen<br>title: Login<br>---<br># SCR-LOGIN Login</code></div>
  <div class="ds-prose"><strong>画面全体の説明</strong><code>登録済みのアカウントでログインする。</code></div>
  <div class="ds-section"><strong>節</strong><code>## Elements</code>
    <div class="ds-prose"><strong>節の説明</strong><code>ログインに必要な項目をまとめる。</code></div>
    <div class="ds-entity"><strong>入力欄の定義</strong><code>### E-EmailInput Input</code>
      <div class="ds-prose"><strong>入力欄の目的</strong><code>本人の確認に登録メールアドレスを使う。</code></div>
      <div class="ds-body"><strong>画面に使う指定</strong><code>- label: Email<br>- type: email</code></div>
      <div class="ds-prose"><strong>入力欄の補足</strong><code>メールアドレスの前後の空白は取り除く。</code></div>
    </div>
    <div class="ds-prose"><strong>節全体の補足</strong><code>### Section Notes<br><br>すべての入力欄をキーボードで移動できるようにする。</code></div>
  </div>
  <div class="ds-free"><strong>自由に書ける節</strong><code>## Notes<br><br>初回ログインの案内は別途検討する。</code></div>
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

緑の枠の中にある「入力欄の補足」（Entity Notes） はメールアドレス欄だけの補足です。`### Section Notes` で緑の枠を出ると、そこからは入力欄全体への補足になります。`## Notes` からは独立した節です。

<div id="terms-title"></div>

## 説明の置き場所と用語

- **Document Header**　冒頭の YAML と `# SCR-HELLO Hello Screen`。画面全体の情報です。
- **Document Lead**　最初の `##` までに書く画面全体の説明です。
- **Section**　`## Elements` など、仕様を目的別に分ける節です。
- **Section Lead**　節の見出しの下、最初の定義の前に置く説明です。
- **Entity Block**　`### 1:E-Title Heading` のように、要素やアクションを ID 付きの見出しで定義します。
- **Entity Lead**　定義の冒頭に書く目的や設計意図です。
- **Structured Body**　`- label: Hello MarkVSpec` など、検証や表示に使う指定を箇条書きで書きます。[表のサンプルデータ](gallery.md#part-table)も、`sample rows:` の下に行ごとに `- row:` を置き、列と値を一段下げて書きます。
- **Entity Notes**　項目の箇条書きの後に書く、その項目の補足です。
- **Section Notes**　節全体の補足です。最後の定義の後に `### Section Notes` で区切ります。
- **Free-form Section**　`## Notes` や `## Open Questions` など、本文を Markdown のまま残す節です。

<div id="rules-title"></div>

原文では、**Lead は見出しの直後、Notes は指定の後** に書きます。検証や画面の描画に使う指定は **Structured Body** に書きます。独自の `##` 見出しで始めた節は Markdown のまま残ります。

<div id="language-title"></div>

レビューでは「下に追記」よりも「メール欄の Entity Notes に追記」のように、対象と場所を指定すると伝わります。

<div id="comments-title"></div>

## 作業メモを出力から除く

`<!-- 文言を確認 -->` を独立した行に書きます。複数行にまたがるコメントも、独立したブロックならプレビューや出力に載りません。段落内のコメントは本文の一部として扱われるため、非表示のメモには使えません。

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

ここで扱った節に加えて、検証や履歴の位置、共通枠と部分画面の違いは[文書構造の全体図](../reference/structure.md)で確認できます。

次は[申込フォームの仕様書から操作の結果を読み取ります](read.md)。自分で書き始めるなら、[白紙から申込画面を作って](screen.md)項目の追加と並べ替えを試せます。既存のファイルを読むときは[見出しや記号](syntax.md)、[画面データの宣言](views.md#表示式と画面データ)を参照してください。
