# 状態

State は、同じ画面の見え方を分ける名前です。

ログイン画面なら `idle`、`submitting`、`auth-error`。一覧画面なら `loading`、`loaded`、`empty`、`error`。まずはユーザーから見える状態名で分けます。

## まずこれだけ

以下は `## States` セクションだけの抜粋です。画面全体の例では、先頭メタデータと
`# SCR-* ...` の下に置きます。

```markdown markvspec-fragment section=screen
## States

- idle*
- loading
- empty
- error
```

`*` が付いた `idle` が初期状態です。プレビューでは状態ごとに画面を切り替えて確認できます。

![Async Fetching の状態切り替えプレビュー](../../assets/vscode-previews/async-loading-vscode-preview.png)

## 名前の付け方

- `isLoading` ではなく `loading`
- `hasError` ではなく `error`
- `authFailedFlag` ではなく `auth-error`
- `apiDone` ではなく `loaded`

実装の変数名ではなく、画面の状態名にします。
state は `## States` の下に箇条書きで書き、初期状態には `*` を1つだけ付けます。

## アクションとつなぐ

以下は `## Actions` 内の抜粋です。`idle`、`loading`、`empty`、`error` は
`## States` に定義済みの状態として読んでください。

```markdown markvspec-skip reason=requires-actions-context
### A-LoadOrders Load orders

#### From
- idle
#### P1: Process Request orders
- request:
    - GET /orders
- case: sent
    - state: loading
- case: empty
    - state: empty
- case: failure
    - state: error
```

この DSL を見れば、「どの結果でどの状態になるか」が分かります。長い文章で説明しなくてかまいません。

同じ状態のバリデーションエラー、空データ、直接リンクなどを名前付きでレビューしたいだけなら、
状態を増やさず [シナリオ](./scenarios.md) を使います。
状態名と同じ名前のシナリオで `state:` を省略すると、その状態の通常プレビューに使う
サンプル値を定義できます。

## 同時に見せない結果を分ける

[入場券の利用例](../../../examples/showcase/redeem-pass.html) では、同じ URL で窓口の種類に応じて表示が変わります。
すべてを `loaded` にすると、バーコードと入場完了が並びます。代わりに各要素の `visible when` に表の状態を指定し、
`A-Redeem` の処理 P1 で結果ごとに `state` を切り替えます。

| 状態 | 条件 | 見出しの下に表示する内容 |
| --- | --- | --- |
| `detail` | 操作前 | 入場券の説明と利用ボタン |
| `barcode` | 有効な券・有人窓口 | 提示用バーコードの代替テキスト `PASS-042` |
| `complete` | 有効な券・自動ゲート | 入場完了メッセージ |
| `failed` | 期限切れ | エラーだけ |

プレビューでは4つのワイヤーフレームを個別に確認します。
`## Preview Scenarios` の `### barcode` は同名の状態に見本の値を渡します。
サンプル値や業務ルールの文章から、どの分岐を選ぶかは自動判定されません。

独立した URL で開く利用明細は別の画面ファイルに分け、`navigate` で移動します。
一時的にヘルプを開くだけなら View Context、同じ状態で券番号だけを変えるなら
[シナリオ](./scenarios.md) を使います。

## 表示条件の注記を読む

状態ビューのレイアウト、入力フォーム仕様、表示内容仕様で、**［プレビュー未評価］** は
その行全体がプレビューの判定対象外であることを示します。例えば、宣言済みの状態名
`failed` や `${view.open}` は、判定結果が偽でも注記されません。
`failed AND 券が期限切れ` は先頭の状態名も含めて未評価です。

未評価の `visible when` は表示を許し、未評価の `hidden when` は非表示にしません。
同じキーの行はいずれか一つが該当すれば適用され、非表示が優先されます。
表示を状態で限定したい場合は、状態名だけを条件にして、補足の業務ルールは説明に書きます。

## 見る例

- [Async Fetching](../../../examples/showcase/async-loading.html)
- [シナリオ](./scenarios.md)
- [読み込みとエラー](../recipes/loading-error.md)
- [セクションリファレンス](../reference/sections.md)
