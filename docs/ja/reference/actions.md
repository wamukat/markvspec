# Actions

<!-- markvspec-coverage:reference.page.actions -->

ボタンの `action` や [`## Events`](./sections.md#events) から処理を呼び出し、`## Actions` に開始条件と結果を書きます。

- **何をきっかけに動くか**　[宣言](#action-heading)と[開始状態・処理](#blocks)を確認します。初回表示は[Entry Points](#entry-points)と[追加取得](#初回応答の境界)を分けます。
- **何を送るか**　[HTTP 要求](#http-request)、[条件付き送信](#条件付き送信)、[多段の繰り返しキー](#多段の繰り返しキー)を参照します。
- **結果をどこに反映するか**　[受信と結果](#receive-and-result)を確認し、[遷移](#navigation)、[部分更新](#partial-update)、[更新と代入](#update-model-and-view)、[Screen Data](#screen-data)、[画面間の受け渡し](#ケースごとの画面間データ)を選びます。

## 書ける構文

[Login](../../../examples/showcase/login-basic.html) の `E-SignInButton` は `A-SubmitLogin` を呼びます。以下は `P1` の入力検証を通過した後の抜粋です。`P2` の `sent` で応答待ちになり、次のアクションが `A-SubmitLogin.P2.response` を受け取ります。`401` では `display` の `target` が表示先、`element` がエラーの内容を指定します。

```markdown markvspec-skip reason=requires-actions-context
#### P2: Process Submit login
- request:
  - method: POST
  - path: /login
  - params:
    - email: E-EmailInput.value
    - password: E-PasswordInput.value
    - rememberMe: E-RememberMe.value
- result:
  - login submission request
- case: sent
  - state: authenticating
- case: send-failed
  - state: idle
  - display:
    - target: L-MessageArea
    - element: E-RequestErrorBanner

### A2:A-HandleLoginResponse Handle login response

#### From
- authenticating
#### P1: Process Handle response
- receive:
  - response: A-SubmitLogin.P2.response
- case: success
  - response: 200 authenticated
  - navigate: SCR-HOME
- case: failure
  - response: 401 invalid credentials
  - state: idle
  - display:
    - target: L-MessageArea
    - element: E-AuthErrorBanner
```

### Action Heading

Action は `### A-* Name` で宣言します。preview に action marker を出したい場合は
`### marker:A-* Name` と書きます。

```markdown markvspec-skip reason=requires-actions-context
### A-RefreshList Refresh list

### A1:A-RefreshList Refresh list
```

### Blocks

`#### From` に開始できる状態を列挙し、`#### P1: Process ...` から工程を分けます。同じ操作内で `P1` を再利用するとエラーです。起点がない操作（`action.missingTrigger`）や判別できない起点（`action.invalidTrigger`）には警告が出ます。要素の `action`、[Events](./sections.md#events)、送信工程からの応答受信を確認してください。

- HTTP 送信は `request`、受けた要求内のサービス呼び出しは `server`、同期計算は例えば `sync:` の下に `- calculate()` と書きます。値のない項目の扱いは [Sync Diagnostics](./grammar.md#sync-diagnostics) を参照してください。
- `request` と `sync` を同じ工程に置くと警告が出ます。計算と送信を別の工程にしてください。
- `state` などの即時効果だけなら工程直下に書けます。実行内容、または `receive`・`result`・`case` による結果の分類と直下の効果を混ぜると警告が出ます。結果に応じた効果は該当する `case` に移してください。
- 応答を受信しない工程で `case` に `response` を置くと警告が出ます。送信済みなどの説明には `description` を使います。

#### Case and Otherwise

[Login の入力検証](../guide/actions.md)では、`invalid` は `stop` で終了し、`valid` は `continue` で次の工程に進みます。指定する場合は `case` 直下の最後に一方だけを書きます。両方を書く、`stop` の後に `state` を置く、`Effects` で囲むと警告が出ます。

個別の結果は工程の `case` に、操作全体のそれ以外の結果は `#### Otherwise` に書きます。次は操作内の抜粋です。Otherwise に `stop` や `continue` を置くと警告が出ます。

```markdown markvspec-skip reason=requires-action-heading
#### P1: Process Open settings
- case: allowed
  - navigate: SCR-SETTINGS

#### Otherwise
- state: idle
```

#### Process conditions

工程直下の `when: idle` が偽なら、`evaluate` は要求全体をスキップします。`skip when: idle` は真のときにスキップします。条件が不明なら要求は保留です。[`send when`](#条件付き送信) は偽でもそのキーだけを省きます。

#### Parallel and Resolve

独立した工程に同じ `parallel` 名を付けます。集約する工程の名前を `Resolve` で始め、同じ操作内のグループ名を `resolve` に指定します。存在しない名前はエラーです。並列工程の `case` に `stop`、`state`、`navigate` を書くと警告が出ます。`continue` で進み、集約後に遷移先を決めてください。

```markdown markvspec-skip reason=requires-action-heading
#### P1: Process Read profile
- parallel: load
- sync:
  - loadProfile()
- case: ok
  - description: ready
  - continue

#### P2: Process Read points
- parallel: load
- sync:
  - loadPoints()

#### P3: Process Resolve load
- resolve: load
- case: ready
  - state: idle
```

[Parallel Initial Load](../../../examples/showcase/parallel-initial-load.html) の `group: initial-load` は通常工程で `parallel` と同じ扱いです。`Resolve` で始まる工程では `group` は `resolve` に相当します。作例では別の操作で2件の応答を受けて遷移を決めます。プレビューは並列実行しません。

操作の直下に置く [Data](#action-data) には、[Screen Data](#screen-data) と同じ宣言規則を使います。

<!-- markvspec-generated:reference-actions:start -->
<!-- Generated from packages/core/src/grammar-definition.ts. Edit the definition and run npm run docs:reference. -->

#### Action 直下の structured item

| Item | 分類 | 出力 | 診断 | 説明 |
| --- | --- | --- | --- | --- |
| `#### Data` | `canonical` | 出力対象 | - | 画面データ宣言。 |
| `#### From` | `canonical` | 出力対象 | - | Action の遷移元 state subsection。 |
| `#### Pn: Process` | `canonical` | 出力対象 | - | marker 付き process step subsection。 |
| `#### Otherwise` | `canonical` | 出力対象 | - | fallback outcome subsection。 |
| `Triggered` | `non-canonical` | 出力対象外 | `warning` | legacy trigger wrapper。Element の action または Events を使います。 |

#### Process 配下の structured item

| Item | 分類 | 出力 | 診断 | 説明 |
| --- | --- | --- | --- | --- |
| `request` | `canonical` | 出力対象 | - | HTTP request block。 |
| `receive` | `canonical` | 出力対象 | - | 外部 result block。 |
| `sync` | `canonical` | 出力対象 | - | 同期 service / calculation detail。 |
| `server` | `canonical` | 出力対象 | - | server-side service call detail。HTTP method/path は request 配下に置きます。 |
| `response` | `canonical` | 出力対象 | - | response classification detail。 |
| `validation` | `canonical` | 出力対象 | - | validation process detail。 |
| `when` | `canonical` | 出力対象 | - | process guard。 |
| `skip when` | `canonical` | 出力対象 | - | skip guard。 |
| `parallel` | `canonical` | 出力対象 | - | parallel process group。 |
| `resolve` | `canonical` | 出力対象 | - | resolve process group。 |
| `case` | `canonical` | 出力対象 | - | process result branch。 |
| `state` | `canonical` | 出力対象 | - | immediate state transition effect。 |
| `navigate` | `canonical` | 出力対象 | - | immediate navigation effect。 |
| `display` | `canonical` | 出力対象 | - | display effect block。 |
| `update` | `canonical` | 出力対象 | - | partial update effect block。 |
| `model` | `canonical` | 出力対象 | - | structured model side effect。 |
| `view` | `canonical` | 出力対象 | - | structured view side effect。 |
| `stop` | `canonical` | 出力対象 | - | process case flow directive。 |
| `save` | `canonical` | 出力対象 | - | ケース別データ受渡し。 |
| `restore` | `canonical` | 出力対象 | - | ケース別データ受渡し。 |
| `consume` | `canonical` | 出力対象 | - | ケース別データ受渡し。 |
| `discard` | `canonical` | 出力対象 | - | ケース別データ受渡し。 |
| `send when` | `canonical` | 出力対象 | - | 送信項目単位の条件。 |
| `after initial display` | `canonical` | 出力対象 | - | 初回表示後に一度だけ後続を起動。 |
| `continue` | `canonical` | 出力対象 | - | process case flow directive。 |
| `Effects` | `non-canonical` | 出力対象外 | `warning` | legacy effect wrapper。 |
| `input` | `non-canonical` | 出力対象外 | `warning` | 古い process wrapper label。 |
| `inputs` | `non-canonical` | 出力対象外 | `warning` | 古い process wrapper label。 |
| `condition` | `non-canonical` | 出力対象外 | `warning` | 古い process wrapper label。 |
| `conditions` | `non-canonical` | 出力対象外 | `warning` | 古い process wrapper label。 |
| `cases` | `non-canonical` | 出力対象外 | `warning` | 古い process wrapper label。 |
<!-- markvspec-generated:reference-actions:end -->

### HTTP Request

HTTP request は `#### Pn: Process ...` subsection の `request:` の下に置き、method/path と request parameter を書きます。`server:` は必要な場合だけ、サーバ側の service call など HTTP request ではない処理を書くために使います。

この例の `${route.userId}` は、画面の先頭メタデータに `route: /users/:userId` があることを前提とします。

```markdown markvspec-skip reason=requires-action-heading
#### P1: Process Load profile
- request:
  - method: GET
  - path: /profile
  - params:
    - userId: ${route.userId}
```

#### 条件付き送信

[選択例](../../../examples/showcase/preferences.html) の `request.params` では項目の直下に一つだけ条件を置けます。

```markdown
- interestList[].interestFlg: "1"
  - send when: E-InterestCheckbox.checked
- usageStatus: ${model.検索条件.利用状態}
  - send when: ${model.検索条件.利用状態} != null
```

`evaluate` の JSON では `rows.interestList` に `{"E-Id":{"value":0},"E-Name":{"value":""},"E-InterestCheckbox":{"checked":false}}` 形式の行を順に渡します。`src` の `${data.interestList[].項目}` は反復元を特定する目印です。式の実行はしません。単独のコントロールは `elements` に渡します。参照宣言と行対応を検査し、行ごとに条件が偽なら値を読まずそのキーだけ省略します。条件なし・真なら文字列、整数、真偽値を保持します。未供給、未確定、条件の型違い、通信表現不明の null は要求を保留します。`requests` は各ステップの試算で、実行経路や通信を表しません。供給義務、入口補完、表示 URL、サービスの nullable 引数、下位通信の省略は個別の契約です。

`send when: E-InterestCheckbox.checked AND true` のような複合条件でも全参照の宣言と行の対応を検査し、評価時は同じ行の必要な値だけを読みます。

#### 多段の繰り返しキー

[質問と選択肢の例](../../../examples/showcase/question-options.html) のように、`request.params` では `名前[].` を何段でも重ね、末尾に項目名を書けます。例えば `questions[].id` は質問ごと、`questions[].options[].id` はその質問の選択肢ごとの ID です。同じ工程でキーを重複させたり、同じ配列に `[]` と `[0]` などの明示添字を混在させたりするとエラーになります。

`validate` は値と `send when` が参照する部品の `src` を親から順に照合します。`questions[].options[].selected` の条件に使う Checkbox は、例えば `${data.questions[].options[].selected}` を参照します。`questions[].choices[]` の部品は別の行に属します。

`evaluate` の `rows` で添字を展開できるのは一段までです。実行対象の多段キーは定数でも元の形で残り、理由付きの `blocked` となります。要求の `ready` は `false` です。外側の行だけを渡しても部分的には展開しません。工程自体をスキップした場合は `skipped` です。

### Receive and result

[Login の送信と応答](../guide/actions.md)では、入力検証と HTTP 応答で受信元が変わります。

| 置き場所 | Login での意味 |
| --- | --- |
| P1 の `receive` 配下の `validation: V-LoginForm.result` | 入力検証の判定。`invalid` なら送信を止める |
| P2 直下の `result:` | 工程が生む結果の説明。子の `- login submission request` は要求を表す |
| 応答処理の `receive` 配下の `response: A-SubmitLogin.P2.response` | 送信した操作と工程の参照。操作が未定義、または `P9` など存在しない工程を指定するとエラー |
| 同じ工程の `case` 配下の `response: 401 invalid credentials` | 受け取った応答の分類 |

検証の判定を読むときは `.result` を付けます。工程直下に `validation: V-LoginForm` と書くと警告、`validation: V-Missing.result` のように未定義の ID を書くとエラーです。下のように `receive` の下に書くと、現行の検証器はこの2つを診断しません。[検証の定義](./validations.md)と ID を照合してください。

```markdown markvspec-skip reason=requires-actions-context
#### P1: Process Check validation
- receive:
  - validation: V-LoginForm.result
```

登録時の `409` では `case: business-rule-violation` の下に [`business rule`](./rules.md#action-result-cases) と [`error code`](./rules.md#error-codes) を書きます。`business rule` を `receive` や `result` に入れると警告が出ます。

### Navigation

`state: idle` は同じ画面の状態を変えます。別画面へ進むときは `navigate: SCR-HOME`、パスで指定するなら [Catalog](../../../examples/showcase/catalog.html) の `navigate: /signin` のように書きます。

遷移の引数は同じ `case` の `params` に書きます。下の例で `E-Missing.value` を指定し、その要素がなければ参照元のエラーです。要求に送る値は [`request.params`](#http-request)、画面をまたいで保存しておく値は[画面間の受け渡し](#ケースごとの画面間データ)を使います。

```markdown markvspec-skip reason=requires-actions-context
- case: selected
  - navigate: SCR-DETAIL
  - params:
    - id: E-Id.value
```

[プロジェクト集計](../guide/project-documents.md)では `export project-summary` の Transitions の Navigate に原文、Target に照合結果が出ます。

1. 画面 ID は直接指定できます。URL は先頭の `/` が1つのパスだけを `route` と照合します。絶対 URL や `//host/path` は外部扱いです。
2. 両方からクエリとフラグメントを除き、大小文字と末尾の `/` を区別して完全一致で比較します。`/account/settings?tab=name#test` は `/account/settings` に一致します。`/account/settings/` や `/Account/settings` は一致せず、`/members/42` も `/members/:memberId` に一致しません。
3. 一致が1件ならその画面を、0件または複数なら外部（`external`）を示します。複数なら Diagnostics の警告に並ぶ候補から意図した ID を選び、`navigate` に指定してください。

### Partial Update

`display.target` に表示用パネル `P-*` や FormGroup `F-*` を指定するとエラーです。対象領域に `L-*` を付けます。ボタンの `E-SignInButton.error` など入力部品以外の `.error` は警告です。部分画面を埋め込むときの親子の状態対応は [Partial Host](./layout.md#partial-host) を参照してください。

targeted display update は、結果 case の `display` で意味を書きます。これは
implementation-neutral な契約です。raw framework attributes ではなく、ユーザーに
見える結果を書きます。

```markdown markvspec-skip reason=requires-action-heading
#### P1: Process Apply profile response
- receive:
  - response: A-RefreshProfile.P1.response
- case: success
  - response: 200 profile partial
  - state: idle
  - display:
    - target: L-ProfileSummaryHost
    - partial: PRT-PROFILE-SUMMARY
```

`display` の field は次のように使い分けます。

- `target`: 更新するレイアウトや要素の ID。入力欄のエラーは `E-EmailInput.error` のように指定します。
- `message`: `V-*.messages` または `R-*.messages` への参照。本文を直接書くと警告が出ます。[入力エラーの例](../guide/actions.md)も参照してください。
- `element`: 表示する既存の要素またはレイアウトの ID（`E-*` または `L-*`）。
- `partial`: referenced partial file で target を置き換える場合の `PRT-*` document ID。
- `content`: diagnostics のために認識されますが、canonical な `display` payload では
  ありません。raw inline content は書かず、`message:`、`element:` で参照する
  `E-*` / `L-*`、または `partial:` で参照する `PRT-*` document を使います。
- `mode` は `display` の子には指定できません。[部分更新の例](../guide/partial-updates.md)では、`target` と `partial` を指定しています。

`display` には raw HTML、CSS selector、raw framework attributes を書きません。
MarkVSpec の ID と semantic message で、ユーザーに見える content の結果を書きます。

同じ `display` block は、実装方式ごとに次のように読めます。

| 実装方式 | 読み方 |
| --- | --- |
| Thymeleaf / htmx | server-rendered partial または response content が target 領域に表示される。 |
| React / Vue / Svelte | state、store、component data が変わり、target の component subtree が再描画される。 |
| SSR + fetch | fetch の結果で view model または HTML が更新され、target 領域の表示が変わる。 |

### Update, model and view

利用者に何を見せるかは [`display`](#partial-update) に書きます。更新先と断片名を記録する場合は `update` にまとめます。次は `L-MessageArea`、整数の Screen Data `count`、真偽値の View Context `busy` を宣言した画面内の例です。

```markdown markvspec-skip reason=requires-action-heading
#### P1: Process Apply immediate effect
- update:
  - target: L-MessageArea
  - mode: replace
  - fragment: notice
- model: ${model.count} = 1
- view: ${view.busy} = false
```

HTML の処理詳細には `update L-MessageArea`、`mode replace`、`fragment notice` が並びます。`replace` 以外のモードは警告です。`model` と `view` はそれぞれ対応する名前空間への代入を記述します。解析結果の工程の `sideEffects` には上記2行の内容が文字列で残ります。プレビューで断片を取得したり、代入を実行して値を変えたりはしません。

## 小さな例

```markdown markvspec-skip reason=requires-state-action-definitions
### A-OpenSettings Open settings

#### P1: Process Navigate to settings
- navigate: SCR-SETTINGS
```

**分岐を探す。** 英語の [Form Submit Flow](../../../examples/showcase/form-submit-flow.html) の処理詳細で `A-SubmitRequest` の `P1 Check validation` を探します。`- case: invalid` に対応する `invalid` には、`E-EmailInput.error` に `V-SubmitRequest.messages` を表示して処理を止める指定があります。`valid` では次の処理に進みます。

![P1 の invalid は stop process、valid は continue process](../../assets/walkthrough/ref-invalid.png)

<div id="画面データの宣言"></div>

## Screen Data

操作間で共有する値は、Actions の後の `## Screen Data` に宣言します。特定の操作に関わる値は [Action Data](#action-data) にも置けます。どちらも次の規則に従います。

- ルート名は文書内で一意です。型は `string`、`integer`、`boolean`、`object` です。供給元の `source` と利用範囲の `scope` は必須の説明です。
- `object` の `fields` には画面で使う直下の項目だけを宣言します。外部の定義を参照するときは `source: external Profile contract` のように書きます。内包する識別子は再宣言不要です。画面間で公開元の構造を確認できない外部項目の診断は `info` です。
- 二重宣言、未宣言の `${model.顧客}`、未知の子項目 `${model.登録入力.typo}` はエラーです。Template や Partial の同名宣言は使えません。

### Action Data

[登録画面](../../../examples/showcase/screen-data.html)の `### A-Send Submit registration` 直下に置く例です。

```markdown markvspec-skip reason=requires-action-heading
#### Data

- 登録入力: object
  - source: 登録フォーム
  - scope: ready
  - fields:
    - mailAddressPc: string
    - consent: boolean
```

`request.params` の `email: ${model.登録入力.mailAddressPc}` は文字列を読みます。箇条書きを [Screen Data](#screen-data) に移しても参照と `scope: ready` は変わりません。[画面データのガイド](../guide/screen-data.md)で共有する検索条件と比較できます。

### null と条件付きの供給

[完了画面](../../../examples/showcase/receipt.html)の `## Screen Data` から、[画面間の受け渡し](#ケースごとの画面間データ)で検査する項目を抜粋します。

```markdown markvspec-skip reason=requires-cross-section-context
## Screen Data

- receipt: object
  - source: Registration outcome
  - scope: Until first completion display
  - fields:
    - number: string?
    - mail: boolean
      - required when: ${model.receipt.number} != null
```

直下の項目の型に `?` を付けると明示的な `null` を許可します。`number` 自体の省略はエラーです。`required when` は同じオブジェクトの無条件に供給する兄弟項目と `null` を `!=` で比較します。`number` が `null` なら `mail` を省略でき、文字列なら必須です。供給した値は常に型検査します。

### プレビューと値の判定

宣言による値の生成はありません。既存の Action の `model:` 副作用、表示選択用の View Context、外部式の `src` と区別します。
Screen Data 表の行番号は定義行から使用行を指します。値の情報がないときは未評価です。
core の `readScreenData("完了情報.number", snapshot)` はスナップショットなしで `unknown`、項目なしで `missing`、明示した null、false、0 を含む値で `supplied` を返します。Screen Data に `optional` はありません。

<div id="entry-points-と受信検証"></div>

## Entry Points

[一覧画面](../../../examples/showcase/listing.html)では、Form Groups の後、Events の前にあたる位置に `## Entry Points` を置きます。宣言で送信は発生しません。受信項目がない画面は省略できます。

- **入口の見出し**には GET と POST だけを使えます。`### GET route` には Front Matter の `route` が必須です。パスを直接書く場合は `### GET /listing` や `### POST /search` とします。
- **重複**はメソッドと具体的なパスの組で判定します。`route: /listing` なら `### GET route` と `### GET /listing` の併記は `entry.invalid` エラーです。同じ入口内でのキーや格納先の重複もエラーです。

`params:` の各キーに次のどちらか一方を指定します。型は `string`、`integer`、`boolean` です。

- `target: ${model.検索条件.ページ番号}` は [Screen Data](#screen-data) の宣言から型を決め、受信後も参照する値を格納します。
- `type: boolean` は入口専用の値を宣言します。`${entry.restoreInput}` は初期処理で読み取れます。[初回応答の確定](#初回応答の境界)で失効します。書き込みや入口を特定できない参照は禁止です。

<div id="receiving-parameters"></div>

### 受信検証と補完

[画面データのガイド](../guide/screen-data.md)で使う `page` は、`validation: V-Page` で [Validations](./validations.md#検証対象と実行条件) の `target: ${entry.page}` に結びます。

1. 復号後に一度だけ分類します。キーなしは `on missing`、空文字または Unicode White_Space だけなら `on blank`。補完定数と明示 null は最終検査に直行します。文字列定数は二重引用符で囲みます。
2. 文字列の `trim: true` は同じ空白を両端から除去します。整数は ASCII 数字列から安全な整数へ、真偽値は true / false から変換します。`check: digits, input 0..2147483647, final 1..2147483647` の input が入力範囲です。
3. `replace:` の子 `0: 1` などは変換後に同型定数を完全一致で1回だけ置換します。連鎖は禁止です。final は最終範囲、`nullable, one of 0|1` は null または列挙した文字列を許可します。全項目成功時のみ格納します。

`input`、`final`、`one of` を同じ check に複数書くと、それぞれの段階で全条件を満たす必要があります。記述順には依存しません。既定値と置換先にも最終制約がすべて適用されます。

## 初回応答の境界

[Catalog](../../../examples/showcase/catalog.html) では主 GET の受理後、[page.load](./sections.md#events) が server 処理を始めます。初期枠を返す case の最後に `after initial display: A-Content` を書きます。起点で [`before-load+`](./sections.md#states) から loading* に移り、後続は From に loading を含めます。主応答確定後は入口値が失効します。stop、continue、navigate とは併記できません。display は不要です。

server だけ、または表示後の request だけなら境界を省略します。静的画面に Action は不要です。`evaluate` の `{"query":"","branch":"P1.allowed"}` は初回に /content を1回、P1.denied または discarded が true なら0回です。未指定の分岐は未評価です。追加応答は親の receive と display、同じ要求内での子の処理は partial.render と server が担当します。更新では再起動せず再読込で新しい初期化を始めます。

[工程の条件](#process-conditions)により、後続を起動しても要求を送らないことがあります。`when` が偽、または `skip when` が真なら要求をスキップし、条件が不明なら保留します。`evaluate` の `initialization.requests` には送信可能な要求だけを数えます。`phase` が initial でも、送信条件と送信値は表示後の時点で再評価し、元の entry や初期処理の判定キャッシュを引き継ぎません。

## ケースごとの画面間データ

[登録](../../../examples/showcase/enroll.html) → [確認](../../../examples/showcase/review.html) → [完了](../../../examples/showcase/receipt.html) をまとめて検証します。case 内の `save: completion = ${model.receipt}` は画面、Action、Process、case、公開名の組で公開します。`restore: SCR-REVIEW.A-Go.P1.accepted.completion = ${model.receipt}` は受取側に複写し、`consume` は読取後に消費、`discard` は公開パスだけを書いて破棄します。case の上から順に適用します。戻る場合の draft と失敗時の attempt は別情報です。再表示は登録処理を実行しません。

- 公開元の画面とそのパスの `save` はそれぞれ1件必要です。画面 ID が重複する、または公開が見つからないとエラーです。
- ルート型と受け取る各項目の型を一致させます。例として、送信側の `number: string?` を `string` で受ける、`mail: boolean` を `string` で受けるとエラーです。送信側の `mail` に `required when` があれば、受取側でもルート名を読み替えた同じ条件が必要です。無条件で要求するとエラーです。
- 送信側に受取項目がなければエラーです。ただし `source: external Profile contract` のような外部定義で確認できない項目は `info` です。

受け渡す値の型、明示的な null、条件付きの供給は [Screen Data](#screen-data) に宣言します。

`validate` には関係する全画面を渡します。`evaluate` の `transferCase` は `A-Go.P1.first` の形式です。前段の `transfer.handoffs` を次の snapshot の `handoffs` として渡します。永続化、期限、排他、外部仕様の保証は対象外です。

## 注意点

- action の ID は `A-*` を使います。
- click などの element event は、対象 element の `action: A-*` で接続します。
- 画面読み込みなどの lifecycle event は `## Events` に書きます。
- state 名は `## States` に書いた名前と合わせます。
- `partial` は参照した置き換え content の意味であり、`hx-*` 属性を書く指示ではありません。
- `content` は canonical な display payload ではありません。`message`、`element`、
  `partial` のいずれかで semantic に書きます。
- display payload は `message`、`element`、`partial` のいずれかで書きます。
- request の parameter は element value への参照として書くと、AI と reviewer が追いやすくなります。
- 結果分岐は `#### Pn: Process ...` 配下の `case:` として書きます。

## 関連ページ

- [Elements](elements.md)
- [Business Rules](rules.md)
- [Validations](validations.md)
- [IDs](ids.md)
- [Form Submit Flow](../../../examples/showcase/form-submit-flow.html)
