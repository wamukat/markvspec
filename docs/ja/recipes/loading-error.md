# 読み込みとエラー

<div id="いつ使うか"></div>

<div id="完成イメージ"></div>

## 0件と取得失敗を見分ける

[Async Fetching](../../../examples/showcase/async-loading.html) の **State Views** で `fetching`、`loaded`、`empty`、`fetch-error` を順に確認します。0件なら「No items are available.」、失敗なら「Items could not be loaded.」が表示されます。

英語の作例の **mobile** で、0件と取得失敗を順に比べます。0件の案内はステータス欄の下、エラーは欄の中に出ます。

![ステータス欄の下に No items are available. と表示される](../../assets/walkthrough/async-empty.png) ![取得に失敗すると Items could not be loaded. と表示される](../../assets/walkthrough/async-error.png)

この作例は **Refresh** から取得します。画面を開いたときに読み込む場合は、次の例を使います。

自動取得では[表示前と初期表示の状態](../reference/sections.md#states)を分けます。`before-load+` の `+` は画面が出る前に `page.load` が動き始める位置、`loading*` の `*` は取得を待つ間に最初に表示する状態です。

次の抜粋で試せるのは待機・0件・失敗と再試行です。一覧も表示する場合は、先に [Async Fetching の仕様書](../../../examples/showcase/async-loading.html)で `Elements` の `E-ItemsTable` と `Layout` の `Items` を見比べてください。前者で表を定義し、後者で配置します。

1. 新しい画面の本文に抜粋を入れ、`page.load` と再試行ボタンから `A-LoadItems` を呼びます。待機中は `loading`、失敗時は `error` です。
2. `/items` と空・失敗時の文言を変更します。`loaded` の一覧は省略しているので、作例の `E-ItemsTable` などを定義し `Items` に加えてください。
3. 抜粋の文言を使う場合、`empty` では「No items yet」が表示されます。`error` に切り替えると、案内が「Could not load items」に変わり、Retry ボタンが表示されます。

<div id="最小の書き方"></div>

## 初回読み込みと再試行の処理を書く

以下は画面本文の例です。新規 `.vspec.md` では、先頭メタデータと `# SCR-* ...` の下に置きます。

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

- リクエスト前後の状態が読める。
- 読み込み中、取得成功、0件、取得失敗が別々に追える。
- 0件と取得失敗が別の処理結果になっている。
- ユーザーに表示されるメッセージと再試行の置き場所が分かる。
- 初期表示、再試行、検索条件変更などのトリガーが必要な分だけ書かれている。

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
