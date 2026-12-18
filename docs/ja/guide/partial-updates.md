# 部分更新

同じ画面の一部だけを変えるときは、操作結果の `display` に更新先の `target` と、そこに出す内容を一つ書きます。

<div id="書くもの"></div>

## 部分画面・要素・メッセージを使い分ける

| 更新する内容 | 書くもの | 作例の表示先 |
| --- | --- | --- |
| 入力検証や業務ルールの文言 | `message: V-SubmitRequest.messages` または `message: R-EmailMustBeUnique.messages` | [登録フォーム](./actions.md#遷移とエラーをどこに書くか)の `E-EmailInput.error` |
| 画面に定義済みのバナー | `element: E-AuthErrorBanner` | [ログイン画面](./actions.md#送信と応答をたどる)の `L-MessageArea` |
| 名前や役職をまとめた概要欄 | `partial: PRT-PROFILE-SUMMARY` | 下の例の `L-ProfileSummaryHost` |

メッセージやバナーだけなら、子のファイルは不要です。`message` に文言を直接書くと警告が出るので、[検証や業務ルール](./validation.md)の `V-*.messages` または `R-*.messages` を参照します。

## プロフィールの概要欄を更新する

プロフィールを再取得すると、同じ画面のまま概要欄が更新されます。[Profile Home](../../../examples/showcase/profile-page-with-template.html) の **State comparison** で、概要欄を配置する `L-ProfileSummaryHost`（**L2**）を探します。親画面の状態から矢印をたどると、概要欄に使う部分画面の状態が分かります。画面幅が狭いときは列が縦に並びます。

**State Views** で各状態の名前とメッセージを確認します。

- `idle` では部分画面の `loaded` が選ばれ、「Jane Doe」と表示されます。
- `fetching` では部分画面も `fetching` です。名前は表示されたままです。
- `fetch-error` では「Profile summary could not be loaded.」が加わります。

![親の idle、fetching、fetch-error が子の loaded、fetching、fetch-error に対応する](../../assets/walkthrough/profile-comparison.png)

![取得済みの概要に Jane Doe と役職、メールアドレスが並ぶ](../../assets/walkthrough/profile-loaded.png) ![同じ概要の下に Profile summary could not be loaded. が加わる](../../assets/walkthrough/profile-failure.png)

手元で試すには、リポジトリの [`examples/05-reuse`](https://github.com/wamukat/markvspec/tree/main/examples/05-reuse) を参照先ごと用意します。VS Code の MarkVSpec 拡張で `profile-page-with-template.vspec.md` を開き、`MarkVSpec: Open Preview` を実行します。単一画面用のブラウザエディターでは、この親子の組み合わせを確認できません。

今の画面で概要だけを差し替えるなら [`display`](../reference/actions.md#partial-update) に表示先と内容を書き、[親子の状態](../reference/layout.md#partial-host)を確認します。別の画面を開くなら [`navigate`](../reference/actions.md#navigation) を使います。断片名や値への代入も仕様に残す場合は [`update`、`model`、`view`](../reference/actions.md#update-model-and-view) を参照してください。

<div id="まずこれだけ"></div>

## 応答に応じて更新先と内容を指定する

応答が成功したときと失敗したときで、表示したい内容は変わります。[アクション](./actions.md)の処理結果を `case` で分け、該当する結果の `display` に更新先（`target`）と表示する内容を書きます。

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

まず子の [Profile Summary](../../../examples/showcase/profile-summary.partial.html) を開きます。新しい部分画面を作るときも、子のファイルだけで次の3点を決めます。

1. 冒頭の YAML で `type: partial` と `id: PRT-PROFILE-SUMMARY` を指定します。
2. `## States` に取得済みの `loaded*`、取得中の `fetching`、失敗時の `fetch-error` を定義します。
3. `## Layout: desktop` の `L-ProfileSummary` に、名前、役職、メールアドレス、エラーの順に要素を並べます。`## Elements` でエラーの `E-ProfileError` にだけ `visible when: fetch-error` を付けます。取得中に名前を隠すなら、子の `E-ProfileName` に `hidden when: fetching` を加えます。

次に親のファイルで、どの位置にどの状態の子を表示するか決めます。

[Profile Home](../../../examples/showcase/profile-page-with-template.html) の
Front Matter では、`references.partials` で `PRT-PROFILE-SUMMARY` に
`./profile-summary.partial.vspec.md` を割り当てています。
`## Slot: content` の `L-ProfileContent` で、`#### Items` に `- L-ProfileSummaryHost` を置きます。次のレイアウトで、親の状態ごとに表示する子の状態を指定します。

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

失敗時に別の状態が選ばれるなら親の `states` の `fetch-error` 行、正しい状態でもエラーが見えないなら子の `E-ProfileError` の条件を見直します。

有効な対応がない場合、子の `default-state`、初期状態（`*`）、先頭の状態の順で
表示する状態を探します。
子に選ばれた状態と同名の[基準シナリオ](./scenarios.md)があれば、そのサンプル値も使われます。

### VS Code で親と部分画面の状態名を照合する

右辺の `loaded` を `loadded` と書き間違えても、プレビューには「Jane Doe」が表示されます。名前が見えるだけでは、正しい状態が選ばれたかは分かりません。

1. 親の `profile-page-with-template.vspec.md` を保存し、**表示 → 問題** を開きます。`missing partial state` の警告を選ぶと、親の対応行に移動できます。
2. `profile-summary.partial.vspec.md` の `## States` で `loaded*` を確認します。`*` は初期状態の印です。
3. 親を `idle: loaded` に直して保存します。警告が消え、**State comparison** で `idle` の対応先が `loaded` になったことを確認します。

[CLI](../reference/cli.md) を使う場合は、`validate` でも警告を確認できます。

<div id="書かないもの"></div>

<div id="表示の指定から実装の詳細を外す"></div>
<div id="考え方"></div>
<div id="実装方式ごとの読み方"></div>
<div id="html-とデータのどちらを受け取るか"></div>

## 応答形式が変わったら更新先を確かめる

概要欄に表示する内容が同じなら、応答が HTML からデータに変わっても、`target` は `L-ProfileSummaryHost`、`partial` は `PRT-PROFILE-SUMMARY` のままです。上の例の `response: 200 partial HTML` は実際の応答に合わせて書き換えます。

`display` に `mode` や `content` は指定しません。HTML の組み立て方や、更新先を探す CSS セレクターは実装側で決めます。

<div id="見る例"></div>

## 部分更新の作例を開く

- [サーバー部分更新](../recipes/server-partial-update.md)
- [アクション](./actions.md)
- [レイアウト](./layout.md)
- [表示先と診断](../reference/actions.md#partial-update)
- [リファレンス](../reference/index.md)
