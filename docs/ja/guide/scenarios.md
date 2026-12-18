# シナリオ

認証中のように操作できる範囲が変わる場合は[状態](./states.md)を分けます。同じ状態でエラーの比較をしたり、表示するデータを変えたりするには、`## Preview Scenarios` に表示例を用意します。

<div id="使う場面"></div>

## ログイン画面のエラーを比べる

[Login](../../../examples/showcase/login-basic.html) の **State Views** で、次の2つを見比べます。どちらも `idle` です。ワイヤーフレームの下にある **Display Content Spec** で文言を確認します。

- `idle-validation-error` では `E-ValidationMessage` に「Enter both email and password.」を指定しています。
- `idle-auth-error` では `E-AuthErrorBanner` に「The email address or password is incorrect.」を指定しています。

「Message area」の枠だけが図に残る場合も、**Action Details** の `display` で、どちらの要素をその場所に出すか確認できます。

英語の作例の **mobile** で、入力漏れの行と認証失敗の行を順に抜き出しました。状態名が同じでも、表示する要素の ID と文言が違います。

![E-ValidationMessage の表示内容は Enter both email and password.](../../assets/walkthrough/login-missing.png)

![E-AuthErrorBanner の表示内容は The email address or password is incorrect.](../../assets/walkthrough/login-denied.png)

次は入力漏れの表示に使う Markdown の抜粋です。

## 最小例

```markdown markvspec-skip reason=requires-preview-context
## Preview Scenarios

### idle-validation-error

- state: idle
- cases:
  - A-SubmitLogin.P1.invalid
```

`cases` で[送信操作](./actions.md)の分岐を選びます。通信は発生しません。

エラー文が正しくても、どの応答で表示されるかは画面だけでは分かりません。`idle-auth-error` が選ぶ `A-HandleLoginResponse.P1.failure` をたどり、`response: 401` と表示する要素 `E-AuthErrorBanner` が同じ分岐にあることを確認します。

## 同じ状態でデータを変える

別の作例 [Scenario Preview Data](../../../examples/showcase/scenario-samples.html) に移ります。`loaded-empty-account` は Sam Carter で表は0行、`loaded-renewal-risk` は Alex Rivera で表は2行です。どちらも `loaded` のまま、`samples` で名前や行を差し替えています。

## どこに何を書くか

| 目的 | 書くもの |
| --- | --- |
| 通常の表示に使う基準データ | 状態と同じ名前で `state:` を省略。`samples:` と `route:` のみ使える |
| 同じ状態で別の表示を追加 | 別名を付け、`state:` に既存の状態名を書く |
| 再現したいアクションの処理結果。入力検証の結果を表示する場合も、対応する分岐（`case`）を参照する | `cases:` |
| 要素ごとのプレビュー値 | `samples:` |
| ルートパラメータやハッシュ | `route:` |
| [表示文脈のサンプル](../reference/sections.md#view-context-samples) | `view:` |
| 追加例を指定した状態やシナリオの直前に置く | 追加例の `before:` に後ろに来る名前を書く |

Preview Scenarios はプレビューデータです。新しい画面、状態、アクションを作るものではありません。
実際の画面挙動は `## States`、`## Elements`、`## Actions` に書き、シナリオはレビューしたい見え方に名前を付けるために使います。

## 状態そのもののサンプル

Scenario Preview Data のコピーで、`## Preview Scenarios` からファイル末尾までを次の内容に置き換えます。`## States` と表の定義はそのまま使います。商品の列 `product` に、見分けやすい値として Alice を入れます。

```markdown markvspec-skip reason=requires-preview-context
## Preview Scenarios

### loaded

- samples:
  - E-SubscriptionTable:
    - rows:
      - row:
        - product: Alice

### loaded-empty

- state: loaded
- before: loaded
- samples:
  - E-SubscriptionTable:
    - rows: []
```

`loaded` は `state:` を省いた基準データです。別名の `loaded-empty` は `state: loaded` で既存の状態を使い、`before: loaded` で通常の表示より前に置きます。**State Views** で、先に空の表、次に1行の表が並びます。通常の `loaded` に Alice が残り、`loaded-empty` だけが空になることを確認します。表示が増えないときは、[基準データと追加シナリオの規則](../reference/sections.md#preview-scenarios)で名前と `state:` を確認してください。

## サンプル値

同じ作例で会員名も変えるには、`loaded` の `samples:` の下に `E-SubscriptionTable` と同じ深さで次のように会員名の行を加えます。`samples:` は既存の行を使います。

```markdown markvspec-skip reason=requires-preview-scenario-heading
- samples:
  - E-MemberName: Sam Carter
```

`Table` や `List` のような繰り返し表示には `rows:` を使います。空表示を見せる場合は
`rows: []` と書きます。

```markdown markvspec-skip reason=requires-preview-scenario-heading
- samples:
  - E-SubscriptionTable:
    - rows:
      - row:
        - product: Workspace
        - seats: 2
```

## ケースとルート

冒頭の Login に戻ります。`cases:` はアクションの処理結果を参照します。形式は `A-ActionId.P-marker.case-name` です。

```markdown markvspec-skip reason=requires-preview-scenario-heading
- cases:
  - A-SubmitLogin.P1.invalid
```

URL ごとに表示を変えるには、画面の Front Matter でパスを宣言し、シナリオの `route:` に値を指定します。

[タブの作例](../../../examples/showcase/tabs-settings.html)は画面に `route: /settings/tabs` を宣言しています。`billing-direct-link` では次の値を指定します。`E-SettingsTabs` の `active when` が `${route.hash}` を参照します。**State Views** で Billing タブの選択を確認します。

```markdown markvspec-skip reason=requires-preview-scenario-heading
- route:
  - hash: billing
```

会員画面 [Profile Home](../../../examples/showcase/profile-page-with-template.html) では、画面の `route: /members/:memberId` に対応する `${route.memberId}` を `E-MemberIdText` の `value` と `A-RefreshProfile` の送信パラメーターで参照します。[親子のファイル一式](./partial-updates.md#プロフィールの概要欄を更新する)を用意し、親の末尾に次の節を追加します。

```markdown markvspec-skip reason=requires-preview-context
## Preview Scenarios

### member-details

- state: idle
- route:
  - memberId: M-100
  - hash: details
```

**State Views** の `member-details` で、ルートの値を示す表に `memberId` が `M-100`、`hash` が `details` と出ることを確認します。

`hash` に `:hash` は不要です。画面のパス宣言自体がないと、`hash` だけでも `screen route is not defined` の警告が出ます。静的なパスに `memberId` を渡すと、対応する `:memberId` がないという警告になります。どちらもエラーではありませんが、[検証](../reference/cli.md)で `--fail-on-warnings` を指定すると失敗します。

## 次に読むもの

- [状態](./states.md)
- [アクション](./actions.md)
- [バリデーション](./validation.md)
- [Preview Scenarios リファレンス](../reference/sections.md#preview-scenarios)
- [Scenario Preview Data Example](../../../examples/showcase/scenario-samples.html)
