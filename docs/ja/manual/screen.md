# 白紙から一画面を作る

申込画面を作ったあと、[同じファイルで送信中の二重操作を防ぎ、メール欄の空欄エラーを表示する](response.md#白紙から作った画面に送信と受信を加える)ところまで試せます。

[問い合わせ画面で空欄時と送信中の違いを確かめる](#空欄のエラーと送信中の図を作る)場合は、後半の実習から始められます。

申込画面を作る場合は、テキストエディターで空のファイルを `apply.vspec.md` として保存します。ブラウザーだけで試す場合は、このページ末尾の[原文の入力欄](#原文を確認する)も使えます。まずメールアドレスとプランを指定する画面を作り、あとから「利用開始日」を追加します。

## 申込フォームを置く

次の全体をファイルに貼り付けます。先頭の `---` から始めてください。

```markdown markvspec
---
id: SCR-APPLY
type: screen
title: プランの申込
locale: ja
---

# SCR-APPLY プランの申込

## States

- idle*

## Layout: desktop

### L-Form 申込欄

- stack
- gap: sm

#### Items

- E-Title
- "メールアドレス": E-Email
- "プラン": E-Plan
- E-Apply

## Elements

### E-Title Heading

- level: 1
- label: プランを選ぶ

### E-Email Input

- placeholder: user@example.com

### E-Plan Select

- initial value: 標準
- options:
  - お試し
  - 標準
  - 法人

### E-Apply Button

- label: 申し込む
- variant: primary
```

ブラウザーでは[原文の入力欄](#原文を確認する)に直接貼り付けるか、保存したファイルを選んで **状態ごとの図を作る** を押します。[VS Code](editor.md) ではコマンドパレットから `MarkVSpec: Open Preview` を実行します。画面図の上から「プランを選ぶ」、メール欄、「標準」と表示された選択欄、「申し込む」の順に見えるか確認します。ボタンを押した後の処理はまだ定義していません。

### どの指定が図のどこを変えるか

- 文書のタイトルを変えるときは先頭の `title` と `# SCR-APPLY` の後ろをそろえます。画面内の「プランを選ぶ」を変えるときは `E-Title` の `label` を編集します。
- 画面の見出しには `Heading` を使い、`level` に 1〜6 の数字で階層を指定します。「プランを選ぶ」を 1 としたら、その下の「料金の内訳」は 2 です。
- `idle*` は最初に見える状態です。ほかの状態が増えても、`*` を付けるのは一つです。
- `L-Form` は配置のまとまりです。`stack` で縦に並べます。画面上の項目名「プラン」は `Items` の引用符の中で変えられます。半角の二重引用符とコロンを使います。
- `E-Plan` はその場所に置く要素の ID です。`Elements` の同じ ID の後ろに型名 `Select` を書き、選択肢を定義します。名前や順番を変えても ID を保てば、処理などからの参照も保てます。

## 利用開始日を加える

手元の画面を使う場合は、今ある項目を一つ選び、その ID が並ぶ `Items` に新しい ID を追加します。追加した新しい ID の定義を `Elements` に一つ作ります。既存の項目は置き換えません。複数の幅で表示するなら、幅ごとに表示先の `Items` に追加します。以下の `L-Fields` は実習で使う配置の ID です。次の例の `E-Apply` は追加位置の直後にある項目、`E-Start` はまだ使っていない ID に読み替えてください。

1. `#### Items` の `- E-Apply` のすぐ上に `- "利用開始日": E-Start` を挿入します。
   - [二つの幅の配置](layout.md)がある場合は、代わりに両方の `L-Fields` の `Items` で「プラン」の下に追加します。
2. `## Elements` の最後の定義の後、次の `##` 見出しがあればその手前に、空行を挟んで次を追記します。

```markdown markvspec-skip reason=requires-cross-section-context
### E-Start DateInput

- initial value: 2027-04-01
```

変更を保存して図を更新します。ブラウザーで手元のファイルを確認する場合は、変更後の原文を貼り直して **状態ごとの図を作る** を押します。「プラン」と「申し込む」の間に日付欄が現れれば成功です。日付の表示順や区切りは閲覧環境によって変わります。次に `Items` の日付の行だけをメール欄の上へ移してみます。定義は `Elements` に残したまま日付が先に表示されます。

日付が出ないときは `E-Start` を検索します。定義しかなければ、画面上の置き場所を指定してください。配置しかなければ、参照先が見つからないという診断が出ます。[送信処理](response.md)があって日付も送る場合は、送信する `params` に `plan` と同じ深さで `- start: E-Start.value` を追加します。

配置と定義がある場合は、二幅なら各幅の `L-Fields` と日付欄の表示を確認します。最初の一幅の例では `#### Items` が `### L-Form` の中にあり、`### E-Start DateInput` が `## Elements` の中にあるか確認します。

## 別の画面を作るとき

一画面につき一つの `.vspec.md` を作ります。複製したら先頭の `id` と最初の見出しにある `SCR-APPLY` の両方を新しい画面 ID に変えます。例えば、完了画面なら `SCR-THANK-YOU` とします。

| 書きたいもの | `type` と ID | 次に確認すること |
| --- | --- | --- |
| 単独の画面 | `screen`、`SCR-` | [節を追加する位置と見出しの書式](syntax.md) |
| 複数画面で共有する外枠 | `template`、`TPL-` | [共通の配置と差し込み先](reuse.md) |
| ほかの画面に埋め込む部分 | `partial`、`PRT-` | [埋め込み先と状態の対応](reuse.md) |

このフォームを使って[幅ごとに並び方を変える](layout.md)か、[入力欄に初期値を入れる](elements.md)ことができます。同じファイルで[申込ボタンに送信・受信と空欄の検査を加える](response.md#白紙から作った画面に送信と受信を加える)と、送信中の二重操作を防げます。別の作例で操作の基本を確認するには、[操作のきっかけと結果を書く](actions.md)を開いてください。

## 空欄のエラーと送信中の図を作る

ここからは別の画面を作ります。`contact.vspec.md` を新しく作り、次の原文をすべて貼り付けて保存します。[完成した原文](../../../docs-site/public/manual-files/contact.vspec.md)とも比べられます。

連絡先が空なら、その欄に案内を出して処理を止めます。入力があれば送信し、返事を待つ間はフォーム全体を無効にします。この実習では送信先を `POST /contact`、送信名を `contact` と仮定します。

```markdown markvspec
---
id: SCR-CONTACT
type: screen
title: 問い合わせ
locale: ja
---

# SCR-CONTACT 問い合わせ

## States

- idle*
- submitting

## Layout: desktop

### L-Form 問い合わせフォーム

- stack
- disabled when: submitting
- gap: sm

#### Items

- "連絡先": E-Contact
- E-Send

## Elements

### E-Contact Input

- placeholder: 電話かメール
- width: medium

### E-Send Button

- label: 送信
- variant: primary
- action: A-Send

## Actions

### A-Send 問い合わせを送信する

#### From
- idle

#### P1: Process 連絡先を検査する

- receive:
  - validation: V-Contact.result
- case: invalid
  - description: 連絡先が空欄
  - display:
    - target: E-Contact.error
    - message: V-Contact.messages
  - stop
- case: valid
  - description: 連絡先を入力済み
  - continue

#### P2: Process 連絡先を送信する

- request:
  - method: POST
  - path: /contact
  - params:
    - contact: E-Contact.value
- case: sent
  - state: submitting
- case: send-failed
  - state: idle

### A-Receive 受付結果を確認する

#### From
- submitting

#### P1: Process 応答を受け取る

- receive:
  - response: A-Send.P2.response
- case: success
  - response: 201 created
  - state: idle
- case: rejected
  - response: 400 invalid input
  - state: idle

## Preview Scenarios

### empty-contact

- state: idle
- cases:
  - A-Send.P1.invalid

## Field Validations

### V1:V-Contact 連絡先の必須検査

- target: E-Contact
- constraints:
  - required:
    - message: 連絡先を入力してください。
```

### 三つの図を照合する

[原文の入力欄](#原文を確認する)でファイルを選ぶか、先頭の `---` から最後の行まで貼り付けます。**状態ごとの図を作る**を押し、エラーと警告がともに 0 件であることと、次の違いを確認します。VS Code ではプレビューの「状態ビュー」（State Views）から各図を開けます。

| 図 | 見る場所 | 原文の根拠 |
| --- | --- | --- |
| `idle` | 入力欄と送信ボタンがあり、エラー文はない | 初期状態の `idle*` |
| `empty-contact` | 入力欄に「連絡先を入力してください。」が出る | `Preview Scenarios` で P1 の `invalid` を選び、`E-Contact.error` に検査の文言を表示 |
| `submitting` | 入力欄とボタンの両方が無効 | 親の `L-Form` にある `disabled when: submitting` |

図を見ただけでは、空欄で送信を止めるかどうかは分かりません。P1 の `invalid` には `stop` があり、P2 に進みません。`valid` では `continue` で P2 へ進み、送信できた場合の `sent` で初めて `submitting` に移ります。

空欄の案内だけを「連絡先が必要です。」に変更してみましょう。最後の `message` を変更し、もう一度図を作ります。`empty-contact` だけで文言が変わり、`submitting` でボタンは無効なままなら成功です。ファイルを手元で直した場合は、変更後の原文を貼り直してください。

実際の入力や通信で分岐を実行する機能はありません。エラーの条件を増やすには[入力検証](checks.md)、応答の種類を増やすには[送信と受信](response.md)、別の結果の図を作るには[状態とシナリオ](views.md)へ進みます。

<div id="原文を確認する"></div>

## 自分の原文を貼り付けてこのページで図を見る

手元の仕様を入力する前に、[原文の取り扱い](adoption.md)と所属先のルールを確認してください。単独の画面の状態とシナリオをブラウザー内で図にします。原文をサーバーに送信したり、外部の画像や別ファイルを読み込んだりしません。入力欄の内容は保存されません。ページを閉じる前に手元のファイルにコピーしてください。
