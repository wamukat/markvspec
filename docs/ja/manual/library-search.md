# 2　蔵書を検索して予約画面へ進む

[前の章](library.md)で作った予約画面には、「銀河鉄道の夜」と表示されています。本のタイトルを「銀河」までしか覚えていない人は、どうやってこの画面にたどり着くのでしょうか。

「銀河」で検索して「銀河鉄道の夜」が1冊見つかり、その本を予約する場面を設計しましょう。手元の `book.vspec.md` は残し、同じフォルダーに `search.vspec.md` を作ってください。

<figure class="library-pair">
  <figcaption>「銀河」で検索したときの画面例</figcaption>
  <div>
    <strong>検索前</strong>
    <img src="/markvspec/manual-files/library/figures/idle.png" width="704" height="270" alt="「本のタイトル」欄に「銀河」と入力し、その下に「蔵書を検索」ボタンがあり、結果の表はまだない。" />
  </div>
  <div>
    <strong>1冊見つかったとき</strong>
    <img src="/markvspec/manual-files/library/figures/find.png" width="704" height="490" alt="「本のタイトル」欄と検索ボタンの下に、本ID 42「銀河鉄道の夜」の行と「この本の予約へ」ボタンが出る。" />
  </div>
</figure>

<span id="書名欄と検索ボタンを自分で並べる"></span>

<div id="本のタイトルの入力欄と検索ボタンを並べる"></div>

## 本のタイトルの入力欄の下に検索ボタンを置く

前の章の予約ボタンを思い出してください。本のタイトルの入力欄を上に、検索ボタンを下に出すには、**どこで順番を決めますか。**

まず自分で書いてみましょう。`book.vspec.md` の先頭から `## Elements` までを手掛かりにしてください。新しい画面の ID は `SCR-SEARCH`、名前は「蔵書検索」、最初の状態は `idle` です。次の二つを縦に並べます。

- 「本のタイトル」欄は `E-Query Input`。配置には `- "本のタイトル": E-Query` と書きます。定義には `- label: 本のタイトル` も加えます。`source: data` と `sample: 銀河` で入力例を見せます。`required: true` で必須とします。
- 検索ボタンは `E-Search Button`。押すと何が起こるか伝わる名前を付けてください。

<details>
<summary>書き出しに迷ったら、ここまでの原文を見る</summary>

```markdown markvspec
---
id: SCR-SEARCH
type: screen
title: 蔵書検索
locale: ja
---

# SCR-SEARCH 蔵書検索

## States

- idle*

## Layout: desktop

### L-Page 蔵書検索

- stack

#### Items

- "本のタイトル": E-Query
- E-Search

## Elements

### E-Query Input

- label: 本のタイトル
- required: true
- source: data
- sample: 銀河

### E-Search Button

- label: 蔵書を検索
```

</details>

保存して、検索画面の原文から **MarkVSpec: Open Preview** を実行します。プレビューのタイトルが「蔵書検索」に変わったら、「状態ビュー」を開きます。「銀河」の下にボタンが出ましたか。順番が逆なら `#### Items` の2行を入れ替えましょう。`## Elements` で定義を書く順番はそのままで構いません。

<div id="1冊見つかったときだけ結果を見せる"></div>

## 検索結果があるときだけ表を見せる

入力欄には「銀河」を残し、その下に本のタイトル全体を表示したいところです。いつも表が出ていたら、まだ検索していない人にも結果が見えてしまいます。

`## States` の `- idle*` の下に `- found` を、`#### Items` の末尾に `- E-Results` を足します。`## Elements` の末尾に表の定義を加えてください。

```markdown markvspec-skip reason=requires-cross-section-context
### E-Results Table

- source: data
- Columns:
  - bookId: 本ID
  - title: 本のタイトル
- sample rows:
  - row:
    - bookId: 42
    - title: 銀河鉄道の夜
- visible when: found
```

`Columns` で列を決め、`sample rows` に図に載せる1行を書きました。予約画面で本のタイトルを変えた人は、表の `title` も合わせましょう。

プレビューの状態ビューで `idle` と `found` を見比べてください。`found` だけに本の番号 `42` と本のタイトルが並びます。番号しか見えないときは、表を右にスクロールするか、プレビューの幅を広げてください。

どの1行がこの違いを作っていますか。最後の `visible when` を一度外し、両方の図を確認してから元に戻しましょう。

