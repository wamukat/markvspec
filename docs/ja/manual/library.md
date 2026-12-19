# 1　本を一冊予約する

「銀河鉄道の夜」を中央館で受け取りたい。予約ボタンを押しても、すぐには返事が来ません。もう一度押していいのでしょうか。

このチュートリアルでは、蔵書を検索して本を予約するまでの画面仕様書を VS Code で作ります。まず[予約画面の仕様書](https://wamukat.github.io/markvspec/manual-files/library/07/book.html)を一枚書き、次に検索画面をつなぎ、最後に二画面を一冊の PDF にまとめます。

最初の目標は、プレビューに**本のタイトルを一つ表示する**ことです。

<figure class="library-pair">
  <figcaption>このチュートリアルで作る二つの画面</figcaption>
  <div>
    <strong>まず作る「本の予約」</strong>
    <img src="/markvspec/manual-files/library/figures/book.png" width="704" height="348" alt="「銀河鉄道の夜」の下に、中央館を選んだ受取館の欄と「この本を予約」ボタンが並ぶ。" />
  </div>
  <div>
    <strong>次に作る「蔵書検索」</strong>
    <img src="/markvspec/manual-files/library/figures/find.png" width="704" height="490" alt="「本のタイトル」欄と検索ボタンの下に、本ID 42「銀河鉄道の夜」の行と「この本の予約へ」ボタンが出る。" />
  </div>
</figure>

<span id="書名を表示する"></span>

## 本のタイトルを表示する

1. VS Code の「拡張機能」で `@id:wamukat.markvspec` を検索し、発行元が `wamukat` の **MarkVSpec** をインストールします。発行元を信頼するか聞かれたら、検索した ID と発行元をもう一度確認してください。
2. 空のフォルダー `library` を作り、VS Code の「フォルダーを開く」で開きます。
3. `book.vspec.md` を新規作成し、次の原文を先頭の `---` から貼り付けて保存します。

```markdown markvspec
---
id: SCR-BOOK
type: screen
title: 本の予約
locale: ja
---

# SCR-BOOK 本の予約

## States

- ready*

## Layout: desktop

### L-Page 予約画面

- stack

#### Items

- E-Book

## Elements

### E-Book Heading

- level: 1
- label: 銀河鉄道の夜
```

`book.vspec.md` の本文をクリックし、コマンドパレット（Windows・Linux は Ctrl+Shift+P、Mac は ⇧⌘P）で **MarkVSpec: Open Preview** を実行します。

隣に開くのは仕様書全体です。プレビューの目次で **4. 状態ビュー** を選び、`ready` の「ワイヤーフレーム」まで進みます。本のタイトルとして「銀河鉄道の夜」が見えますか。

`ready*` は予約する前の状態で、`*` は最初に表示する状態の印です。

最後の `label` を好きな本のタイトルに変えて保存してください。図では本のタイトルが変わります。仕様書のタイトルは「本の予約」のままです。以降の例と合わせるため、本のタイトルを「銀河鉄道の夜」に戻しておきましょう。

<details>
<summary>図が出ない、または変わらないとき</summary>

- 図が出ないときは、ファイル名の末尾が `.vspec.md` であることと、先頭に空行がないことを確認します。原文からもう一度 **MarkVSpec: Open Preview** を実行してください。
- 保存して数秒待っても前の図が残るときは、プレビューのタイトルが「本の予約」か確かめて上部の **更新** を押します。図の位置がずれたら、目次の「状態ビュー」に戻ります。

[拡張機能の確認手順](editor.md)

</details>

<span id="書名の下に予約ボタンを置く"></span>

## 本のタイトルの下に予約ボタンを置く

この先は同じファイルに少しずつ書き足します。各見出しの前には空行を入れ、`#` の数と箇条書きの字下げを見本に合わせてください。まず `E-Book` が出てくる二か所を探しましょう。

- `Items` は配置するものの一覧です。`stack` では上から順に並びます。
- `Elements` はそれぞれの中身です。`E-Book` という ID で、配置と中身がつながります。

ボタンにも `E-Reserve` という ID を付けます。`#### Items` の `- E-Book` のすぐ下に `- E-Reserve` と書き、ファイルの末尾に次の定義を追加してください。

```markdown markvspec-skip reason=requires-cross-section-context
### E-Reserve Button

- label: この本を予約
```

保存したら、本のタイトルの下にボタンがあるか確かめます。今度は**定義を動かさずに、ボタンを本のタイトルの上に移せますか。**

<details>
<summary>移し方を確認する</summary>

`Items` の二行を入れ替えます。図でも上下が入れ替わったら、本のタイトルが先になるように戻してください。図にボタンが出ないときは、一覧と定義の ID が同じか確かめましょう。

</details>

## 受取館を選べるようにする

本のタイトルとボタンの間に「受取館」という案内と、館を選ぶ欄を入れます。`#### Items` の一覧を次の四行にします。

```markdown markvspec-skip reason=requires-cross-section-context
- E-Book
- E-BranchLabel
- E-Branch
- E-Reserve
```

次の二つの定義をファイルの末尾に追加します。

```markdown markvspec-skip reason=requires-cross-section-context
### E-BranchLabel Text

- value: 受取館

### E-Branch Select

- initial value: 中央館
- options:
  - 中央館
  - 北館
```

`中央館` と `北館` の行は、どちらも `- options:` より半角スペース二つ分だけ下げます。保存すると、プレビューには中央館が出ます。北館を最初に見せるには、どの行を変えますか。選択肢の順序を変えずに試してください。

`initial value` を北館にして表示が変わったら、中央館に戻します。図は仕様を確認するための見本です。図の中で実際に本を予約することはできません。

## 返事を待つ間は二重送信を防ぐ

最初の問いに戻ります。二度押しを防ぐなら、いつボタンを使えなくすればよいでしょうか。送信前と返事を待つ間を別々の図にしてみます。

最初に書いた `## States` の `- ready*` の下に、返事を待つ状態 `- waiting` を一行追加してください。

`E-Reserve` の `label` の下に `- disabled when: waiting` を追加します。送信した後に受取館だけ変更できると、どの館に申し込んだのか分からなくなります。`E-Branch` にも同じ条件を加えてください。`- initial value` と行頭をそろえます。

待つ理由も伝えましょう。`Items` の末尾に `- E-Wait` を、`Elements` の末尾に次の定義を追加します。

```markdown markvspec-skip reason=requires-cross-section-context
### E-Wait Text

- value: 予約中です
- visible when: waiting
```

保存して「状態ビュー」の `ready` と `waiting` を見比べます。目次の「状態比較」では、操作できない項目に「無効」と表示されます。`waiting` の図だけに「予約中です」が出て、選択欄とボタンが無効になります。`visible when` は表示する条件、`disabled when` は表示したまま操作を止める条件です。

<figure class="library-pair">
  <figcaption>予約ボタンを押す前と押した後</figcaption>
  <div>
    <strong>予約前（ready）</strong>
    <img src="/markvspec/manual-files/library/figures/book.png" width="704" height="348" alt="「銀河鉄道の夜」の下に、中央館を選んだ受取館の欄と「この本を予約」ボタンが並ぶ。" />
  </div>
  <div>
    <strong>返事待ち（waiting）</strong>
    <img src="/markvspec/manual-files/library/figures/wait.png" width="704" height="392" alt="受取館と予約ボタンが灰色になり、下に「予約中です」と出る。" />
  </div>
</figure>

## 予約できたときと、混雑していたときを描き分ける

予約できたら受付完了を伝えます。混雑で失敗したら、受取館を確認して再試行できるようにします。

1. `States` の末尾に `- done` と `- failed` を一行ずつ追加します。
2. `Items` の `- E-Reserve` の直前に `- E-Error` を、一覧の最後に `- E-Done` を追加します。
3. `Elements` の末尾に次の定義を追加します。

```markdown markvspec-skip reason=requires-cross-section-context
### E-Done Text

- value: 予約を受け付けました
- visible when: done

### E-Error Banner

- tone: danger
- text: 受付が混み合っています。少し待ってから、もう一度予約してください。
- visible when: failed
```

`done` の図を見てください。今のままでは、受付が済んだのにもう一度予約できそうです。`E-BranchLabel`、`E-Branch`、`E-Reserve` の各定義に `- hidden when: done` を追加します。

本のタイトルと完了の文だけが残りましたか。`failed` には混雑の案内と、使える予約ボタンが残ることも確認してください。

## ボタンを押した後の流れを決める

図を見れば、どんな状態があるかは分かります。では、どの操作で次の状態に進むのでしょうか。

`E-Reserve` の `label` の下に `- action: A-Reserve` を加え、ファイルの末尾に次の節を追加します。

```markdown markvspec-skip reason=requires-cross-section-context
## Actions

### A-Reserve 予約を送る

#### From
- ready

#### P1: Process 受取館を送る
- request:
  - method: POST
  - path: /books/42/reservations
  - params:
    - branch: E-Branch.value
- case: sent
  - state: waiting
```

`From` は操作を始められる状態です。送るのは42番の本の予約で、`branch: E-Branch.value` は受取館の選択値を使う指定です。ここには「中央館」と固定せず、値の参照先を書きます。送信した時点ではまだ `waiting` です。

**混雑の後も予約できるでしょうか。**

1. まだ書き換えずに、`failed` で「ボタンは使えるように見えるか」「予約を送る操作を始められるか」の答えを一つずつメモします。
2. プレビューの「状態比較」で `failed` の行を、「アクション詳細」で `A-Reserve` の「遷移元」を見て、予想と比べます。
3. 混雑が解消したらもう一度申し込めるように、`#### From` の `- ready` の下に `- failed` を加えて保存します。二か所のうち、どちらが変わりましたか。

<details>
<summary>変更前と変更後を見比べたら確認する</summary>

ボタンは変更前から有効に見えます。変わったのは操作の遷移元です。`ready` だけだったところに `failed` が加わり、混雑後も予約を送れる仕様になりました。

</details>

最後に、返事を読む処理を末尾に追加します。`A-Reserve.P1.response` は先ほどの送信に対する返事です。

```markdown markvspec-skip reason=requires-cross-section-context
### A-Receive 予約の返事を読む

#### From
- waiting

#### P1: Process 受付結果を確認する
- receive:
  - response: A-Reserve.P1.response
- case: success
  - response: 201 created
  - state: done
- case: failure
  - response: 503 unavailable
  - state: failed
```

保存してプレビューの目次の「5. アクション詳細」で `A-Reserve` の遷移元を確認します。`ready` と `failed` から送信でき、`waiting` からは送信できません。受信側の `A-Receive` では、成功の `201` で `done`、混雑の `503` で `failed` に進みます。ここで書いた通信は仕様書に記録されるだけです。

## 受け手に再試行の条件を伝える

プレビューから `book.vspec.md` の本文にカーソルを戻し、コマンドパレットで **MarkVSpec: Export Static HTML** を実行します。保存先を確認し、`book.html` という名前で保存します。保存した HTML をブラウザーで開きます。

原文を閉じて、冒頭の問いに答えてみましょう。「状態ビュー」でボタンの見え方を、「アクション詳細」で予約を始められる条件を確認します。返事を待つ間と、混雑の返事を受けた後の違いを説明できれば、一画面の完成です。

[予約画面の完成例と照合する](../../../docs-site/public/manual-files/library/07/book.vspec.md)

[次は、自分で検索画面を書き、予約画面につなぎます](library-search.md)。今の `book.vspec.md` はそのまま使います。
