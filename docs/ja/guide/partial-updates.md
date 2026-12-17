# 部分更新

プロフィールを再取得すると、同じ画面のまま概要欄が更新されます。[Profile Home](../../../examples/showcase/profile-page-with-template.html) の **State comparison** で `L-ProfileSummaryHost` の項目を探し、**State Views** と見比べてください。

- `idle` では部分画面の `loaded` が選ばれ、「Jane Doe」と表示されます。
- `fetching` では部分画面も `fetching` です。名前は表示されたままです。
- `fetch-error` では「Profile summary could not be loaded.」が加わります。

英語の作例で表示幅が狭いときは、表の各列が縦に並びます。親の状態ごとに **L2** の矢印の先が部分画面の状態です。**State Views** では、概要欄に名前が残っているかを確認します。

![親の idle、fetching、fetch-error が子の loaded、fetching、fetch-error に対応する](../../assets/walkthrough/profile-comparison.png)

![取得済みの概要に Jane Doe と役職、メールアドレスが並ぶ](../../assets/walkthrough/profile-loaded.png) ![同じ概要の下に Profile summary could not be loaded. が加わる](../../assets/walkthrough/profile-failure.png)

手元で試すには、リポジトリの [`examples/05-reuse`](https://github.com/wamukat/markvspec/tree/main/examples/05-reuse) を参照先ごと用意します。VS Code の MarkVSpec 拡張で `profile-page-with-template.vspec.md` を開き、`MarkVSpec: Open Preview` を実行します。単一画面用のブラウザエディターでは、この親子の組み合わせを確認できません。

今の画面で概要だけを差し替えるなら [`display`](../reference/actions.md#partial-update) に表示先と内容を書き、[親子の状態](../reference/layout.md#partial-host)を確認します。別の画面を開くなら [`navigate`](../reference/actions.md#navigation) を使います。断片名や値への代入も仕様に残す場合は [`update`、`model`、`view`](../reference/actions.md#update-model-and-view) を参照してください。

## まずこれだけ

Profile Home の `## Actions` から、`A-RefreshProfile` の応答を受け取る箇所を抜粋します。
成功すると親画面が `idle` に戻り、`L-ProfileSummaryHost` の内容が更新されます。

```markdown markvspec-skip reason=requires-actions-context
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
```

## 親画面と部分画面の状態を対応付ける

[Profile Home](../../../examples/showcase/profile-page-with-template.html) の
Front Matter では、`references.partials` で `PRT-PROFILE-SUMMARY` に
`./profile-summary.partial.vspec.md` を割り当てています。
`## Slot: content` 内の次のレイアウトで、親の状態ごとに表示する子の状態を指定します。

```markdown markvspec-skip reason=requires-partial-context
### L2:L-ProfileSummaryHost Profile summary host

- stack
- partial:
  - id: PRT-PROFILE-SUMMARY
  - states:
    - idle: loaded
    - fetching: fetching
    - fetch-error: fetch-error
```

`states` の左辺は親の `## States`、右辺は[部分画面](../../../examples/showcase/profile-summary.partial.html)の
`## States` にある名前です。親が `idle` なら子は `loaded` で、名前が同じ場合も
`fetching: fetching` と指定します。成功時の `display` は更新先を指定し、
この対応表は更新後の状態で何を見せるかを決めます。

有効な対応がない場合、子の `default-state`、初期状態（`*`）、先頭の状態の順で
表示する状態を探します。右辺を誤記しても画面が表示されることがあるので、
[CLI](../reference/cli.md) の `validate` で対応行の警告も確認してください。
子に選ばれた状態と同名の[基準シナリオ](./scenarios.md)があれば、そのサンプル値も使われます。

## 書くもの

`request` で取得する内容を指定し、結果ごとの `case` に `display` を書きます。更新先の `target` に加えて、次のうち一つを指定します。

- `partial` は別のファイルで定義した部分画面の ID です。
- `element` は画面内で定義した要素の ID です。
- `message` は[検証や業務ルール](./validation.md)の `V-*.messages` または `R-*.messages` を参照します。文言を直接書くと警告が出ます。

## 書かないもの

`display` に `mode` や `content` は指定しません。HTML、CSS セレクター、`hx-target` などの属性やフレームワークの API は実装側で決めます。

<div id="考え方"></div>

## 実装方式ごとの読み方

- Thymeleaf と htmx では、サーバーから届いた HTML を対象領域に表示します。
- React、Vue、Svelte ではデータの変更に応じて対象部分を描き直します。
- サーバー描画と fetch を組み合わせる場合は、取得したデータや HTML で対象領域を更新します。

## 見る例

- [サーバー部分更新](../recipes/server-partial-update.md)
- [アクション](./actions.md)
- [レイアウト](./layout.md)
- [表示先と診断](../reference/actions.md#partial-update)
- [リファレンス](../reference/index.md)