## 0件のときと障害のときで案内を変える

見つからなければ別の本のタイトルを試せます。図書館のサーバーが止まっていたら、本のタイトルを変えても探せません。この違いを次の行動が分かる文で伝えましょう。

`## States` の `idle*` と `found` の間に `- searching` を、`found` の後に `- empty` と `- failed` を1行ずつ追加します。`#### Items` の末尾には `- E-Empty` と `- E-Error` を追加してください。

`## Elements` の末尾に、0件のときだけ出る `Text` と、障害のときだけ出る `Banner` を自分で定義してみましょう。前の章で混雑を伝えたときの書き方が使えます。

<details>
<summary>二つの案内の書き方を見る</summary>

```markdown markvspec-skip reason=requires-cross-section-context
### E-Empty Text

- value: 該当する本がありません。別の本のタイトルで検索してください。
- visible when: empty

### E-Error Banner

- tone: danger
- text: 検索できません。しばらくしてから再検索してください。
- visible when: failed
```

</details>

`empty` と `failed` の図で、それぞれの案内が一つだけ出ることを確かめます。どちらにも結果の表は出ません。

<span id="書名が空なら送信を止める"></span>

## 本のタイトルが空なら送信を止める

0件と空欄は違います。本のタイトルが空のときは検索する前に、どこに何を入れるのかを伝えましょう。ファイルの末尾に入力の検査を書きます。

```markdown markvspec-skip reason=requires-cross-section-context
## Validations

### V1:V-Query 本のタイトルの入力

- target: E-Query
- check: required
- message: 本のタイトルを入力してください。
```

`target` が検査する欄、`check: required` が必須の検査です。これをいつ使うか、検索ボタンの処理で決めます。

1. `E-Query` と `E-Search` の定義に、それぞれ `- disabled when: searching` を足します。検索中の二重送信を防ぎます。
2. `E-Search` に `- action: A-Search` を足します。
3. `## Validations` の**直前**に次の処理を入れます。

```markdown markvspec-skip reason=requires-cross-section-context
## Actions

### A-Search 蔵書を検索する

#### From
- idle
- found
- empty
- failed

#### P1: Process 本のタイトルを確認する
- receive:
  - validation: V-Query.result
- case: invalid
  - state: idle
  - display:
    - target: E-Query.error
    - message: V-Query.messages
  - stop
- case: valid
  - continue

```

検査を通ったら何を送りますか。今の `continue` の下に、「本のタイトル」欄の値を `q` として送る処理を続けて書きます。

```markdown markvspec-skip reason=requires-cross-section-context
#### P2: Process 本のタイトルを送る
- request:
  - method: GET
  - path: /books
  - params:
    - q: E-Query.value
- case: sent
  - state: searching

```

送信まで書けました。次は、返事を受け取る操作を `## Validations` の直前に加えます。返事の参照先は `P1` と `P2` のどちらでしょうか。

```markdown markvspec-skip reason=requires-cross-section-context
### A-Receive 検索結果を受け取る

#### From
- searching

#### P1: Process 結果を読み取る
- receive:
  - response: A-Search.P2.response
- case: found
  - response: 200 1件
  - state: found
- case: empty
  - response: 200 0件
  - state: empty
- case: failure
  - response: 503 unavailable
  - state: failed
```

ここまで保存したら、プレビューの「5. アクション詳細」で `A-Search` をたどります。空欄なら `P1` で「本のタイトルを入力してください。」を入力欄の下に表示し、`stop` で送信を止めます。入力があれば `continue` で `P2` へ進み、入力した値を `q` として送ります。

返信を読む `A-Receive` が参照するのは、送信した `P2` の応答です。検索が終わって0件なら `empty`、障害で検索できなければ `failed`。それぞれ先ほどの図と合っていますか。プレビューで実際に図書館に問い合わせることはありません。

## 見つかった本の番号を予約画面に渡す

本のタイトルが同じでも、番号が違えば別の本です。予約する本は番号で指定します。今回は結果が1冊の例に絞り、渡す値を `42` に固定します。

`search.vspec.md` の `#### Items` で `- E-Results` の直後に `- E-Open` を加え、`## Elements` の末尾にボタンを定義します。

```markdown markvspec-skip reason=requires-cross-section-context
### E-Open Button

- label: この本の予約へ
- action: A-Open
- visible when: found
```

`## Actions` の末尾、つまり `## Validations` の直前に、移動先と渡す値を書きます。

