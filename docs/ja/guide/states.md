# 状態

「ログイン」を押しても、すぐに返事が届くとは限りません。待っている間も、もう一度押せるようにしますか？　処理中だと、どこで知らせますか？　入力中の画面を1枚描いただけでは、どちらも分かりません。

同じ画面で、**何を表示し、何を操作できるか**が変わる場面を「状態」として分けます。二重送信を防ぐには、入力がそろったら送信でき、認証中はもう一度押せないようにします。二つの状態を並べると、処理中の表示とボタンの動作が矛盾していないか確認できます。入力したメールアドレスが違うだけで、表示や操作のルールが同じなら、状態は増やしません。

## 送信前と送信後のフォームを比べる

[Login](../../../examples/showcase/login-basic.html) の **State Views** で、画面幅をそろえて入力中と送信後のフォームを見比べてください。

英語の作例で **mobile** を選び、次の順に見ます。入力中（`idle`）の「Sign in」は濃い色です。認証中（`authenticating`）はボタンと入力欄が薄くなり、中央に「Signing in...」と表示されます。

![入力中のフォーム。メールアドレスとパスワードの下に Sign in ボタンがある](../../assets/walkthrough/login-idle.png) ![認証中。フォーム全体が薄くなり、Signing in... が重なる](../../assets/walkthrough/login-wait.png)

<div id="まずこれだけ"></div>

Login の `States` から状態名を抜粋します。

```markdown markvspec-fragment section=screen
## States

- idle*
- authenticating
```

- `idle*` が初期状態です。フォームに認証中の制限はかかりません。
- `authenticating` では「Signing in...」が現れ、「Sign in」ボタンを含むフォーム全体が無効になります。

ファイルで `L-LoginForm` の `disabled when: authenticating` と、進行表示 `L-AuthProgress` の `visible when: authenticating` を探します。ボタンには空欄のときの条件もあります。プレビューは空欄かどうかを判定しないので、`idle` の見た目だけで送信できるとは判断できません。
フォームを無効にしたときにボタンも押せなくなる理由は、[親レイアウトの条件](../reference/layout.md#conditions)で確認できます。

## 名前の付け方

状態は `## States` に箇条書きで並べ、初期状態にだけ `*` を付けます。利用者が見分けられる違いに名前を付けると、同じ一覧が空でも「結果が0件」と「取得失敗」を区別できます。

[一覧の読み込み](../../../examples/showcase/async-loading.html)では、取得中を `fetching`、結果が0件なら `empty`、失敗なら `fetch-error` と呼びます。

## アクションとつなぐ

[ログイン要求の送信](./actions.md)を担当する `A-SubmitLogin` の `P2` から、送信できた場合の分岐を抜粋します。

```markdown markvspec-skip reason=requires-actions-context
- case: sent
  - state: authenticating
```

`sent` で `idle` から `authenticating` に移り、認証結果を待ちます。ログインに成功したかどうかは応答で決まります。入力漏れで送信を止めた場合は、`idle` のまま[シナリオ](./scenarios.md)でエラー表示を確認できます。

認証に失敗した場合（`401`）は、もう一度入力できるように `idle` に戻ります。エラーが出ている `idle-auth-error` は、同じ状態にメッセージを加えた表示例です。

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
一時的にヘルプを開くだけなら [View Context](../reference/sections.md#view-context)、同じ状態で券番号だけを変えるなら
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
- [初期状態の `*` と初期表示前の `+`](../reference/sections.md#states)
