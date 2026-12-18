# シナリオ

認証中のように操作できる範囲が変わる場合は[状態](./states.md)を分けます。同じ状態でエラーの比較をしたり、表示するデータを変えたりするには、`## Preview Scenarios` に表示例を用意します。

<div id="使う場面"></div>

## ログイン画面のエラーを比べる

[Login](../../../examples/showcase/login-basic.html) の **State Views** で、次の2つを見比べます。どちらも `idle` です。ワイヤーフレームの下にある **Display Content Spec** で文言を確認します。

- `idle-validation-error` は入力漏れで「Enter both email and password.」と表示します。
- `idle-auth-error` は認証に失敗し「The email address or password is incorrect.」と表示します。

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
| 表示する状態 | `state:` |
| 再現したいアクションの処理結果。入力検証の結果を表示する場合も、対応する分岐（`case`）を参照する | `cases:` |
| 要素ごとのプレビュー値 | `samples:` |
| ルートパラメータやハッシュ | `route:` |
| [表示文脈のサンプル](../reference/sections.md#view-context-samples) | `view:` |
| このシナリオをその前に表示したい状態またはシナリオ | `before:` |

Preview Scenarios はプレビューデータです。新しい画面、状態、アクションを作るものではありません。
実際の画面挙動は `## States`、`## Elements`、`## Actions` に書き、シナリオはレビューしたい見え方に名前を付けるために使います。

## 状態そのもののサンプル

状態名と同じ名前のシナリオで `state:` を省略すると、その状態の通常プレビューにサンプル値を足せます。

```markdown markvspec-skip reason=requires-preview-context
## States

- idle*
- loaded

## Preview Scenarios

### loaded

- samples:
  - E-Title: 読み込み済み
  - E-Users:
    - rows:
      - row:
        - name: Alice
```

この `loaded` は追加シナリオではありません。State Views の `loaded` に使う基準データです。
この書き方で使えるのは `samples:` と `route:` だけです。

同じ `loaded` 状態で空表示やエラー表示も見せたい場合は、別名のシナリオにして `state:` を書きます。

```markdown markvspec-skip reason=requires-preview-scenarios-context
### loaded-empty

- state: loaded
- samples:
  - E-Users:
    - rows: []
```

通常の `loaded` に Alice が残り、`loaded-empty` だけが空になることを確認します。表示が増えないときは、[基準データと追加シナリオの規則](../reference/sections.md#preview-scenarios)で名前と `state:` を確認してください。

## サンプル値

通常の要素には、要素 ID と値を書きます。

```markdown markvspec-skip reason=requires-preview-scenario-heading
- samples:
  - E-EmailInput: invalid@example
```

`Table` や `List` のような繰り返し表示には `rows:` を使います。空表示を見せる場合は
`rows: []` と書きます。

```markdown markvspec-skip reason=requires-preview-scenario-heading
- samples:
  - E-Users:
    - rows:
      - row:
        - name: Alice
        - role: Admin
```

## ケースとルート

`cases:` はアクションの処理結果を参照します。形式は `A-ActionId.P-marker.case-name` です。

```markdown markvspec-skip reason=requires-preview-scenario-heading
- cases:
  - A-SubmitLogin.P1.invalid
```

`route:` はブロックで書きます。`hash` 以外のキーは、画面の `route:` にある `:param` と
対応している必要があります。

```markdown markvspec-skip reason=requires-preview-scenario-heading
- route:
  - memberId: M-100
  - hash: details
```

## 次に読むもの

- [状態](./states.md)
- [アクション](./actions.md)
- [バリデーション](./validation.md)
- [Preview Scenarios リファレンス](../reference/sections.md#preview-scenarios)
- [Scenario Preview Data Example](../../../examples/showcase/scenario-samples.html)
