# 最初の画面

目的に合う実習を一つ選んでください。別々のファイルで始められます。

- [Hello Screen の文言を変える](#作る)　VS Code で、ボタンの名前だけを変えても動作が変わらないことを確かめます。
- [図書館で本を予約する](#reservation)　ブラウザで文言を変更し、続きは VS Code で編集します。受取館の選択、予約中の二重操作の防止、失敗後の再試行までを一画面で表します。

<div id="作る"></div>

## Hello Screen を作り、ボタンの文言を変える

1. VS Code で空のフォルダーを開き、[Hello Screen の全文](./index.md#hello-source)を `hello.vspec.md` に保存します。MarkVSpec 拡張が必要です。
2. **F1** でコマンドパレットを開き、 `MarkVSpec: Open Preview` を実行します。

`## Elements` にある `E-ContinueButton` の `- label: Continue` を `- label: Next` に変えて保存します。

**変更前と変更後**　ボタンの横の2つの ID を見比べます。

![Continue の横に E-ContinueButton と A-Continue](../../assets/walkthrough/continue.png) ![文言は Next に変わり、2つの ID は同じ](../../assets/walkthrough/next.png)

ボタンだけが「Next」に変わります。`action: A-Continue` は同じなので、押した後の状態は `idle` のままです。

<div id="確認すること"></div>

## このファイルが表しているもの

`hello.vspec.md` は「1つの画面を、レビュー可能な Markdown として書く」ための最小単位です。
実装時の部品の分け方や CSS の指定ではなく、画面に必要な情報を次の順に置きます。

- `id` / `type` / `title` / `route`: 文書全体の情報。
- `# SCR-*`: 画面の見出し。画面の名称と画面 ID を合わせて確認できます。
- `States`: プレビューやアクションが参照する画面状態。
- `Layout`: 画面のまとまりと、表示要素の並び。
- `Elements`: 見出し、説明文、ボタンなどの意味。
- `Actions`: ユーザー操作で起きる変化。

<div id="次に直すとしたら"></div>

## Hello Screen を自分の画面に変える

同じ画面の文言を直すだけなら、上の「Next」のように `label` や `text` だけを変えます。ここでは別の画面を作るために、`hello.vspec.md` を `welcome.vspec.md` にコピーします。

1. コピーの冒頭の `---` で囲んだ部分（Front Matter）を `id: SCR-WELCOME`、`title: ようこそ`、`route: /welcome` に変えます。`type` と `locale` は残します。
2. すぐ下の見出しも `# SCR-WELCOME ようこそ` に変えます。先に保存して警告が出たら、見出しに古い `SCR-HELLO` や `Hello Screen` が残っていないか確認します。
3. プレビューで設計書のタイトルと画面内の見出しを見比べます。画面にはまだ「Hello MarkVSpec」と出ます。`Elements` の `E-Title` を `- label: ようこそ` に変えると、画面内の見出しも変わります。
4. `Layout` の `Items` で `E-Lead` を `E-ContinueButton` の下に移すと、説明文がボタンの後に表示されます。

ボタンの操作を変えるときは、`action: A-Continue` から `Actions` の `### A-Continue Continue` をたどります。そこで操作の結果を決めるのが `- state: idle` です。操作の ID も変える場合は、ボタンの参照と操作の見出しの両方を同じ ID にします。片方だけ変えると参照が切れます。

[プロジェクト索引](../guide/project-documents.md)を使う場合は、`screens` に新しい画面の `id` と索引からの相対パス `path` を追加します。`title` も指定する場合は新しい画面名に合わせます。

送信と応答を一から書く場合は、次の実習で新しいファイルを開きます。今の画面に機能を加えたい場合は、[ガイド](../guide/index.md)と[レシピ](../recipes/index.md)から選んでください。

<div id="reservation"></div>

## 図書館で本を予約する

「予約を押したあと、返事を待つ間にもう一度押せる？」

この問いに画面図と処理の両方で答えられる仕様を作ります。図書館への通信は発生しません。

### 1　ブラウザでボタンの名前を変える

[予約画面をブラウザで編集する](../../../examples/editor/book-start.html)

画面の仕様と、その初期表示が並びます。インストールは不要です。

1. `title: 本の予約` と `label: 予約` を探します。ボタンに出るのはどちらでしょう。
2. `- label: 予約` を `- label: この本を予約` に変えます。ボタンだけが変わり、本のタイトルは「銀河鉄道の夜」のままなら成功です。
3. 今度は自分で本のタイトルを変えます。ここでは表示名だけを変えます。見本では「走れメロス」にしました。
4. **Download** で変更したファイルを保存し、テキストエディターで開きます。変更後の本のタイトルとボタン名が両方あれば、続きはいつでも始められます。

ここで終了しても、[完成した画面図](../../../examples/showcase/book.html)で待機中と失敗時を見比べても構いません。完成図は配布用の見本です。変更した本のタイトルは保存したファイルに残ります。

### 2　手元のPCで続きを開く

VS Code の拡張機能で `wamukat.markvspec` を検索し、MarkVSpec をインストールします。保存したファイルか、[最初の画面](../../../examples/editor/book-start.html)で **Download** したファイルを開きます。未編集のファイルから始めた場合は、手順1の本のタイトルとボタン名の変更を加えて保存します。ファイル名の末尾は `.vspec.md` にします。

F1 で `MarkVSpec: Open Preview` を実行します。`ready` の画面に変更した本のタイトルと「この本を予約」が出たら準備完了です。

**空のファイルから始める場合**は、新規に `book.vspec.md` を作り、[開始ファイル](../../../examples/editor/book-start.html)の先頭の `---` から `#### Items` までをコピーします。その下に次の内容を入れて保存し、同じ手順でプレビューを開きます。

```markdown markvspec-skip reason=requires-cross-section-context
- E-Book
- E-Reserve

## Elements

### E-Book Heading

- level: 1
- label: 走れメロス

### E-Reserve Button

- label: この本を予約
```

以降は同じファイルを編集します。やり直すときは「元に戻す」を使うか、手順ごとに作業フォルダーの外に保存しておいたコピーから再開します。実習の途中でも[完成例の仕様と図](../../../examples/showcase/book.html)を参照できます。開始版と完成版は同じ画面の別の版なので、プロジェクトに両方を登録しないでください。

### 3　受取館をボタンの上に置く

末尾に見出しと選択欄を追加します。`E-Branch` はこの欄を指す名前です。

```markdown markvspec-skip reason=requires-cross-section-context
### E-BranchLabel Text

- value: 受取館

### E-Branch Select

- initial value: 中央館
- options:
  - 中央館
  - 北館
```

次に `#### Items` の `- E-Reserve` の下に `- E-BranchLabel` と `- E-Branch` を一行ずつ追加します。ボタンの下に「受取館」が現れ、最初は中央館が表示されます。

**ボタンの行だけを動かして、受取館の下へ移してください。** 図が本のタイトル、受取館、ボタンの順で、`options` に中央館と北館が残れば成功です。並び順は `Items`、選べる館は `Elements` で決まります。

### 4　返事を待つ間は押せなくする

まず、操作の前後を描き分けます。`## States` の `- ready*` の下に `- waiting` と `- done` を一行ずつ追加します。星印は最初の状態です。

ボタンと選択欄の両方に、次の二行を追加します。選択欄では「北館」の次に、`- options:` と同じ深さで書きます。

```markdown markvspec-skip reason=requires-cross-section-context
- disabled when: waiting
- hidden when: done
```

`E-BranchLabel` の `value` の下にも `- hidden when: done` を加えます。選択欄だけを隠すと「受取館」の文字が残るためです。

`Items` の末尾に `- E-Wait`、`- E-Done` を一行ずつ追加し、ファイル末尾に次を書きます。

```markdown markvspec-skip reason=requires-cross-section-context
### E-Wait Text

- value: 予約中です
- visible when: waiting

### E-Done Text

- value: 予約を受け付けました
- visible when: done
```

プレビューで状態ごとの図を見ます。`ready` では押せるボタンが、`waiting` では無効なボタンと「予約中です」が見えます。`done` では本のタイトルと受付結果が残り、ボタンと受取館は消えます。

次に、どの操作で状態が変わるかを書きます。ボタンの `label` の下に `- action: A-Reserve` を追加し、ファイル末尾に次を書きます。この実習では、本のタイトルを変えても、送信先の本の番号は例として `42` に固定します。予約するときは、選んだ受取館も送ります。`branch: E-Branch.value` は、選択した値を `branch` という名前で送る指定です。自分の案件では、受け手が求める項目名と値（館名か館コードか）を確認してください。送信項目がなければ `params` のまとまりは省けます。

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

### A-Receive 予約の返事を読む

#### From
- waiting

#### P1: Process 受付結果を確認する
- receive:
  - response: A-Reserve.P1.response
- case: success
  - response: 201 created
  - state: done
```

送信できた時点の `sent` から、返事を受け取る `A-Receive` の `From` までをつなぐ状態を探します。両方が `waiting` なら、受付成功の返事が来るまで完了表示は出ません。`A-Reserve` の `From` に `done` がないことも確かめます。

### 5　混雑で失敗したらやり直せるようにする

図書館から「混雑で受け付けられない」と返ってきました。理由をどこに出すか、どの状態から予約を押し直せるか、先に決めてください。

見本では、ボタンの直前に理由を出し、失敗した画面から再送できます。

1. `States` に `- failed` を追加し、`Items` の `- E-Reserve` の直前に `- E-Error` を入れます。
2. `## Actions` の直前に次の案内を入れます。

```markdown markvspec-skip reason=requires-cross-section-context
### E-Error Banner

- tone: danger
- text: 受付が混み合っています。少し待ってから、もう一度予約してください。
- visible when: failed
```

3. `A-Receive` の成功の分岐に続けて、次の分岐を追加します。

```markdown markvspec-skip reason=requires-cross-section-context
- case: failure
  - response: 503 unavailable
  - state: failed
```

4. `A-Reserve` の `From` に `- failed` を追加します。これで、押せるように見えるボタンと、再送を許す処理がそろいます。

`failed` だけに案内があり、再送後の `waiting` では案内が消えることを確認します。

`503 unavailable` はこの例で決めた混雑時の応答です。別の案件で「予約済み」を 409 で返す場合は、その応答に対応する分岐と、利用者に示す案内を決めます。状態名だけから失敗の理由は分かりません。

**二つの間違いを試す**　`Items` の `E-Error` だけを `E-Eror` に変え、VS Code の「問題」で参照先が見つからない指摘を確認して戻します。次に `path` の本の番号を42から24に変えます。番号が違っても書き方は正しいため、診断では見つかりません。送信先を読み、本の番号を42に戻します。

### 6　別の人に読んでもらう

[完成した仕様と状態別の図](../../../examples/showcase/book.html)　[完成ファイルを開いて保存する](../../../examples/editor/book.html)

自分のファイルを保存し、F1 から `MarkVSpec: Export Static HTML` を実行します。出力したHTMLをブラウザで開き、本のタイトルを確認して相手に渡します。

「混雑で断られたら、もう一度予約できますか。どこを見てそう判断しましたか」と聞いてみましょう。`failed` の図で案内とボタンを指し、`A-Reserve` のアクション詳細の「遷移元」（`From`）にも `failed` を見つけられたら、表示と処理の両方が伝わっています。

読み方が割れたら、案内文か開始条件のどちらに原因があるかを確かめ、そこを直してもう一度出力します。

**次は自分の要件から一画面を作る**　「誰が、何を選び、何を押すか」を一文にします。たとえば「参加者が日程を選び、講座に申し込む」。[開始ファイル](../../../examples/editor/book-start.html)を別名で保存し、本のタイトルとボタンを置き換えます。次に手順3の選択欄を日程に変え、返事を待つ間と、満席だったときに何を選び直せるかを決めてみてください。

### 自分の案件で変更を確かめる

- [入力内容を確かめる](../guide/validation.md)ときは、判定する項目とエラーを出す場所を分けます。
- [読み込みとエラー](../recipes/loading-error.md)では、取得先が変わっても図だけでは気づけない例を確認できます。
- [共有する形式を選ぶ](./export.md)ときは、受け取った人がどの画面を読めるかも確認します。

<div id="次"></div>

## プレビューの使い方へ進む

- [プレビュー](./preview.md)
