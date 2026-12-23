# 近い画面を見つけて使う

[作例の一覧](../../../examples/)から開くと、仕様の原文と、その内容からブラウザーで作った設計書を比べられます。英語の作例で日本語の画面を作る場合、まず見出しやボタンの文言だけを置き換えてみましょう。

申込フォームで閲覧から編集に移るには、[見本を開いて原文を保存する](editor.md#見本を開いて原文を保存する)を参照してください。

## 作りたい画面から選ぶ

| 目的 | 開いたらここを見る |
| --- | --- |
| まず一つボタンを置く | [Hello Screen](../../../examples/showcase/hello-screen.html) の `E-ContinueButton`。原文の `action` から操作へ進む。[ボタン名を変えて保存する](#変更して残す) |
| アドレスの重複を知らせる | [申込フォーム](../../../examples/showcase/form-submit-flow.html)の `idle-duplicate-email`。入力漏れとの違いを比較 |
| サインイン後に移動する | [ログイン](../../../examples/showcase/login-basic.html)で `POST` と成功時の `navigate` を別々に探す |
| 申込中の操作を止める | [本の予約](../../../examples/showcase/book.html)で `waiting` と `failed` のボタンを比較 |
| 一覧の 0 件と取得失敗を見分ける | [一覧の表示例](../../../examples/showcase/scenario-samples.html)の `loaded-empty-account` と `initialize-error` を比べる |
| 複数の初回取得をまとめる | [並行処理](../../../examples/showcase/parallel-initial-load.html)で各取得処理と結果の集約を追う |
| ラベルと入力値を別々に変える | [判断と表示](../../../examples/showcase/decisions.html)の名前欄で `label` と `value` の参照を比較 |
| 操作の候補を開く | [メニュー](../../../examples/showcase/action-menu.html)で開いた状態と項目を選べない状態を比較 |
| ヘッダーを残し、概要欄を再取得する | [プロフィール](../../../examples/showcase/profile-page-with-template.html)で `L-ProfileSummaryHost` を探す |
| 入力から確認、完了までをつなぐ | [入力](../../../examples/showcase/enroll.html)、[確認](../../../examples/showcase/review.html)、[完了](../../../examples/showcase/receipt.html)で同じ値がどこに残るかを追う |

<div id="一覧の取得に失敗したら"></div>

### 契約一覧の取得失敗と 0 件を見分ける

一覧の表示例では、0 件でも HTTP 200 なら `A-HandleAccountResponse` の `empty` から `loaded` に進みます。`loaded-empty-account` はそのときの表示例で、表の `rows: []` が空の一覧を表します。通信失敗なら `failure` から `initialize-error` に移るので、件数は分かりません。

<div id="同じ状態で表の件数と表示順を変える"></div>

### 同じ状態で表の行数と図の順番を変える

[一覧の表示例を編集する](../../../examples/editor/scenario-samples.html)から **Download** で実習用のコピーを保存し、[VS Code](editor.md) で開きます。**State Views** の **desktop** で、通常の `loaded` に Workspace と Analytics の2行があることを確かめます。

1. コピーの `## Preview Scenarios` にある `### loaded` で、`E-SubscriptionTable` の `rows:` の下を最初の `row:` だけにし、`product: Workspace` を `product: Alice`、`seats: 8` を `seats: 12` にします。これで通常の図だけに Alice が1行出ます。
2. `### loaded-empty-account` の `- state: loaded` の次に、同じ深さで `- before: loaded` を加えます。空の表（`(no data)`）が Alice の表の直前に移ります。`### loaded-renewal-risk` はその後ろに残ります。

通常の図には状態と同じ名前を付けるだけです。別名の図では `state` で元の状態を指定します。`before` で変わるのは図の順番だけです。

<div id="初回と再試行の取得先を両方変える"></div>

<div id="再試行を追加して初回と再試行の取得先を変える"></div>

### 再試行を追加し、初回と再試行の取得先を新しいパスにそろえる

[一覧の実習で保存したコピー](#同じ状態で表の行数と図の順番を変える)で、失敗時に **Retry** を押せるようにします。初回は `page.load`、再試行はボタンから取得します。両方の要求を別々に点検できるように、ここでは操作を分けます。

1. `L-Page` の `Items` で `- E-Title` の次に `- E-Retry` を加え、`## Events` の直前に次の要素を置きます。

```markdown markvspec-skip reason=requires-cross-section-context
### 9:E-Retry Button

- label: Retry
- visible when: initialize-error
- action: A-Retry
```

2. `## Preview Scenarios` の直前に再試行の操作を置きます。

```markdown markvspec-skip reason=requires-cross-section-context
### A3:A-Retry Retry

#### From
- initialize-error

#### P1: Process Retry
- request:
  - method: GET
  - path: /account/subscriptions
- case: sent
  - state: initializing
```

3. `### A2:A-HandleAccountResponse` から最後の `state: initialize-error` までをコピーし、再試行の操作の後に貼ります。貼った側だけ、見出しの `A2:A-HandleAccountResponse` を `A4:A-HandleRetryResponse` に、受け取る応答を `A-Retry.P1.response` に変えます。
4. 取得先を `/account/plans` に変更します。まず `A-LoadAccount` の `path` だけを変えて保存します。**Action Details** で P1 の `path` を比べると、`A-Retry` はまだ `/account/subscriptions` です。逆に再試行だけを変えると、初回に古いパスが残ります。どちらでも図は同じです。
5. 最後に両方とも `GET` と `/account/plans` にそろえます。初回表示後の取得に URL の値を使う場合は、[商品一覧で送信候補を調べる](load.md#page-request)に進みます。プレビューや CLI の `evaluate` では実際の通信は行いません。

### 手動で更新する一覧を同じ幅で比べる

別の英語の作例 [Async Fetching](../../../examples/editor/async-loading.html) は、最初の取得も失敗後の再試行も **Refresh** から始めます。

1. 作例の **Download** で原文を保存し、[VS Code で開きます](editor.md)。
2. `A-RefreshItems` の P1 で `path: /items` を `path: /tasks` に変えて保存します。プレビューの **Action Details** で、その工程の `path` が `/tasks` になったことを確認します。
3. **State Views** の幅を **mobile** にそろえ、送信後の図を比べます。

| 取得中の `fetching` では Refresh が無効 | 成功した `loaded` では表に2行 |
| --- | --- |
| ![Fetching items とスピナー](../../assets/manual-editing/async-fetching.png) | ![Account setup と Billing review](../../assets/manual-editing/async-loaded.png) |
| **0 件の `empty` では該当なし** | **失敗の `fetch-error` では件数不明** |
| ![No items are available.](../../assets/manual-editing/async-empty.png) | ![Items could not be loaded.](../../assets/manual-editing/async-fetch-error.png) |

図を選ぶと原寸で見られます。この例は 0 件を独立した状態で表します。

### プロフィールの概要欄だけを更新する

[プロフィールの3ファイル](reuse.md)をそろえ、親画面の `E-RefreshProfileButton` から `A-RefreshProfile` をたどります。 `path: /members/:memberId/profile-summary`  の末尾の `/profile-summary` を `/summary` に変えます。`From` に `fetch-error` があるので、失敗後も **Refresh profile** でやり直せます。

- 処理詳細で `GET`、`/members/:memberId/summary`、`memberId: ${route.memberId}` を照合します。送れたときは親も子も `fetching` です。
- `A-HandleProfileSummaryResponse` の 200 では `L-ProfileSummaryHost` に `PRT-PROFILE-SUMMARY` を表示します。親は `idle`、子は `loaded`、失敗時は両方 `fetch-error` です。更新先を `L-ProfileContent` にすると、図は同じでも部分画面の配置先ではないというエラーになります。
- 状態名を間違えても見本値が出ることがあります。親の `idle: loaded` を `idle: loadded` にして診断を確認し、元に戻します。

[申込フォームのように文言やバナーだけを出す](actions.md)場合は、子を作る必要はありません。`display` の `target` と一緒に、検証なら `message: V-SubmitRequest.messages`、業務ルールなら `message: R-EmailMustBeUnique.messages`、既存のバナーなら `element: E-SubmitError` を指定します。

### ログインの送信先だけを変える

[ログイン画面を編集する](../../../examples/editor/login-basic.html)を開きます。以下の変更を加えたら **Download** で原文を保存してください。

ログインの作例では、画面を開く URL と認証の送信先がどちらも `/login` です。認証先だけを変更するときは、`A-SubmitLogin` の P2 で `path: /sign-in` と書き、先頭の `route: /login` は残します。変更後のファイルを[プレビュー](editor.md)で開き、処理の詳細表で `A-SubmitLogin` の P2 が `POST /sign-in` になったことを確認します。続いて、送れなかったときは `E-RequestErrorBanner`、送信後に 401 が返ったときは `E-AuthErrorBanner` が同じ `L-MessageArea` に出ることも照合します。

### ログインの成功先と認証失敗の文言も変える

[送信先を変えたコピー](#ログインの送信先だけを変える)で、認証に成功した人はダッシュボードに案内し、失敗した人には再入力を促します。画面の URL は `route: /login` のままです。

1. `A-HandleLoginResponse` の P1 で、200 を受け取る `success` の `navigate: SCR-HOME` を `navigate: SCR-DASHBOARD` に変えます。
2. 401 を受け取る `failure` の `display` から `E-AuthErrorBanner` をたどり、Elements のその要素で `text: Check your email and password, then try again.` と書きます。
3. 保存したファイルのプレビューで **Action Details** を開き、次の3か所を一つずつ照合します。

| 確かめる処理 | 変更後に読む行 | この値が残っていたら |
| --- | --- | --- |
| `A-SubmitLogin` の P2 | `method: POST` と `path: /sign-in` | パスが `/login` なら認証先の変更漏れ |
| `A-HandleLoginResponse` の P1、200 | `navigate to SCR-DASHBOARD` | `SCR-HOME` なら成功先の変更漏れ |
| 同じ P1、401 | **Location** が `L3 Message area`（`L-MessageArea`）で、`E-AuthErrorBanner` に新しい文言 | `The email address or password is incorrect.` なら文言の変更漏れ |

試しにパスだけを戻し、次にパスを直して成功先だけを戻してみてください。どちらも状態別の図は変わらず、処理詳細では該当の行だけが元の値に戻ります。最後に両方を直します。実際の通信や画面遷移は実装したアプリで試します。

### 送信前と応答待ちを見分ける

英語のログイン作例で、幅を **mobile** にそろえます。初期状態の `idle*` では入力と **Sign in** ができます。空欄でもボタンを押せる設計です。

![idle ではメール欄、パスワード欄と Sign in が使える。](../../assets/manual-editing/login-idle.png)

`A-SubmitLogin` の P1 で `V-LoginForm.result` が `valid` なら `continue` で P2 に進みます。`sent` は送信できた段階です。`authenticating` でフォームが無効になり、**Signing in...** が重なって認証結果を待ちます。

![authenticating では入力欄とボタンが薄くなり、中央に Signing in... が重なる。](../../assets/manual-editing/login-wait.png)

<details>
<summary>ログインの原文で、初期状態から送信までを追う</summary>

[ログインの作例](../../../examples/showcase/login-basic.html)から3か所を抜き出します。`*` は初期状態の印です。入力できるときと、操作できず結果を待つときで、利用者に見える違いに名前を付けます。

```markdown markvspec-skip reason=requires-cross-section-context
## States

- idle*
- authenticating
  - The login request was sent and the screen is waiting for the authentication response.
```

まず `A-SubmitLogin` の P1 で検証結果を受け取ります。入力が足りないときは、案内を出してここで止めます。

```markdown markvspec-skip reason=requires-cross-section-context
#### P1: Process Check validation
- receive:
  - validation: V-LoginForm.result
- case: invalid
  - description: required field missing
  - display:
    - target: L-MessageArea
    - element: E-ValidationMessage
  - stop
- case: valid
  - description: all required fields are valid
  - continue
```

検証を通った場合だけ P2 に進みます。送信できたときの移動先を `sent` の下に書きます。

```markdown markvspec-skip reason=requires-cross-section-context
- case: sent
  - state: authenticating
```

</details>

次の3つはどれも同じ `idle` の表示例です。フォームの上にある L3（`L-MessageArea`）の文言と **Display Content Spec** の要素を比べます。

**入力漏れ**（`idle-validation-error`）では P1 の `invalid` で `E-ValidationMessage` を表示し、`stop` で送信前に止まります。図は指定した結果の見本です。空欄を入力して判定を実行する機能はありません。

![入力漏れではフォームの上に Enter both email and password. が出る。](../../assets/manual-editing/login-invalid.png)

**送信失敗**（`idle-request-error`）では P2 の `send-failed` で `E-RequestErrorBanner` が出ます。認証結果は届いていません。

![送れなかったときは The login request could not be sent. が出る。](../../assets/manual-editing/login-unsent.png)

**認証失敗**（`idle-auth-error`）では 401 を受け取って `idle` に戻ります。変更したコピーでは `E-AuthErrorBanner` が再入力を促し、もう一度 **Sign in** を押せます。

![変更後の認証失敗では Check your email and password, then try again. が出る。](../../assets/manual-editing/login-retry.png)

入力の組み合わせを同じ条件で確かめ、文言を出す位置だけ変えるには、[確認欄と画面上部を比べる](checks.md#確認欄と画面上部を比べる)へ進みます。

### 移行した作例ごとに結果を照合する

既存の仕様を移すときは、入力や処理が異なる作例を一つずつ確かめます。

- [商品一覧](load.md)では、許可された場合の `initialization.requests` に `/content` が1回、拒否された場合は0回です。
- [Preferences の条件付き送信](../reference/actions.md#条件付き送信)では、未選択の行も `attrId` と `attrName` を送り、`interestFlg` だけを省きます。
- [完了画面の案内を評価する](../reference/cli.md#完了画面の案内を評価する)では、`results.notice.value` と `display` の `E-Notice` の `result.value` がどちらも `email` になります。この結果で確認できるのは完了画面だけです。

<div id="変更して残す"></div>

## 作例を保存し、参照先を保って別画面用に名前と ID を変える

1. [Hello Screen を編集する](../../../examples/editor/hello-screen.html)で `E-ContinueButton` の `label` を「次へ」にします。ボタンの文字が変わり、見出しは変わらないことを確認します。表記を変えても操作は元の `A-Continue` です。
2. **Download** で保存し、[VS Code](editor.md)で開き直します。別画面にするにはファイル名、先頭の `id`、`title`、最初の見出しを変えます。画面を開く URL も必要に応じて `route` に指定します。
3. 他のファイルを参照する画面では同じフォルダー構成を保ちます。例えばプロフィールなら [05-reuse のファイル一式](https://github.com/wamukat/markvspec/tree/main/examples/05-reuse)から画面、共通枠、部分画面を取り出し、[合成する手順](reuse.md)で親を開きます。

変更を渡すときは、作業用の `.vspec.md` を保存し、同じファイルでプレビューを確認してから [HTML または PDF を作り直します](share.md)。変更した文言を両方で照合してください。

プレビューが出ないときは JavaScript が動作するブラウザーで開き、表示された診断を確認します。設計書の生成に失敗したときも原文を入手できれば、[手元で原因を切り分けられます](fix.md)。
