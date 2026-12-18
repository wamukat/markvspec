# 読み込みとエラー

<div id="いつ使うか"></div>

<div id="完成イメージ"></div>

## 0件と取得失敗を見分ける

一覧の取得先を `GET /items` から `GET /tasks` に変更します。まずボタンで取得する作例を使います。[自動で取得する場合](#最小の書き方)は別のファイルで試します。プレビューでは通信しないので、取得先は処理の記述で、表示は状態を切り替えて確認します。

### Refresh から取得する場合

[Async Fetching](../../../examples/showcase/async-loading.html) の **Markdown source** をコピーし、VS Code で `async.vspec.md` として保存します。

1. `E-RefreshButton` の `action` から `A-RefreshItems` に進みます。`From` には初回の `idle` と失敗後の `fetch-error` があるため、どちらも **Refresh** で取得できます。`loaded` と `empty` からも更新できます。
2. `P1` の `request` で `path: /items` を `path: /tasks` に変更して保存します。画面の URL は `route: /async-loading` のままです。
3. `MarkVSpec: Open Preview` を実行し、**Action Details** の `A-RefreshItems` でメソッドが `GET`、パスが `/tasks` か確認します。`/items` が残っていても状態別の図は変わりません。`sent` なら `fetching` で応答を待ち、`send-failed` なら直接 `fetch-error` に進みます。

`A-HandleItemsResponse` が `A-RefreshItems.P1.response` を受けた後の分岐と、**State Views** の **mobile** を照合します。

| 応答と分岐 | 移る状態 | 画面に出るもの |
| --- | --- | --- |
| 200、1件以上（`success`） | `loaded` | 一覧表。2行は `sample rows` の見本 |
| 200、0件（`empty`） | `empty` | ステータス欄の下に「No items are available.」 |
| HTTP エラーやタイムアウト（`failure`） | `fetch-error` | ステータス欄の中に「Items could not be loaded.」 |

`empty` の図が正しくても、0件の分岐に `state: fetch-error` と書くと失敗の表示に進みます。分岐の `state` と要素の `visible when` を照合してください。再試行で `fetch-error` から `fetching` に戻ると、エラーが消え、Refresh が無効になり、スピナーが出ます。

![ステータス欄の下に No items are available. と表示される](../../assets/walkthrough/async-empty.png) ![取得に失敗すると Items could not be loaded. と表示される](../../assets/walkthrough/async-error.png)

<div id="最小の書き方"></div>

## 初回読み込みと再試行の処理を書く

画面を開いたときに取得する場合は、次の抜粋を使います。初回は `## Events` の `page.load`、再試行は Retry ボタンの `action` から、同じ `A-LoadItems` を呼びます。先ほどの作例の `fetching` と `fetch-error` に当たる状態は、ここでは `loading` と `error` です。

[表示前と初期表示の状態](../reference/sections.md#states)を分けます。`before-load+` の `+` は画面が出る前に `page.load` が動き始める位置、`loading*` の `*` は取得を待つ間に最初に表示する状態です。

新しい `items.vspec.md` に次の先頭部分を貼り付け、その下に `## States` から始まる本文を続けます。

```markdown markvspec-skip reason=requires-elements-context
---
id: SCR-ITEMS
type: screen
title: 一覧
locale: ja
---

# SCR-ITEMS 一覧
```

```markdown markvspec-fragment section=screen
## States

- before-load+
- loading*
- loaded
- empty
- error

## Layout: mobile

### L-Content Content area

- stack
- gap: md

#### Items

- E-LoadingMessage
- E-EmptyMessage
- E-ErrorMessage
- E-RetryButton

## Elements

### E-LoadingMessage Text

- visible when: loading
- text: Loading items

### E-EmptyMessage Text

- visible when: empty
- text: No items yet

### E-ErrorMessage Text

- visible when: error
- text: Could not load items
- tone: danger

### E-RetryButton Button

- label: Retry
- visible when: error
- action: A-LoadItems

## Events

- page.load: A-LoadItems

## Actions

### A-LoadItems Load items

#### From

- before-load
- loaded
- empty
- error

#### P1: Process Request items

- request:
  - method: GET
  - path: /items
- case: sent
  - state: loading
- case: send-failed
  - state: error

### A-HandleItemsResponse Handle items response

#### From

- loading

#### P1: Process Apply items response

- receive:
  - response: A-LoadItems.P1.response
- case: success
  - response: 200 item list
  - state: loaded
- case: empty
  - response: 200 empty list
  - state: empty
- case: failure
  - response: network error or 5xx
  - state: error
```

## 書き方の要点

- `loading` はリクエスト前後の一時状態として明示する。
- 取得に成功してもデータが0件なら、取得失敗とは別の `case:` にします。
- エラーメッセージ、空表示メッセージ、再試行ボタンは要素として置き場所を分かるようにします。
- 再試行がある場合は、再試行ボタンの `action: A-*` で同じ読み込みアクションに接続します。
- 初期表示で読み込む場合は `## Events` に `page.load` を書きます。

## 確認方法

`items.vspec.md` の `A-LoadItems` で `path: /items` を `path: /tasks` に変えて保存し、`MarkVSpec: Open Preview` を実行します。

1. アクション詳細で `A-LoadItems` の `From` に `before-load` と `error` があり、`P1` の取得先が `GET /tasks` か確認します。`/items` なら初回も再試行も変更前のままです。
2. `A-HandleItemsResponse` の `empty` で `empty` に移ることを確認します。状態ビューの `empty` では「No items yet」が出て、Retry は出ません。
3. 送信失敗の `send-failed` と応答の `failure` では `error` に移ります。「Could not load items」と Retry を確認します。再送後の `sent` をたどり、`loading` で「Loading items」に戻って Retry が消えることを確かめます。

抜粋では `loaded` の一覧を省いています。表も表示するには [Async Fetching](../../../examples/showcase/async-loading.html) の `E-ItemsTable` を `## Elements` にコピーし、`L-Content` の `Items` に `- E-ItemsTable` を追加します。自分の画面では0件と失敗の文言を変え、検索条件を変えたときなど、必要な操作からも取得できるか確認してください。

## よくある落とし穴

- 読み込み中の状態を省くと、リクエスト中の画面が未定義になります。
- 0件と取得失敗を同じ状態にすると、ユーザーに出すメッセージと実装時の応答処理が曖昧になります。
- `success` だけを書いて失敗時を文章に逃がすと、レビューで失敗経路が抜けます。
- 読み込み中のアイコンの大きさやアニメーション時間は MarkVSpec の主目的ではありません。ユーザーに見える意味を `E-LoadingMessage` や `state: loading` で表します。
- 応答の詳細を API 仕様のように書き込みすぎず、画面の分岐に必要な条件へ絞ります。

## 関連サンプル

- [Async Fetching](../../../examples/showcase/async-loading.html): リクエスト、読み込み中、取得済み、空、エラーの状態を一通り確認する例。
- [Display Updates](../../../examples/showcase/display-effects.html): メッセージ、トースト、ダイアログなどのユーザーに見えるフィードバックを確認する例。

## 関連リファレンス

- [状態ガイド](../guide/states.md)
- [アクションガイド](../guide/actions.md)
- [要素リファレンス](../reference/elements.md)
- [アクションリファレンス](../reference/actions.md)
- [制限事項リファレンス](../reference/limitations.md)
