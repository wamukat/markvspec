# 3　検索と予約を一冊の仕様書にまとめる

[前の章](library-search.md)で作った `search.vspec.md` と `book.vspec.md` を VS Code で開きます。図書館の担当者に、検索した本がどの状態なら予約できるのか、手元の二画面を使って説明できるようにしましょう。

<figure class="library-pair">
  <figcaption>PDF では蔵書検索の仕様に続き、別のページから本の予約が始まります</figcaption>
  <div>
    <strong>1　蔵書検索</strong>
    <img src="/markvspec/manual-files/library/figures/wide.png" width="936" height="590" alt="星空市立図書館の館名の下に検索欄、結果の表、予約画面へ進むボタンがある。" />
  </div>
  <div>
    <strong>2　本の予約</strong>
    <img src="/markvspec/manual-files/library/figures/shared.png" width="844" height="468" alt="検索画面と同じ館名の下に「銀河鉄道の夜」、受取館、予約ボタンがある。" />
  </div>
</figure>

## 広い画面だけ検索ボタンを横に並べる

本のタイトルを入力したら、そのすぐ右で検索できると便利です。でも、スマートフォンでも横に並べたら、入力欄が窮屈になりそうです。今の縦並びを狭い画面用に残しましょう。

`search.vspec.md` の `## Layout: desktop` から `## Elements` の直前までをコピーし、元の配置のすぐ下に貼り付けます。コピーした方の見出しを `## Layout: mobile` に変えます。

元の `desktop` の配置を見てください。ここで `stack` を `row` に変えると、検索結果まで横に並んでしまいます。横に並べたい二つだけを、ひとまとまりにしましょう。

`desktop` の `- "本のタイトル": E-Query` と `- E-Search` の二行を `- L-Search` の一行に置き換えます。そのまとまりの中身を、`## Layout: mobile` の直前に追加します。

```markdown markvspec-skip reason=requires-cross-section-context
### L-Search 検索欄

- row

#### Items

- "本のタイトル": E-Query
- E-Search
```

保存して、プレビューの目次で **4.1. ビューポート desktop** と **4.2. ビューポート mobile** の下にある `found` を順に開きます。検索ボタンは `desktop` では「本のタイトル」欄の右、`mobile` では下にありますか。検索結果はどちらでも検索欄の下に残ります。

<figure class="library-pair">
  <figcaption>検索ボタンの位置を比べる</figcaption>
  <div>
    <strong>広い画面（desktop）</strong>
    <img src="/markvspec/manual-files/library/figures/desktop.png" width="844" height="486" alt="「本のタイトル」欄の右に検索ボタンがあり、下に結果の表がある。" />
  </div>
  <div>
    <strong>狭い画面（mobile）</strong>
    <img src="/markvspec/manual-files/library/figures/mobile.png" width="704" height="490" alt="「本のタイトル」欄、検索ボタン、結果の表が上から順に並ぶ。" />
  </div>
</figure>

## 二画面に同じ館名を出す

館名を両方のファイルに書くと、改称のたびに二か所を直すことになります。共通の外枠を作り、館名の下に各画面の内容を差し込みましょう。

同じフォルダーに `frame.vspec.md` を作り、次の原文を保存します。`slot: main` が差し込み位置です。`required` は、この外枠を使う画面が必ず `main` の中身を用意するという意味です。

```markdown markvspec
---
id: TPL-LIBRARY
type: template
title: 図書館の共通見出し
locale: ja
---

# TPL-LIBRARY 図書館の共通見出し

## States

- idle*

## Layout: desktop

### L-Frame 図書館

- stack

#### Items

- E-Library
- slot: main

## Layout: mobile

### L-Frame 図書館

- stack

#### Items

- E-Library
- slot: main

## Slots

### main 画面の内容

- required

## Elements

### E-Library Text

- value: 星空市立図書館
```

まず検索画面に外枠を付けます。`search.vspec.md` の冒頭で、`locale: ja` の下、閉じる `---` の前に次の三行を追加します。

