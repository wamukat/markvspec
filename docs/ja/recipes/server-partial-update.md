# サーバー部分更新

<div id="いつ使うか"></div>

<div id="完成イメージ"></div>

## プロフィールの概要を更新する

[Profile Home](../../../examples/showcase/profile-page-with-template.html) の **Refresh profile** を例にします。成功時は概要欄が更新され、失敗時は元の名前に加えてエラーが表示されます。

概要欄は親画面に埋め込んだ部分画面です。親の `references.partials` が読み込むファイルを指定し、レイアウトがその ID を使って概要欄に配置します。親が待機中でも概要欄は取得済みの内容を示せるように、[親と部分画面の状態を対応付けます](../guide/partial-updates.md)。取得先だけを変える場合、ID はそのままで構いません。

1. [`examples/05-reuse`](https://github.com/wamukat/markvspec/tree/main/examples/05-reuse) の `profile-page-with-template.vspec.md` を、`template-shell.vspec.md` と `profile-summary.partial.vspec.md` と同じフォルダーに置き、親画面を VS Code で開きます。
2. 親の `## Actions` で `A-RefreshProfile` の `P1` を探し、`request` の `path` を `/members/:memberId/profile-summary` から `/members/:memberId/summary` に変えて保存します。冒頭の `route: /members/:memberId` と `params` の `memberId: ${route.memberId}` は残します。
3. 変更前の抜粋と見比べ、成功時の更新先が `target: L-ProfileSummaryHost`、そこに表示する部分画面が `partial: PRT-PROFILE-SUMMARY` のままであることを確認します。
4. 親で `MarkVSpec: Open Preview` を実行し、[アクション詳細で取得先と更新先を照合](#確認方法)します。状態ビューで親の `idle` が子の `loaded` に対応することを確認します。`fetch-error` では、子に「Profile summary could not be loaded.」、親に「Profile summary could not be refreshed.」が表示されます。

英語の作例から、更新先の概要欄だけを抜き出しました。通常時と取得失敗時で、名前が残ったまま下にエラーが加わることを見比べます。プレビューは実際の取得要求を送りません。

![取得済みの概要に Jane Doe と役職、メールアドレスが並ぶ](../../assets/walkthrough/profile-loaded.png) ![同じ概要の下に Profile summary could not be loaded. が加わる](../../assets/walkthrough/profile-failure.png)

同じ指定はサーバーから HTML を返す方式でも、取得したデータで画面を描き直す方式でも使えます。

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
- 参照先の部分画面を表示する場合は `partial: PRT-*` を足す。
- 既存要素を表示する場合だけ `element: E-*` を使う。
- `message:` は `V-*.messages` または `R-*.messages` を参照します。固定文言は要素に定義します。
- エラーケースも書き、失敗時に表示中の部分画面がどう扱われるかを読めるようにする。

## 確認方法

親画面の **Action Details** を開きます。概要欄の見た目からは、どの URL に要求を送る仕様かは分かりません。

1. `A-RefreshProfile` の `P1` が `GET /members/:memberId/summary` で、`memberId` の値が `${route.memberId}` か確認します。末尾が `profile-summary` なら、変更前の取得先が残っています。
2. `A-HandleProfileSummaryResponse` で `A-RefreshProfile.P1.response` を受け、`success` のときだけ `L-ProfileSummaryHost` に `PRT-PROFILE-SUMMARY` を表示することを確認します。親のレイアウトでもこの組み合わせを探します。
3. `send-failed` と応答の `failure` がどちらも `fetch-error` に進むことを確認します。親のレイアウトの `states` と **State Views** を照合します。親が `idle` なら子は `loaded`、待機中は両方が `fetching`、失敗時は両方が `fetch-error` です。失敗しても概要から名前が消えていないか確認します。

## よくある落とし穴

- `hx-get`, `hx-target`, `hx-swap` のような生の属性を書かない。MarkVSpec は実装属性ではなく、画面の振る舞いの仕様です。
- `target: #summary` のような CSS セレクターではなく、`L-ProfileSummaryHost` のような MarkVSpec ID を使います。
- 部分画面の ID 自体を変更する場合は、子ファイルの冒頭の `id` と最初の見出し、親の `references.partials`、レイアウトの `partial` 内の `id`、応答時の `display` 内の `partial` をそろえます。更新先の `L-ProfileSummaryHost` は別の ID です。
- 成功時の処理だけを書くと、部分更新に失敗したときに何を表示するかが分かりません。
- 生の HTML だけでは意味が読めません。部分画面の仕様書、要素、メッセージの意味を参照します。
- 1つの `case:` で表す表示差し替え先は1つにします。独立した複数領域を差し替える場合は、処理の分岐やアクションを分け、表示先と表示内容の対応を明確にします。

## 関連サンプル

- [Profile Home](../../../examples/showcase/profile-page-with-template.html): 親画面と部分更新の例。
- [Profile Summary Partial](../../../examples/showcase/profile-summary.partial.html): 部分画面の仕様書の構造を確認する例。

## 関連リファレンス

- [部分更新ガイド](../guide/partial-updates.md)
- [アクションガイド](../guide/actions.md)
- [レイアウトガイド](../guide/layout.md)
- [アクションリファレンス](../reference/actions.md)
- [セクションリファレンス](../reference/sections.md)
