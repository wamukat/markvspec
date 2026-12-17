# 状態

同じログイン画面で、入力を待つ間と認証結果を待つ間の違いを確認します。[Login](../../../examples/showcase/login-basic.html) の **State Views** で、同じ画面幅の2つの状態を見比べてください。

## まずこれだけ

- `idle*` が初期状態です。フォームに認証中の制限はかかりません。
- `authenticating` では「Signing in...」が現れ、「Sign in」ボタンを含むフォーム全体が無効になります。

原稿で `L-LoginForm` の `disabled when: authenticating` と、進行表示 `L-AuthProgress` の `visible when: authenticating` を探します。ボタンには空欄のときの条件もあります。プレビューは空欄かどうかを判定しないので、`idle` の見た目だけで送信できるとは判断できません。

## 名前の付け方

状態は `## States` に箇条書きで並べ、初期状態にだけ `*` を付けます。例えば[一覧の読み込み](../../../examples/showcase/async-loading.html)では、取得中を `fetching`、結果が0件なら `empty`、失敗なら `fetch-error` と呼びます。

![一覧の状態別プレビュー](../../assets/vscode-previews/async-loading-vscode-preview.png)

## アクションとつなぐ

Login に戻り、[送信処理](./actions.md)の `A-SubmitLogin` を開きます。`P2` の `sent` で `authenticating` に移ります。入力エラーは `idle` のまま[シナリオ](./scenarios.md)で確認できます。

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
