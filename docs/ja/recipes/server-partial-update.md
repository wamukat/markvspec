# サーバー部分更新

## いつ使うか

Thymeleaf やサーバー生成 HTML partial を使い、画面全体ではなく一部の領域だけを更新したいときに使います。MarkVSpec には htmx の生の属性を書くのではなく、どのユーザー操作でリクエストが発生し、どの領域にどんな意味の内容が表示されるかを書きます。

React、Vue、Svelte、SSR + fetch では、同じ `display` 構造を targeted display update の契約として読めます。state、store、view model、または取得した content が変わり、target 領域の表示が変わる、という意味です。サーバー生成 partial は実装例の一つであり、DSL の制限ではありません。

## 完成イメージ

「Refresh profile」を押すと、成功時は `L-ProfileSummaryHost` に最新の概要が表示され、失敗時は `E-RefreshErrorBanner` が表示されます。

## Profile Home のアクション

[部分更新ガイド](../guide/partial-updates.md) の状態対応と組み合わせて読みます。送信時と応答時の失敗はどちらも `fetch-error` に遷移します。

```markdown markvspec-skip reason=requires-partial-context
## Actions

### A1:A-RefreshProfile Refresh profile partial

#### From
- idle
- fetch-error
#### P1: Process Refresh partial content
- request:
  - method: GET
  - path: /members/:memberId/profile-summary
  - params:
    - memberId: ${route.memberId}
- case: sent
  - description: request accepted
  - state: fetching
  - stop
- case: send-failed
  - description: network error
  - state: fetch-error
  - stop

### A2:A-HandleProfileSummaryResponse Handle profile summary response

#### From
- fetching
#### P1: Process PartialResponse
- receive:
  - response: A-RefreshProfile.P1.response
- case: success
  - response: 200 partial HTML
  - state: idle
  - display:
    - target: L-ProfileSummaryHost
    - partial: PRT-PROFILE-SUMMARY
  - stop
- case: failure
  - response: 5xx or timeout
  - state: fetch-error
  - stop
```

## 書き方の要点

- リクエストは `#### Pn: Process ...` の `request:` に書く。
- 差し替え先は `target` にレイアウト ID で書く。
- 参照する partial 文書に対応する場合は `partial: PRT-*` を足す。
- 既存要素を表示する場合だけ `element: E-*` を使う。
- `message:` は `V-*.messages` または `R-*.messages` を参照します。固定文言は要素に定義します。
- エラーケースも書き、失敗時に既存 partial がどう扱われるかを読めるようにする。

## よくある落とし穴

- `hx-get`, `hx-target`, `hx-swap` のような生の属性を書かない。MarkVSpec は実装属性ではなく、画面の振る舞いの仕様です。
- `target: #summary` のような CSS selector ではなく、`L-ProfileSummaryHost` のような MarkVSpec ID を使います。
- success だけを書くと、partial 更新に失敗したときのユーザーフィードバックが未定義になります。
- 生の HTML だけでは意味が読めません。partial 文書、要素、メッセージの意味を参照します。
- 1つの `case:` で表す表示差し替え先は1つにします。独立した複数領域を差し替える場合は、別の process case または別 action に分け、target と表示内容の対応を明確にします。

## 関連サンプル

- [Profile Home](../../../examples/showcase/profile-page-with-template.html): ホスト画面と partial 更新の例。
- [Profile Summary Partial](../../../examples/showcase/profile-summary.partial.html): partial 文書の構造を確認する例。

## 関連リファレンス

- [部分更新ガイド](../guide/partial-updates.md)
- [アクションガイド](../guide/actions.md)
- [レイアウトガイド](../guide/layout.md)
- [アクションリファレンス](../reference/actions.md)
- [セクションリファレンス](../reference/sections.md)

## 確認方法

- リクエストメソッド、パス、必要なパラメータが分かる。
- 更新対象が MarkVSpec のレイアウト ID で追える。
- 差し替えられる内容が `partial`、`element`、`message` として読める。
- success と failure のユーザーに見える結果が分かれている。
- htmx などの実装属性ではなく、意味を持つアクション / 表示変更として読める。
- レビュー担当者が、実装属性ではなく「意味を持つアクション / 表示変更」として動きを確認できる。