```yaml
template:
  id: TPL-LIBRARY
  src: ./frame.vspec.md
```

続いて、配置の見出しを二つ書き換えます。中身はそのままです。

- `## Layout: desktop` → `## Slot: main: desktop`
- `## Layout: mobile` → `## Slot: main: mobile`

保存して検索画面をプレビューします。どちらの配置でも、「本のタイトル」欄の上に「星空市立図書館」が出たら、次は予約画面です。

`book.vspec.md` にも同じ三行を追加します。予約画面は両方の幅で縦並びにするので、`## Layout: desktop` を幅の指定がない `## Slot: main` に変えます。保存して、館名の下に本のタイトルが出ることを確認してください。

**試してみましょう。** 館名を好きな名前に変えるとしたら、どのファイルのどの行を直しますか。一行だけ変えて保存し、検索と予約の両方を開き直して確かめます。変更した館名のまま先に進みましょう。

<details>
<summary>片方にしか館名が出ないとき</summary>

館名は `frame.vspec.md` の `E-Library` の `value` です。反映されない画面の `template.src` が同じファイルを指し、`template.id` が外枠の `id` と一致しているか確認します。その画面を選んで **MarkVSpec: Open Preview** を実行してください。

</details>

## 予約ボタンの変更案を点検する

「選んだ館で受け取ると分かるように、予約ボタンの名前だけを変えて」と AI に頼んだとします。次の案をそのまま採用できますか。`-` は削除、`+` は追加する行です。間の行は省略しています。

```diff
-- label: この本を予約
+- label: この受取館で予約する
…
-- disabled when: waiting
```

処理中の図を思い出してください。最後の行を消すと、予約中もボタンが使えるように見えてしまいます。

`book.vspec.md` の `### E-Reserve Button` で `label` だけを「この受取館で予約する」に変えて保存します。`ready` と `waiting` で新しい名前を確認し、`waiting` では引き続きボタンが無効か確かめましょう。

## 検索から予約の順に並べる

作った順番は予約、検索でした。読む人には、利用者が本を探すところから見てもらいたいので、**プロジェクト索引**の `screens` に検索、予約の順で並べます。

同じフォルダーに `library.vspec.project.md` を作り、次の原文を保存します。

```markdown markvspec-skip reason=project-file-example
---
id: PRJ-LIBRARY
type: project
locale: ja
title: 図書館の蔵書検索と予約
templates:
  - id: TPL-LIBRARY
    path: frame.vspec.md
screens:
  - id: SCR-SEARCH
    path: search.vspec.md
  - id: SCR-BOOK
    path: book.vspec.md
---

# PRJ-LIBRARY 図書館の蔵書検索と予約
```

`library.vspec.project.md` の本文をクリックし、コマンドパレットから **MarkVSpec: Open Preview** を実行します。今回は一画面の図に代わって、プロジェクト全体の一覧が開きます。

- 「画面」に「蔵書検索」「本の予約」がこの順で並びますか。
- 「プロジェクト遷移」の表で、`SCR-SEARCH` の `found` から `SCR-BOOK` に進むことを確認します。

画面が足りなければ、`path` とファイル名、`id` と各原文の先頭の ID を照合します。

## 二画面を一冊の PDF にする