```markdown markvspec-skip reason=requires-cross-section-context
### A-Open 予約画面を開く

#### From
- found

#### P1: Process 1件だけ見つかった本のIDを渡す
- case: selected
  - navigate: SCR-BOOK
  - params:
    - bookId: 42
```

`found` の図で表の下に「この本の予約へ」が出ることを確かめます。次に、目次の「9. 画面遷移」で `A-Open` の行を探しましょう。移動先が `SCR-BOOK`、渡す値が `bookId: 42` になっていますか。結果を複数行に増やしても、この指定では常に `42` を渡します。

今度は **`book.vspec.md`** を開きます。プレビューのタイトルが「本の予約」に切り替わらなければ、原文にカーソルを置き **MarkVSpec: Open Preview** を実行します。

ファイル先頭の `title` の下に `route: /books/:bookId` を加えて、番号を受け取れるようにします。`A-Reserve` の `path` の行を、字下げを保って次の行に置き換えます。

```markdown markvspec-skip reason=requires-cross-section-context
  - path: /books/${route.bookId}/reservations
```

`bookId` に `42` が入ると、送信先は元の `/books/42/reservations` になります。原文で検索結果の番号、`A-Open` の値、予約先の順にたどってみましょう。予約画面の本のタイトルは引き続き図の見本です。

## 予約の上限に達したらどうするか

3冊まで予約できる図書館で、すでに3冊予約している人がもう1冊予約しようとしました。前の章の混雑時と同じように「少し待ってから」と勧めてよいでしょうか。

`book.vspec.md` に `limited` という状態を作り、理由を表示して再予約を防ぎます。

1. `## States` に `- limited` を追加します。
2. `#### Items` の `- E-Error` の下に `- E-Limit` を足します。
3. `E-Reserve` の `- hidden when: done` を残し、その下に `- hidden when: limited` を足します。
4. `## Elements` の末尾に案内を加えます。

```markdown markvspec-skip reason=requires-cross-section-context
### E-Limit Banner

- tone: warning
- text: 予約は3冊までです。すでに3冊予約しています。
- visible when: limited
```

サーバーが上限に達したと知らせる返事を、この例では `409 limit` とします。`A-Receive` の最後の `case` の後に、次の分岐と図書館の規則を追加します。

```markdown markvspec-skip reason=requires-cross-section-context
- case: business-rule-violation
  - response: 409 limit
  - business rule: R-Limit
  - state: limited
  - display:
    - target: E-Limit
    - message: R-Limit.messages

## Business Rules

### R1:R-Limit 予約上限

- description: 同時に予約できるのは3冊まで。
- messages:
  - 予約は3冊までです。すでに3冊予約しています。
```

`R-Limit` に規則と案内をまとめ、`display` でその案内を出す場所を指定しました。図の見本は `E-Limit` の `text` に書いた文です。上限を変えるときは規則、メッセージ、図の文が一致するようにします。

予約画面の `failed` と `limited` を見比べてください。混雑時にはボタンが残り、上限に達したときは理由だけがボタンの代わりに出ます。`A-Reserve` の `From` にも `limited` が含まれていないことを確認しましょう。

**完了時や上限に達したときもボタンが残る場合**は、`E-Reserve` の `hidden when` を見直します。`done or limited` とつなぐと、プレビューは条件を判定できません。手順3のように、状態ごとに一行ずつ書きます。

<figure class="library-pair">
  <figcaption>予約できなかったときの違い</figcaption>
  <div>
    <strong>混雑（failed）</strong>
    <img src="/markvspec/manual-files/library/figures/failed.png" width="704" height="478" alt="混雑の案内の下に「この本を予約」ボタンが残る。" />
  </div>
  <div>
    <strong>予約上限（limited）</strong>
    <img src="/markvspec/manual-files/library/figures/limited.png" width="704" height="398" alt="すでに3冊予約しているという案内があり、予約ボタンはない。" />
  </div>
</figure>

<details>
<summary>ここまでの原文を見比べる</summary>

[蔵書検索の例](../../../docs-site/public/manual-files/library/12/search.vspec.md)と[本の予約の例](../../../docs-site/public/manual-files/library/12/book.vspec.md)で、同じ ID の定義と使い方を確認できます。

</details>

二つの画面がつながりました。次は[検索と予約を一冊にまとめます](library-deliver.md)。
