# 部分更新

部分更新は、画面全体の遷移ではなく、一部の表示内容が変わる動きです。

MarkVSpec では `hx-*` や CSS selector は書きません。どのリクエストやイベントで、どの領域が、どんな意味の内容に変わるかを書きます。

## 考え方

部分更新は HTMX/Thymeleaf だけの記法ではありません。MarkVSpec の `display` は
framework-neutral な表示変化の契約です。実装方式が違っても、同じ DSL を次のように
読み替えられます。

| 実装方式 | MarkVSpec の読み方 |
| --- | --- |
| Thymeleaf / htmx | request の結果として server-rendered content が返り、target 領域に表示される。 |
| React / Vue / Svelte | state、store、component data が変わり、target の component subtree が再描画される。 |
| SSR + fetch | fetch の結果で view model または HTML が更新され、target 領域の表示が変わる。 |

`display` には更新先の `target` と、表示する内容を示す `partial`、`element`、
`message` のいずれか1つを書きます。`mode` は `display` の子には指定できません。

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

![Profile Home の部分更新プレビュー](../../assets/vscode-previews/profile-page-with-template-vscode-preview.png)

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

- `request:`: 取得するリクエスト。
- `target`: 差し替えるレイアウト / 要素。
- `partial`: 参照する partial 文書で差し替える場合の `PRT-*` ID。
- `element`: 既存要素を表示する場合の `E-*` ID。
- `message`: [検証や業務ルール](./validation.md)で定義した `V-*.messages` または `R-*.messages` を参照する。本文を直接書くと警告が出る。
- `content:` は canonical な display payload としては使わない。`message:`、
  `element:`、`partial:` のいずれかで書き、content を framework-neutral な意味として
  保ちます。

## 書かないもの

- raw framework attributes
- `hx-get`
- `hx-target`
- `hx-swap`
- CSS selector
- React / Vue / Svelte の component API や store API
- HTML 断片の中身そのもの

MarkVSpec は実装属性ではなく、画面仕様を書くためのものです。

## 見る例

- [Profile Home](../../../examples/showcase/profile-page-with-template.html)
- [Profile Summary Partial](../../../examples/showcase/profile-summary.partial.html)
- [サーバー部分更新](../recipes/server-partial-update.md)