ここでは通常形式で出力します。VS Code で画面設計書形式（`handoff`）に切り替えた人は、[出力形式の設定](share.md#vs-code-で画面設計書を出力する)で `markvspec.exportFormat` を `classic` に戻します。設定を変えていない人や、設定項目のない版を使っている人は、そのまま進めます。

出力には Chrome などの[対応ブラウザー](editor.md#読みやすく整えて渡す)が必要です。参照先の編集中の内容も出力に入るので、四つの原文をすべて確認して保存します。索引のプレビューから `library.vspec.project.md` の本文にカーソルを戻し、コマンドパレットで **MarkVSpec: Export PDF** を実行します。保存先とファイル名（既定は `library.project.pdf`）を確認して保存します。

<details>
<summary>HTML で渡す場合</summary>

索引から **MarkVSpec: Export Static HTML** を実行すると、一覧と遷移を共有できます。各画面の本文は入りません。画面ごとに本文を渡すときは、各画面の原文を選んで同じコマンドを実行します。

二画面の本文を一つの HTML にまとめたい場合は、[CLI を用意](share.md#cli-を用意する)し、索引のあるフォルダーで次を実行します。

```bash
markvspec validate library.vspec.project.md --fail-on-warnings
markvspec export html library.vspec.project.md --out review
```

検査結果がエラー・警告ともに0件であることを確認し、`review/library.project.html` をブラウザーで開きます。

</details>

出力した仕様書を開き、原文を閉じて、図書館の担当者の立場で読んでみましょう。[完成例の PDF（約7 MB）](../../../docs-site/public/manual-files/library/16/library.pdf) でも試せます。

- 「蔵書検索」の `found` と「本の予約」の `ready` で、図に出ている本のタイトルは一致しますか。
- 本のタイトルだけでは区別できない場合があります。検索結果の本の番号は「画面遷移」で `SCR-BOOK` に渡す `bookId` と一致しますか。予約側の「アクション詳細」で `A-Reserve` がその番号をどこに使うかも探しましょう。
- `ready`、`waiting`、`limited` のうち、予約ボタンを押せるのはどれですか。押せない二つにはどんな違いがありますか。

<details>
<summary>完成例で答えを確認する</summary>

15ページの検索結果と47ページの予約画面は、どちらも「銀河鉄道の夜」です。予約の図だけでは本の番号までは分かりません。

15ページの本の番号は `42` です。43ページの「画面遷移」で `bookId: 42` を `SCR-BOOK` に渡し、78ページの `A-Reserve` で受け取った番号を送信先の `/books/${route.bookId}/reservations` に使います。

予約を始められるのは、この三つでは47ページの `ready` だけです。50ページの `waiting` は処理中でボタンが無効です。59ページの `limited` は上限の3冊を予約済みで、ボタンの代わりに理由が表示されます。自分の出力でページがずれたら状態名で探してください。

</details>

<details>
<summary>仕上がりが違うときに完成例の原文と見比べる</summary>

[索引](../../../docs-site/public/manual-files/library/16/library.vspec.project.md)で画面の順序を、[外枠](../../../docs-site/public/manual-files/library/16/frame.vspec.md)で館名の位置を確認できます。[検索画面](../../../docs-site/public/manual-files/library/16/search.vspec.md)と[予約画面](../../../docs-site/public/manual-files/library/16/book.vspec.md)では、`Slot` の見出しに幅を指定しているかどうかを見比べてください。

</details>

## 自分で「貸出期間の延長」を設計する

ここまでで蔵書検索と予約の仕様書は完成です。今度は見本を閉じ、新しいファイルで、借りている本の返却期限を延ばす画面を作ってみましょう。

本のタイトルと返却期限を表示し、延長を申し込めるようにします。返事を待っている間は二重に申し込めず、次の予約が入っているときは延長できない理由を伝えてください。

書き終えたら、原文を閉じてプレビューで確かめます。

- 「状態ビュー」で、申し込む前と返事を待つ間の図を見比べます。待っている間も延長を申し込めそうに見えませんか。条件が未評価なら、原文で状態名だけを指定して見直します。
- 「アクション詳細」で、延長を申し込める状態と、送信操作の「開始状態」は一致していますか。延長できたときと、次の予約が入っていたときの返事をそれぞれたどれますか。

プレビューだけを見た人が、どの状態で延長を申し込めるか、なぜ申し込めないかを説明できたら成功です。

次は[自分の業務の画面を一つ書いてみましょう](screen.md)。返事によって画面がどう変わるかを決めるときは、[送信と応答のガイド](response.md)を参照してください。
