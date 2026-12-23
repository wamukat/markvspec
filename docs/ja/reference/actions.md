# 操作と分岐（Actions）

<!-- markvspec-coverage:reference.page.actions -->

ボタンの `action` や [`## Events`](./sections.md#events) から処理を呼び出し、`## Actions` に開始条件と結果を書きます。

- **何をきっかけに動くか**　要素の [`action event` の値と省略時の動作](elements.md#common-properties)、[宣言](#action-heading)と[開始状態・処理](#blocks)を確認します。初回表示は[Entry Points](#entry-points)と[追加取得](#初回応答の境界)を分けます。
- **どの階層に書くか**　[操作の直下](#操作の直下に書く項目)と[工程内](#工程に書く項目)の項目を照合します。工程直下の `result` と、分岐の下に置く `business rule`、`error code` は、[応答の受信と処理結果](#receive-and-result)で階層を確認できます。
- **要求を送るか、何を含めるか**　要求全体は[工程の条件](#process-conditions)で制御します。[HTTP 要求](#http-request)に含める項目は[送信するキーの条件](#送信するキーを条件で選ぶ)と[多段の繰り返しキー](#多段の繰り返しキー)を参照します。
- **結果をどこに反映するか**　[受信と結果](#receive-and-result)を確認し、[遷移](#navigation)、[display による部分更新](#partial-update)、[更新と代入](#update-model-and-view)、[Screen Data](#screen-data)、[画面間の受け渡し](#ケースごとの画面間データ)を選びます。

## 書ける構文

[Login](../../../examples/showcase/login-basic.html) の `E-SignInButton` は `A-SubmitLogin` を呼びます。以下は `P1` の入力検証を通過した後の抜粋です。`P2` の `sent` で応答待ちになり、次のアクションが応答を受け取ります。`receive` の下の `response` は受信元（`A-SubmitLogin.P2.response`）、`case` の下の `response` は応答条件です。`401` では `display` の `target` が表示先、`element` がエラーの内容を指定します。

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

<div id="action-heading"></div>

### 操作の宣言

操作は `### A-* Name` で宣言します。次の2例は同じ操作を宣言しています。どちらか一方だけを使います。

**マーカーなし**

```markdown markvspec-skip reason=requires-actions-context
### A-RefreshList Refresh list
```

**プレビューにマーカーを表示**するには、`### marker:A-* Name` と書きます。

```markdown markvspec-skip reason=requires-actions-context
### A1:A-RefreshList Refresh list
```

<div id="blocks"></div>

<div id="開始状態と処理の区切り"></div>

### 開始状態と処理の分岐・並列実行

`#### From` に開始できる状態を列挙し、`#### P1: Process ...` から工程を分けます。同じ操作内で `P1` を再利用するとエラーです。起点がない操作（`action.missingTrigger`）や判別できない起点（`action.invalidTrigger`）には警告が出ます。要素の `action`、[Events](./sections.md#events)、送信工程からの応答受信を確認してください。

- HTTP 送信は `request`、受けた要求内のサービス呼び出しは `server`、同期計算は例えば `sync:` の下に `- calculate()` と書きます。値のない項目の扱いは [Sync Diagnostics](./grammar.md#sync-diagnostics) を参照してください。
- `request` と `sync` を同じ工程に置くと警告が出ます。計算と送信を別の工程にしてください。
- `state` などの即時効果だけなら工程直下に書けます。実行内容、または `receive`・`result`・`case` による結果の分類と直下の効果を混ぜると警告が出ます。結果に応じた効果は該当する `case` に移してください。
- 応答を受信しない工程で `case` に `response` を置くと警告が出ます。送信済みなどの説明には `description` を使います。

<div id="case-and-otherwise"></div>

#### 結果ごとの分岐とそれ以外の処理

[Login の入力検証](../../../examples/showcase/login-basic.html)では、`invalid` は `stop` で終了し、`valid` は `continue` で次の工程に進みます。指定する場合は `case` 直下の最後に一方だけを書きます。両方を書く、`stop` の後に `state` を置く、`Effects` で囲むと警告が出ます。

個別の結果は工程の `case` に、操作全体のそれ以外の結果は `#### Otherwise` に書きます。次は操作内の抜粋です。Otherwise に `stop` や `continue` を置くと警告が出ます。

```markdown markvspec-skip reason=requires-action-heading
#### P1: Process Open settings
- case: allowed
  - navigate: SCR-SETTINGS

#### Otherwise
- state: idle
```

<div id="process-conditions"></div>

#### 工程の条件

**工程を実行するかどうかを試すには**　[CLI の評価](./cli.md#評価)では、画面の仕様書と、確認したい時点の値をまとめた別の JSON ファイルを `evaluate` に渡します。端末に出る結果を確認します。入力用の JSON を仕様書に貼り付ける必要はありません。

工程直下の `when: idle` が偽なら、`evaluate` は要求全体をスキップします。`skip when: idle` は真のときにスキップします。条件が不明なら要求は保留です。[`send when`](#送信するキーを条件で選ぶ) は偽でもそのキーだけを省きます。

<div id="parallel-and-resolve"></div>

#### 並列処理と結果の集約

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

[Parallel Initial Load](../../../examples/showcase/parallel-initial-load.html) の `group: initial-load` は通常工程で `parallel` と同じ扱いです。`Resolve` で始まる工程では `group` は `resolve` に相当します。プレビューは並列実行しません。

作例の `A-HandleInitialLoadResponse.P1` は、プロフィール（`A-InitialLoad.P1.response`）とポイント（`A-InitialLoad.P2.response`）の応答を受け取ります。両方の取得に成功すると `case: ready` で `idle` に、どちらか一方でも失敗すると `case: failed` で `initialize-error` に移ります。

<!-- markvspec-generated:reference-actions:start -->
<!-- Generated from packages/core/src/grammar-definition.ts. Edit the definition and run npm run docs:reference. -->

<div id="action-直下の-structured-item"></div>

### 操作の直下に書く項目

| 項目 | 分類 | 出力 | 診断 | 説明 |
| --- | --- | --- | --- | --- |
| `#### Data` | `canonical` | 出力対象 | - | 画面データ宣言。 |
| `#### From` | `canonical` | 出力対象 | - | 操作を開始できる状態。 |
| `#### Pn: Process` | `canonical` | 出力対象 | - | マーカー付きの工程。 |
| `#### Otherwise` | `canonical` | 出力対象 | - | どの分岐にも当てはまらない場合の結果。 |
| `Triggered` | `non-canonical` | 出力対象外 | `warning` | 操作のきっかけをまとめる旧記法。要素の `action` または `Events` を使います。 |

<div id="process-配下の-structured-item"></div>

### 工程に書く項目

表には工程直下と、その下に字下げする項目を含みます。工程直下の `result:` には、要求などの結果を一段下げて列挙します。[Login の受信元と応答条件](#receive-and-result)と[文法](grammar.md#action-grammar)も参照してください。

| 項目 | 分類 | 出力 | 診断 | 説明 |
| --- | --- | --- | --- | --- |
| `request` | `canonical` | 出力対象 | - | HTTP リクエストの内容。 |
| `receive` | `canonical` | 出力対象 | - | 外部から受け取る結果。 |
| `sync` | `canonical` | 出力対象 | - | 同期処理で行うサービス呼び出しや計算。 |
| `server` | `canonical` | 出力対象 | - | サーバー側のサービス呼び出し。HTTP メソッドとパスは `request` に書きます。 |
| `response` | `canonical` | 出力対象 | - | `receive` の下で受信元を、`case` の下で応答条件を指定します。 |
| `validation` | `canonical` | 出力対象 | - | `receive` の下に `V-LoginForm.result` などの検証結果を書きます。 |
| `when` | `canonical` | 出力対象 | - | 工程を実行する条件。 |
| `skip when` | `canonical` | 出力対象 | - | 工程を飛ばす条件。 |
| `parallel` | `canonical` | 出力対象 | - | 並列に実行する工程のグループ。 |
| `resolve` | `canonical` | 出力対象 | - | 並列処理の結果を集約するグループ。 |
| `case` | `canonical` | 出力対象 | - | 工程の結果による分岐。 |
| `state` | `canonical` | 出力対象 | - | 直ちに切り替える状態。 |
| `navigate` | `canonical` | 出力対象 | - | 直ちに移動する画面。 |
| `display` | `canonical` | 出力対象 | - | 表示先と表示する内容。 |
| `update` | `canonical` | 出力対象 | - | 部分更新の内容。 |
| `model` | `canonical` | 出力対象 | - | 画面データの変更。 |
| `view` | `canonical` | 出力対象 | - | 表示用の値の変更。 |
| `stop` | `canonical` | 出力対象 | - | `case` の最後に置き、処理を止めます。 |
| `save` | `canonical` | 出力対象 | - | ケース別データ受渡し。 |
| `restore` | `canonical` | 出力対象 | - | ケース別データ受渡し。 |
| `consume` | `canonical` | 出力対象 | - | ケース別データ受渡し。 |
| `discard` | `canonical` | 出力対象 | - | ケース別データ受渡し。 |
| `send when` | `canonical` | 出力対象 | - | `request` → `params` → 送信項目の下に一つだけ置きます。 |
| `after initial display` | `canonical` | 出力対象 | - | 初回表示を決める `case` の最後に置き、表示後に一度だけ後続を起動します。 |
| `continue` | `canonical` | 出力対象 | - | `case` の最後に置き、次の工程に進みます。 |
| `Effects` | `non-canonical` | 出力対象外 | `warning` | 処理の結果をまとめる旧記法。 |
| `input` | `non-canonical` | 出力対象外 | `warning` | 工程の項目をまとめる旧記法。 |
| `inputs` | `non-canonical` | 出力対象外 | `warning` | 工程の項目をまとめる旧記法。 |
| `condition` | `non-canonical` | 出力対象外 | `warning` | 工程の項目をまとめる旧記法。 |
| `conditions` | `non-canonical` | 出力対象外 | `warning` | 工程の項目をまとめる旧記法。 |
| `cases` | `non-canonical` | 出力対象外 | `warning` | 工程の項目をまとめる旧記法。 |
<!-- markvspec-generated:reference-actions:end -->

同じ工程の直下に `case` と `state` などの効果を並べると警告が出ます。[結果ごとに分岐する工程](#blocks)では、効果を該当する `case` の下に書きます。

<div id="http-request"></div>

### HTTP 要求

HTTP 要求は `#### Pn: Process ...` の `request:` にまとめ、メソッド、パス、送信するパラメーターを書きます。サーバー側のサービス呼び出しなど、HTTP 要求以外の処理を記述するときだけ `server:` を使います。

この例の `${route.userId}` は、画面の先頭メタデータに `route: /users/:userId` があることを前提とします。

```markdown markvspec-skip reason=requires-action-heading
#### P1: Process Load profile
- request:
  - method: GET
  - path: /profile
  - params:
    - userId: ${route.userId}
```

<div id="条件付き送信"></div>

#### 送信するキーを条件で選ぶ

`request.params` の項目直下に `send when` を一つ置き、そのキーを含める条件を指定します。要求全体を送るかどうかは[工程の条件](#process-conditions)で指定します。

[Preferences](../../../examples/showcase/preferences.html) の `A-Save.P1` では、行ごとに ID と名前を送り、選択した行だけにフラグを付けます。

```markdown
- interestList[].attrId: E-Id.value
- interestList[].attrName: E-Name.value
- interestList[].interestFlg: "1"
  - send when: E-InterestCheckbox.checked
```

[原文の保存と実行手順](../manual/response.md#全行の-id-と名前に選択行だけフラグを加える)に沿って `preferences.vspec.md` を用意します。次の JSON を `rows.json` として保存し、`markvspec evaluate preferences.vspec.md rows.json` を実行します。

`requests` の `A-Save.P1` では `attrId` は `0`、`attrName` は空文字で `send` になり、`interestFlg` だけが `omitted` になります。`checked` を `true` にするとフラグも値 `"1"` で送信候補に入ります。

```json
{
  "rows": {
    "interestList": [
      {"E-Id":{"value":0},"E-Name":{"value":""},"E-InterestCheckbox":{"checked":false}}
    ]
  }
}
```

`src` の `${data.interestList[].項目}` で行の対応を決めます。式の実行はしません。単独の部品の値は `elements` に渡します。

- 条件が偽なら値を読まずにそのキーだけを省きます。[Catalog](../../../examples/showcase/catalog.html) の `A-Content.P1` では `usageStatus` に `send when: ${model.検索条件.利用状態} != null` を付け、値が `null` の場合に送信対象から外します。
- 条件がないか真なら、文字列、整数、真偽値をそのまま使います。未供給、未確定、条件の型違い、通信時の表現が決まらない `null` は要求を保留します。`requests` は各工程の試算で、実行経路や通信を表しません。

`send when: E-InterestCheckbox.checked AND true` のような複合条件でも全参照の宣言と行の対応を検査し、評価時は同じ行の必要な値だけを読みます。

サービス呼び出しで引数に `null` を渡せるか、サービスから先の通信で値を省くかは、それぞれの呼び出し先の仕様で確認してください。

#### 多段の繰り返しキー

[質問と選択肢の例](../../../examples/showcase/question-options.html) のように、`request.params` では `名前[].` を何段でも重ね、末尾に項目名を書けます。例えば `questions[].id` は質問ごと、`questions[].options[].id` はその質問の選択肢ごとの ID です。同じ工程でキーを重複させたり、同じ配列に `[]` と `[0]` などの明示添字を混在させたりするとエラーになります。

`validate` は値と `send when` が参照する部品の `src` を親から順に照合します。`questions[].options[].selected` の条件に使う Checkbox は、例えば `${data.questions[].options[].selected}` を参照します。`questions[].choices[]` の部品は別の行に属します。

`evaluate` の `rows` で添字を展開できるのは一段までです。実行対象の多段キーは定数でも元の形で残り、理由付きの `blocked` となります。要求の `ready` は `false` です。外側の行だけを渡しても部分的には展開しません。工程自体をスキップした場合は `skipped` です。

<div id="receive-and-result"></div>

### 応答の受信と処理結果

[Login の送信と応答](../../../examples/showcase/login-basic.html)では、入力検証と HTTP 応答で受信元が変わります。

| 置き場所 | Login での意味 |
| --- | --- |
| P1 の `receive` 配下の `validation: V-LoginForm.result` | 入力検証の判定。`invalid` なら送信を止める |
| P2 直下の `result:` | 工程が生む結果の説明。子の `- login submission request` は要求を表す |
| 応答処理の `receive` 配下の `response: A-SubmitLogin.P2.response` | 送信した操作と工程の参照。操作が未定義、または `P9` など存在しない工程を指定するとエラー |
| 同じ工程の `case` 配下の `response: 401 invalid credentials` | 受け取った応答の分類 |

`result:` を `case: sent` の下に入れると警告が出ます。送信した要求の説明は `request:` と同じ深さに `result:` を置いて書き、分岐自体の説明には `description:` を使います。

検証の判定を読むときは `.result` を付けます。工程直下に `validation: V-LoginForm` と書くと警告、`validation: V-Missing.result` のように未定義の ID を書くとエラーです。下のように `receive` の下に書くと、現行の検証器はこの2つを診断しません。[検証の定義](./validations.md)と ID を照合してください。

```markdown markvspec-skip reason=requires-actions-context
#### P1: Process Check validation
- receive:
  - validation: V-LoginForm.result
```

登録時の `409` では `case: business-rule-violation` の下に [`business rule`](./rules.md#action-result-cases) と [`error code`](./rules.md#error-codes) を書きます。`business rule` を `receive` や `result` に入れると警告が出ます。

<div id="navigation"></div>

### 画面遷移

`state: idle` は同じ画面の状態を変えます。別画面へ進むときは `navigate: SCR-HOME`、パスで指定するなら [Catalog](../../../examples/showcase/catalog.html) の `navigate: /signin` のように書きます。

[シナリオ](sections.md#preview-scenarios)の `cases` は `A-HandleSubmitResponse.P1.business-rule-violation` のように処理結果を参照します。この参照から `navigate` の値を説明文に展開する記法はありません。

遷移の引数は同じ `case` の `params` に書きます。下の例で `E-Missing.value` を指定し、その要素がなければ参照元のエラーです。要求に送る値は [`request.params`](#http-request)、画面をまたいで保存しておく値は[画面間の受け渡し](#ケースごとの画面間データ)を使います。

```markdown markvspec-skip reason=requires-actions-context
- case: selected
  - navigate: SCR-DETAIL
  - params:
    - id: E-Id.value
```

[プロジェクト集計](../manual/project.md)では `export project-summary` の Transitions の Navigate に原文、Target に照合結果が出ます。

1. 画面 ID は直接指定できます。URL は先頭の `/` が1つのパスだけを `route` と照合します。絶対 URL や `//host/path` は外部扱いです。
2. 両方からクエリとフラグメントを除き、大小文字と末尾の `/` を区別して完全一致で比較します。`/account/settings?tab=name#test` は `/account/settings` に一致します。`/account/settings/` や `/Account/settings` は一致せず、`/members/42` も `/members/:memberId` に一致しません。
3. 一致が1件ならその画面を、0件または複数なら外部（`external`）を示します。複数なら Diagnostics の警告に並ぶ候補から意図した ID を選び、`navigate` に指定してください。

<div id="partial-update"></div>

<div id="部分更新"></div>

### display による部分更新の対象と表示内容

`display.target` に表示用パネル `P-*` や FormGroup `F-*` を指定するとエラーです。対象領域に `L-*` を付けます。ボタンの `E-SignInButton.error` など入力部品以外の `.error` は警告です。部分画面を埋め込むときの親子の状態対応は [Partial Host](./layout.md#partial-host) を参照してください。

画面の一部を更新するときは、結果ごとの `case:` に `display` を置きます。実装に使うフレームワークにかかわらず、利用者に何が見えるかを書きます。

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

`display` の各項目は次のように使い分けます。

- `target`: 更新するレイアウトや要素の ID。入力欄のエラーは `E-EmailInput.error` のように指定します。
- `message`: `V-*.messages` または `R-*.messages` への参照。本文を直接書くと警告が出ます。[入力エラーの例](../manual/checks.md)も参照してください。
- `element`: 表示する既存の要素またはレイアウトの ID（`E-*` または `L-*`）。
- `partial` は、指定した領域を部分画面で置き換えるときに使います。部分画面の文書 ID（`PRT-*`）を指定します。
- `content` は診断のために認識されますが、表示内容の指定には使えません。本文を直接書かずに、`message:` でメッセージ、`element:` で `E-*` または `L-*`、`partial:` で `PRT-*` を参照します。
- `mode` は `display` の子には指定できません。[部分更新の例](../manual/response.md#画面の一部を更新する)では、`target` と `partial` を指定しています。

`display` に HTML、CSS セレクター、フレームワーク固有の属性は書きません。MarkVSpec の ID とメッセージへの参照で、利用者に見える内容を指定します。

<div id="update-model-and-view"></div>

### 更新先とモデル・表示への代入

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

`update:` の後ろは空け、更新先や断片名は一段下の箇条書きにします。工程の直下でも `case:` の中でも、`- update: L-MessageArea` のように同じ行に書いた値は更新先として使われません。

HTML の処理詳細には `update L-MessageArea`、`mode replace`、`fragment notice` が並びます。`replace` 以外のモードは警告です。`model` と `view` はそれぞれ対応する名前空間への代入を記述します。プレビューで断片を取得したり、代入を実行して値を変えたりはしません。

<div id="小さな例"></div>

<div id="画面遷移と送信前の入力検証による分岐の例"></div>

## 画面遷移の例と、送信前の入力検証で分岐する例

```markdown markvspec-skip reason=requires-state-action-definitions
### A-OpenSettings Open settings

#### P1: Process Navigate to settings
- navigate: SCR-SETTINGS
```

この例は設定画面へ直接移動します。次は別の操作で、入力に誤りがあると送信を止める例です。

**分岐を探す。** 英語の [Form Submit Flow](../../../examples/showcase/form-submit-flow.html) の処理詳細で `A-SubmitRequest` の `P1 Check validation` を探します。`- case: invalid` に対応する `invalid` には、`E-EmailInput.error` に `V-SubmitRequest.messages` を表示して処理を止める指定があります。`valid` では次の処理に進みます。

![P1 の invalid は stop process、valid は continue process](../../assets/walkthrough/ref-invalid.png)

<div id="画面データの宣言"></div>

## Screen Data

操作間で共有する値は、Actions の後の `## Screen Data` に宣言します。特定の操作に関わる値は [Action Data](#action-data) にも置けます。どちらも次の規則に従います。

- ルート名は文書内で一意です。型は `string`、`integer`、`boolean`、`object` です。供給元の `source` と利用範囲の `scope` は必須の説明です。
- `object` の `fields` には画面で使う直下の項目だけを宣言します。外部の定義を参照するときは `source: external Profile contract` のように書きます。内包する識別子は再宣言不要です。画面間で公開元の構造を確認できない外部項目の診断は `info` です。
- 二重宣言、未宣言の `${model.顧客}`、未知の子項目 `${model.登録入力.typo}` はエラーです。テンプレートや部分画面の同名宣言は使えません。

操作で値を更新するには、[整数 `count` に 1 を代入する例](#update-model-and-view)のように `model` を使います。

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

`request.params` の `email: ${model.登録入力.mailAddressPc}` は文字列を読みます。`scope: ready` はこの値を使う範囲の説明です。参照の検査では文書内の宣言と照合します。`scope` を指定しても、別の操作からの参照は制限されません。

箇条書きを [Screen Data](#screen-data) に移しても参照と `scope: ready` は変わりません。[初回表示の実習](../manual/load.md)で共有する検索条件と比較できます。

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

<div id="プレビューと値の判定"></div>

### 画面データの未指定と null を見分ける

宣言による値の生成はありません。操作の `model:` による更新、表示選択用の View Context、外部式の `src` と区別します。
Screen Data 表の行番号は定義行から使用行を指します。値の情報がないときは未評価です。
値の有無を調べるときは次の違いに注意してください。Screen Data に `optional` はありません。

| 確認できた内容 | `receipt.number` の扱い |
| --- | --- |
| 入力データ全体が不明 | 値があるかどうか未確定（`unknown`） |
| `receipt` が空のオブジェクト | 項目の指定漏れ（`missing`）。`string?` でも不可 |
| `receipt` に `"number": null` がある | 値を明示済み（`supplied`）。`string?` なら許可 |

真偽値の `false`、整数の `0` も、その型の項目に指定してあれば値があります。

<div id="entry-points-と受信検証"></div>

## Entry Points

[入口の定義](sections.md#entry-points)で、操作から参照できる期間を決めます。[一覧画面](../../../examples/showcase/listing.html)の `page` は `target: ${model.検索条件.ページ番号}` に保存するので表示後も読めます。一方、`type: boolean` だけで型を決めた `${entry.restoreInput}` は、[初回応答の確定](#初回応答の境界)後の工程では使えません。

<div id="receiving-parameters"></div>

### 受信検証と補完

[初回表示の実習](../manual/load.md)で使う `page` は、`validation: V-Page` で [受信値の検証](./validations.md#entry-checks)の `target: ${entry.page}` に結びます。

受信検証に合格した値だけを使います。省略と空欄の区別、変換や置換の順序は[受信値の検査と補完](validations.md#entry-checks)を参照してください。

<div id="初回応答の境界"></div>

## 初回の受信値を使える期間

初回入力の期限は、入力から計算した業務判断にも及びます。`evaluate` に `"phase":"initial"` を渡し、判断そのものが真になっても、初回表示後の要求パラメーターでその判断を参照すると `Expired entry` になります。後から使う値は入口の `target` で画面データに保存します。

[Catalog](../../../examples/showcase/catalog.html) では主 GET の受理後、[page.load](./sections.md#events) がサーバー側の処理を始めます。初期画面の枠を返す `case` の最後に `after initial display: A-Content` を書きます。起点で [`before-load+`](./sections.md#states) から `loading*` に移り、後続の操作の `From` に `loading` を含めます。主応答確定後は入口値が失効します。`stop`、`continue`、`navigate` とは併記できません。`display` は不要です。

サーバー側の処理だけ、または表示後の要求だけなら境界を省略します。静的画面に操作の宣言は不要です。

`evaluate` の `{"query":"","branch":"P1.allowed"}` は初回に `/content` への要求を1回と数えます。`P1.denied` または `discarded` が `true` なら0回です。未指定の分岐は未評価です。

[工程の条件](#process-conditions)により、後続を起動しても要求を送らないことがあります。`when` が偽、または `skip when` が真なら要求をスキップし、条件が不明なら保留します。`evaluate` の `initialization.requests` には送信可能な要求だけを数えます。`phase` が `initial` でも、送信条件と送信値は表示後の時点で再評価し、元の入口の値や初期処理で保存した判定結果を引き継ぎません。

## ケースごとの画面間データ

[登録](../../../examples/showcase/enroll.html) → [確認](../../../examples/showcase/review.html) → [完了](../../../examples/showcase/receipt.html) の[原文を同じフォルダーに保存](../manual/handoff.md)し、[3画面をまとめて検証](../manual/handoff.md#3画面の項目を照合する)します。

`case` 内の `save: completion = ${model.receipt}` は画面、操作、工程、結果、公開名の組で公開します。`restore: SCR-REVIEW.A-Go.P1.accepted.completion = ${model.receipt}` は受取側に複写し、`consume` は読取後に消費、`discard` は公開パスだけを書いて破棄します。`case` の上から順に適用します。戻る場合の `draft` と失敗時の `attempt` は別情報です。再表示は登録処理を実行しません。

- 公開元の画面とそのパスの `save` はそれぞれ1件必要です。画面 ID が重複する、または公開が見つからないとエラーです。
- ルート型と受け取る各項目の型を一致させます。例として、送信側の `number: string?` を `string` で受ける、`mail: boolean` を `string` で受けるとエラーです。送信側の `mail` に `required when` があれば、受取側でもルート名を読み替えた同じ条件が必要です。無条件で要求するとエラーです。
- 送信側に受取項目がなければエラーです。ただし `source: external Profile contract` のような外部定義で確認できない項目は `info` です。

受け渡す値の型、明示的な null、条件付きの供給は [Screen Data](#screen-data) に宣言します。

`validate` には関係する全画面を渡します。`evaluate` の `transferCase` は `A-Go.P1.first` の形式です。前段の `transfer.handoffs` を次のスナップショットの `handoffs` として渡します。永続化、期限、排他、外部仕様の保証は対象外です。

<div id="注意点"></div>

## 操作の呼び出し元と分岐に書ける表示内容

- 操作の ID は `A-*` を使います。
- クリックなど、要素を起点とする操作は、その要素の `action: A-*` で指定します。
- 画面読み込みなどのイベントは `## Events` に書きます。
- 状態名は `## States` に書いた名前と合わせます。
- `partial` は置き換えに使う部分画面を指定します。`hx-*` 属性を指定するものではありません。
- `display` の表示内容は `message`、`element`、`partial` のいずれかで指定します。`content` は使えません。
- 要求のパラメーターに要素の値への参照を書くと、レビューする人や AI が値の出所を追いやすくなります。
- 結果分岐は `#### Pn: Process ...` 配下の `case:` として書きます。

## 関連ページ

- [Elements](elements.md)
- [Business Rules](rules.md)
- [Validations](validations.md)
- [IDs](ids.md)
- [Form Submit Flow](../../../examples/showcase/form-submit-flow.html)
