# 操作と分岐（Actions）

<!-- markvspec-coverage:reference.page.actions -->

ボタンの `action` や [`## Events`](./sections.md#events) から処理を呼び出し、`## Actions` に開始条件と結果を書きます。

- **何をきっかけに動くか**　要素の [`action event` の値と省略時の動作](elements.md#common-properties)、[宣言](#action-heading)と[開始状態・処理](#blocks)を確認します。初回表示は[Entry Points](#entry-points)と[追加取得](#初回応答の境界)を分けます。
- **どの階層に書くか**　[操作の直下](#操作の直下に書く項目)と[工程内](#工程に書く項目)の項目を照合します。工程直下の `result` と、分岐の下に置く `business rule`、`error code` は、[応答の受信と処理結果](#receive-and-result)で階層を確認できます。
- **要求を送るか、何を含めるか**　要求全体は[工程の条件](#process-conditions)で制御します。[HTTP 要求](#http-request)は[競合する要求](#request-supersession)、[送信するキーの条件](#送信するキーを条件で選ぶ)、[多段の繰り返しキー](#多段の繰り返しキー)を参照してください。
- **欄ごとに検査順を決める**　[最初の違反まで検査する指定](#field-validation-order)を確認します。
- **失敗の原因をたどる**　[判定する工程と受信分岐](#rule-check)で、同じ失敗表示に複数の原因があるときの書き方を確認します。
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

要求全体に条件を付けるには、工程の直下に `when` または `skip when` を書きます。`when: idle` が偽のとき、または `skip when: idle` が真のときは、要求全体を省きます。[`send when`](#送信するキーを条件で選ぶ) が偽のときに省くのは、そのキーだけです。

<details>
<summary>工程の条件で要求を送るか CLI で確かめる</summary>

[`evaluate`](./cli.md#評価) に画面の仕様書と、確認したい時点の値をまとめた別の JSON ファイルを渡します。入力用の JSON は仕様書に貼り付けません。端末に出る結果で、工程の条件が不明な場合は要求が保留になることを確認できます。

</details>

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

表には工程直下と、その下に字下げする項目を含みます。工程直下の `result:` には、要求などの結果を一段下げて列挙します。[Login の受信元と応答条件](#receive-and-result)、[欄ごとの検査順](#field-validation-order)、[文法](grammar.md#action-grammar)も参照してください。

| 項目 | 分類 | 出力 | 診断 | 説明 |
| --- | --- | --- | --- | --- |
| `request` | `canonical` | 出力対象 | - | HTTP リクエストの内容。 |
| `supersede requests in` | `canonical` | 出力対象 | - | 先行要求を中止する範囲の Layout ID。指定する場合は `request` の直下に1回だけ書きます。 |
| `receive` | `canonical` | 出力対象 | - | 外部から受け取る結果。 |
| `sync` | `canonical` | 出力対象 | - | 同期処理で行うサービス呼び出しや計算。 |
| `server` | `canonical` | 出力対象 | - | サーバー側のサービス呼び出し。HTTP メソッドとパスは `request` に書きます。 |
| `response` | `canonical` | 出力対象 | - | `receive` の下で受信元を、`case` の下で応答条件を指定します。 |
| `validation` | `canonical` | 出力対象 | - | `receive` の下に `V-LoginForm.result` などの検証結果を書きます。 |
| `validations for field` | `canonical` | 出力対象 | - | 工程直下で独立した検査リストを持つ入力要素 ID（E-*）。同じ工程で各欄を1回指定できます。 |
| `when` | `canonical` | 出力対象 | - | 工程を実行する条件。 |
| `skip when` | `canonical` | 出力対象 | - | 工程を飛ばす条件。 |
| `row from` | `canonical` | 出力対象 | - | 反復 Layout に配置した発火元の要素 ID（E-*）を1件指定します。押した行を使う工程の直下に書きます。 |
| `check` | `canonical` | 出力対象 | - | 工程直下または case 内で同一文書の Business Rule を参照します。 |
| `parallel` | `canonical` | 出力対象 | - | 並列に実行する工程のグループ。 |
| `resolve` | `canonical` | 出力対象 | - | 並列処理の結果を集約するグループ。 |
| `case` | `canonical` | 出力対象 | - | 工程の結果による分岐。 |
| `includes violation` | `canonical` | 出力対象 | - | 受信側の case に至り得る原因の一つとして Business Rule の違反を参照します。 |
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

#### 入力欄ごとの検査に書く項目

| 項目 | 分類 | 出力 | 診断 | 説明 |
| --- | --- | --- | --- | --- |
| `first violation` | `canonical` | 出力対象 | - | 同一文書の検査 ID（V-*）を順に並べる、値なしの項目。最初の違反でその欄の検査を打ち切ります。 |

#### 表示に書く項目

| 項目 | 分類 | 出力 | 診断 | 説明 |
| --- | --- | --- | --- | --- |
| `target` | `canonical` | 出力対象 | - | 表示先の要素、項目エラー、または領域を指定します。 |
| `element` | `canonical` | 出力対象 | - | 表示する要素の ID。 |
| `message` | `canonical` | 出力対象 | - | 検証に定義した文言は `V-*.messages`、業務ルールに定義した文言は `R-*.messages` で参照します。文言を直接書くと警告が出て、`--fail-on-warnings` を指定した検証は失敗します。 |
| `partial` | `canonical` | 出力対象 | - | 表示する部分仕様の ID。 |
| `match by` | `canonical` | 出力対象 | - | [反復行を照合する属性名](#match-by)。`message` には `V-*.messages` を指定します。 |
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

<div id="request-supersession"></div>

**競合する要求と応答の扱い**

同じ一覧への新しい要求で先行通信を中止するには、`supersede requests in: L-ListRegion` を使います。`request` の直下に置き、`method`、`path`、`params` と字下げをそろえます。下の抜粋では、絞り込みと再読み込みが競合します。初回取得は同じ URL を使いますが、この項目を省略しているため独立します。

競合範囲を指定する工程には、`request:` ブロックを1つだけ置けます。1件の要求のメソッド、パス、引数は同じブロックにまとめます。別々の要求は `Process` を分け、受信側の `receive.response` を対応する送信工程に合わせます。

<details>
<summary>CLI で画面設計書を出力するときの要求ブロックの制限</summary>

`--format handoff` では、競合範囲を省略した場合も送信工程ごとに `request:` ブロックを1つにします。

</details>

```markdown markvspec-skip reason=requires-cross-section-context
### A-Filter 絞り込む
#### P1: Process 絞り込んだ一覧を要求
- request:
  - method: GET
  - path: /items
  - supersede requests in: L-ListRegion
  - params:
    - category: "books"

### A-Reload 再読み込み
#### P1: Process 最新の一覧を要求
- request:
  - method: GET
  - path: /items
  - supersede requests in: L-ListRegion

### A-HandleListResponse 一覧の応答を反映
#### P1: Process 応答を読む
- receive:
  - response: A-Filter.P1.response
  - response: A-Reload.P1.response
  - response: A-InitialLoad.P1.response
```

受信工程では、各 `receive.response` から送信元の操作と工程をたどり、同じ Layout を指定した要求だけを同じ範囲にまとめます。別の操作に加え、同じ工程からの繰り返し送信も対象です。画面が異なる場合や、同じ部分画面の別の配置では、同じ ID でも独立します。共通枠で定義した要求は共通枠内の Layout を参照し、画面側で同じ Layout ID を使う要求とは独立します。Layout の外側のボタンからでも参加でき、内側からの要求でも指定を省略すれば独立します。要求先 URL、操作元の位置、待機表示の範囲、受信工程、`display.target` や `update.target` の一致から競合は決まりません。

アプリが同じ範囲で新しい要求を送り始めた時点で、先行通信を中止します。先行要求の成功・失敗・中止通知がそれ以降に届いたら、HTTP 応答を分類する前に除外します。入力検証などで送信前に止まった場合は、先行要求が有効です。たとえば絞り込みの後に再読み込みを送った場合、反映するのは再読み込みの結果だけです。再読み込みが失敗しても、先に送った絞り込みの成功は採用しません。古い通知は、後続の待機中でも反映後でも、表示、状態、待機表示、URL、履歴、スクロール位置を変えません。最後の要求の結果を反映した時点で待機を解除します。反映済みの表示やサーバー処理は巻き戻しません。

再操作の可否は [From と操作要素](#blocks)、待機中に残す表示は States と Layout、反映先と反映後の処理は受信分岐に書きます。MarkVSpec は指定を検証し、競合範囲と送受信工程の対応を表示します。通信、取り消し、応答の順序制御はアプリが実装します。

指定は任意で、1件の要求につき定義済みの Layout ID を1件書けます。書き方の誤りと診断は[アクションの文法](./grammar.md#action-grammar)を参照してください。`request.params` 内の同名キーは HTTP パラメーターとして扱い、競合範囲を指定しません。

<div id="条件付き送信"></div>

#### 送信するキーを条件で選ぶ

**画面仕様書の記法**

`request.params` の項目直下に `send when` を一つ置き、そのキーを含める条件を指定します。要求全体を送るかどうかは[工程の条件](#process-conditions)で指定します。

[Preferences](../../../examples/showcase/preferences.html) の `A-Save.P1` では、行ごとに ID と名前を送り、選択した行だけにフラグを付けます。

```markdown
- interestList[].attrId: E-Id.value
- interestList[].attrName: E-Name.value
- interestList[].interestFlg: "1"
  - send when: E-InterestCheckbox.checked
```

条件が偽なら、値を読まずにそのキーだけを省きます。[Catalog](../../../examples/showcase/catalog.html) の `A-Content.P1` では `usageStatus` に `send when: ${model.検索条件.利用状態} != null` を付け、値が `null` の場合に送信対象から外します。

条件が参照する繰り返し行は、部品の `src` に書いた `${data.interestList[].項目}` の形で特定します。`send when: E-InterestCheckbox.checked AND true` のような複合条件でも、すべての参照先の宣言と行の対応を検査します。

サービス呼び出しで引数に `null` を渡せるか、サービスから先の通信で値を省くかは、それぞれの呼び出し先の仕様で確認してください。

<details>
<summary>条件によって送るキーを CLI で試算する</summary>

[原文の保存と実行手順](../manual/response.md#全行の-id-と名前に選択行だけフラグを加える)に沿って `preferences.vspec.md` を用意します。次の JSON を `rows.json` として保存し、`markvspec evaluate preferences.vspec.md rows.json` を実行します。

```json
{
  "rows": {
    "interestList": [
      {"E-Id":{"value":0},"E-Name":{"value":""},"E-InterestCheckbox":{"checked":false}}
    ]
  }
}
```

`requests` の `A-Save.P1` では `attrId` は `0`、`attrName` は空文字で `send` になり、`interestFlg` だけが `omitted` になります。`checked` を `true` にするとフラグも値 `"1"` で送信候補に入ります。

単独の部品の値は `elements` に渡します。行の対応付けでは外部の式を実行せず、複合条件の評価では同じ行の必要な値だけを読みます。

条件がないか真なら、文字列、整数、真偽値をそのまま使います。未供給、未確定、条件の型違い、通信時の表現が決まらない `null` は要求を保留します。`requests` は各工程の試算で、実行経路や通信を表しません。

</details>

#### 多段の繰り返しキー

[質問と選択肢の例](../../../examples/showcase/question-options.html) のように、`request.params` では `名前[].` を何段でも重ね、末尾に項目名を書けます。例えば `questions[].id` は質問ごと、`questions[].options[].id` はその質問の選択肢ごとの ID です。同じ工程でキーを重複させたり、同じ配列に `[]` と `[0]` などの明示添字を混在させたりするとエラーになります。

`validate` は値と `send when` が参照する部品の `src` を親から順に照合します。`questions[].options[].selected` の条件に使う Checkbox は、例えば `${data.questions[].options[].selected}` を参照します。`questions[].choices[]` の部品は別の行に属します。

<details>
<summary>多段の繰り返しキーを CLI で試算する</summary>

`evaluate` の `rows` で添字を展開できるのは一段までです。実行対象の多段キーは定数でも元の形で残り、理由付きの `blocked` となります。要求の `ready` は `false` です。外側の行だけを渡しても部分的には展開しません。工程自体をスキップした場合は `skipped` です。

</details>

<div id="repeated-request-sources"></div>

#### 送信する欄を所属する配列に結び付ける

`L-Question` の反復元が `${data.questionList}` なら、回答欄をその Items 内に配置し、`request.params` に `questionList[].chosenOptionIds: E-Answer.value` と書きます。

MarkVSpec は合成後の配置から欄の反復元を照合します。配列名や明示した `src` が矛盾する場合、同じ表示幅で配置が複数ある場合、反復元を特定できない場合は診断を確認します。対応する `${data.配列名}` を使うか、参照で照合できない対応は送信項目の値に文章で書きます。

[質問票の回答の復元](../../../examples/08-contracts/repeated-question-errors-ja.vspec.md)では、次の項目を送信します。

- **選んだ候補の ID**　同じ「体育館」と表示される2件を選ぶと、同じ質問の `chosenOptionIds` に `C1` と `C2` の2件を送ります。選択をすべて解除すると、その項目を省きます。空文字の ID の候補を選ぶと、空文字を1件送ります。
- **全候補の ID と表示名**　`questionList[].answerOptions[].answerId` と `questionList[].answerOptions[].answerContent` を使い、その質問の全候補を未選択のものも含めて送ります。
- **興味項目**　別の `interestList[]` では、チェックしなかった行も `attrId` と `attrName` を送ります。`send when: E-InterestCheckbox.checked` を指定するのは `interestList[].interestFlg` だけです。チェックした行だけで、このフラグの値 `"1"` を送ります。

`chosenOptionIds` に複数の値を送る場合も、各送信キーは1回だけ宣言します。同じ配列では固定添字と `[]` を混ぜません。送信キーの添字は送信時の順番を表します。

[再取得後のエラーの照合](#match-by)には `match by: questionId` で質問 ID を使います。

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

<div id="row-from"></div>

### 押した行から遷移の引数を取る

選んだ行を使う工程の直下に `row from: E-DetailLink` と書きます。その要素がこの操作を開始し、[反復 Layout 内に実際に配置](layout.md#row-placement)されている必要があります。`From` には、操作を開始できる画面の状態を書きます。

```markdown markvspec-skip reason=requires-actions-context
#### P1: Process メッセージの詳細を開く
- row from: E-DetailLink
- case: selected
  - navigate: /messages/{messageNo}
  - params:
    - messageNo: ${row.messageNo}
  - stop
```

クリックや Enter で操作を開始した時点の行を使います。その後の応答で一覧が入れ替わっても、この工程では押した行のままです。分岐の引数では `${row.messageNo}` のように行の属性を参照できます。参照できるのはこの工程内です。後工程、応答を受ける操作、遷移先の画面では、それぞれの受け渡しを指定します。`navigate` の波括弧は設計上の URL に値を置く位置を示します。プレビューと出力では、遷移先と引数を照合できます。外部 URL を別タブで開く場合などの判断は分岐の説明に書きます。

[メッセージ一覧](../../../examples/showcase/message-row-navigation-ja.html)のモバイル表示で、同名の「お問い合わせ」の2件目を `/messages/MSG02` まで追えます。デスクトップの Table ではリンクの列を文章で説明しています。[お知らせ一覧](../../../examples/showcase/notice-row-navigation-ja.html)では、表示名が同じでも、ID 7 の行は `/demo/bulletins/view?7` を同じタブで開き、ID 8 の行は正規化した外部 URL を別タブで開いて一覧の状態を保ちます。`A3.P1` の詳細で発火元、反復 Layout、分岐を照合してください。

<div id="field-validation-order"></div>

### 入力欄ごとに最初の違反まで検査する

現在のパスワードと新しいパスワードを検査し、両欄の違反をそれぞれ報告する場合は、工程の直下に `validations for field:` を欄ごとに書きます。値は入力できる要素の ID（例 `E-CurrentPassword`）です。その下に値を付けずに `first violation:` を1つ書き、同じファイルに定義した検証 ID を1行1件で並べます。異なる検証節の ID を同じ列に含められます。

```markdown markvspec-skip reason=requires-actions-context
#### P2: Process 受信した入力を検査する
- validations for field: E-CurrentPassword
  - first violation:
    - V-CurrentRequired
- validations for field: E-NewPassword
  - first violation:
    - V-NewRequired
    - V-PasswordsDiffer
    - V-NewFormat
- case: invalid
  - description: 違反した各欄に対応するエラーを表示する。
  - stop
- case: valid
  - continue
```

新しいパスワードが空なら、その欄では `V-NewRequired` の後の比較や形式検査を省きます。現在のパスワードが空かどうかも独立して確かめます。両欄で違反した場合は同じエラーコードでも欄ごとに保持します。欄の記載順は、欄どうしの実行順や並列処理を指定しません。各欄の優先順は参照を並べた順です。検証定義の章順、表示番号、文言の有無では変わりません。

`validations for field` は違反が属する欄です。比較する値は検証の `inputs`、検査対象は検証の `target`、エラーを出す場所は分岐の `display.target` で指定します。検査場所は各検証の [`run`](validations.md#validation-run) で指定します。どの分岐に入り、何を表示し、続けるかは `case:` に書きます。検査の列から分岐・表示・処理停止を推定したり、文言を自動で引き継いだりすることはありません。

同じ工程で欄を重複させたり、同じ列で検証 ID を繰り返したりするとエラーです。送信名、表示専用要素、`F-*`、`L-*` は欄に使えません。列には `V5` などの表示番号や `R-*` を使わず、定義済みの `V-*` を1件以上指定します。業務判断を共有する順序は [Business Rules の `first violation`](rules.md#first-violation) で定義します。

[ログインの作例](../../../examples/08-contracts/sign-in-checks-ja.vspec.md)と[架空のパスワード変更の作例](../../../examples/08-contracts/password-change-checks-ja.vspec.md)では、VS Code の工程詳細から各検証に、その詳細から参照元の操作・工程・欄・順番に戻れます。HTML と印刷用の設計書でも、分岐と候補コードを照合できます。コードは検査で生じ得る候補です。

<div id="rule-check"></div>

### 判定する工程と違反が届き得る分岐を結ぶ

[判定順を定義した R-DomeReadiness](rules.md#first-violation) を観測休止中でない場合に適用する例です。工程全体に適用する場合は、`check` とその説明を一段戻して `request` と同じ深さに置きます。

```text
### A-Reserve 観測枠を予約する

#### P1: Process 予約を要求
- request:
  - method: POST
  - path: /observatory/sessions/reserve
- case: live
  - check: R-DomeReadiness
    - when: 新しいセンサーの測定値を受け取った後、予約を記録する前。
    - passed: ドーム制御装置が観測を許可している間に予約を記録する。
    - violation: 最初の観測条件違反を返し、日程表を引き続き使えるようにする。
  - continue
- case: paused
  - description: スタッフが当夜の観測を休止している場合は、センサーを読み取る前に PAUSE を返す。
  - continue

#### P2: Process 予約結果を受信
- receive:
  - response: A-Reserve.P1.response
- case: failure
  - includes violation: R-DomeReadiness
  - description: センサーの測定値を取得できない場合（SIGNAL）や観測休止中の場合（PAUSE）もここで扱う。
  - stop
```

判定時点の `when`、通過時の `passed`、違反時の `violation` は任意の説明です。工程の実行条件や要求引数には入りません。

<details>
<summary>CLI での判定手順の説明の扱い</summary>

CLI はこの説明を実行しません。

</details>

判定順は親ルールの `first violation` にだけ書き、`passed` にはすべての判定を通過した後の処理を書きます。

受信側の `case` に書く `includes violation` は原因の候補です。違反専用の `business rule` と区別します。失敗しても判定を実施したか、違反したかは確定できません。

受信側の `includes violation` には、この文書で定義したルールの ID を指定します。未定義の ID はエラーになります。

別の操作から応答を受け取る場合も、`receive.response` が指す送信工程だけで、同じ ID の `check` を探します。親と子は別の ID です。一致する判定が1件なら、ルールの参照元から受信分岐をたどれます。0件または複数件なら警告が出て、その判定と受信分岐は結び付きません。

照合するときは、`receive.response` の操作 ID と工程番号が送信側と一致するか確認します。この例では `A-Reserve` の `P1` です。送信側の工程番号を変えたら受信側の参照も見直します。受信後に画面の状態を変える場合は、その受信 `case` の `state` も確認します。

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

<div id="match-by"></div>

### 再取得した一覧の該当行にエラーを表示する

GET の後で項目エラーを復元する分岐に、回答欄のエラー表示先、検証の共通文言、違反行と表示行に共通するキーを書きます。

```markdown markvspec-skip reason=requires-actions-context
- case: questions-error
  - state: questions-error
  - display:
    - target: E-Answer.error
    - message: V-RequiredQuestion.messages
    - match by: questionId
  - stop
```

`match by` には属性名を一つ指定します（ここでは `questionId`）。選んだ分岐で使う[シナリオの違反行と表示行](sections.md#matched-error-samples)を見比べます。分岐の属性名だけを変え、違反行にその属性がないと、静的検証でエラーになります。表示行にその属性がない場合は、その行を照合できません。

違反行の値だけを変えると、値と型が一致する表示行すべてに文言が出ます。値や型の不一致は検証エラーにならず、一致する行が残っていなければ表示先はありません。質問文で照合すると、同じ文の別の質問にも文言が出ることがあります。

[質問票の回答の復元](../../../examples/showcase/repeated-question-errors-ja.html)の `reordered-after-error` では Q1・Q2 が違反し、再取得後に残る Q2 の回答欄だけに文言が出ます。表示先のない Q1 は操作の詳細で確認できます。`duplicate-question-after-error` では Q2 が2行に現れ、どちらにも同じ文言が出ます。[検査の書き方](validations.md#validate-repeated-answers)も参照してください。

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

初回入力の期限は、入力から計算した業務判断にも及びます。後から使う値は入口の `target` で画面データに保存します。

[Catalog](../../../examples/showcase/catalog.html) では主 GET の受理後、[page.load](./sections.md#events) がサーバー側の処理を始めます。初期画面の枠を返す `case` の最後に `after initial display: A-Content` を書きます。起点で [`before-load+`](./sections.md#states) から `loading*` に移り、後続の操作の `From` に `loading` を含めます。主応答確定後は入口値が失効します。`stop`、`continue`、`navigate` とは併記できません。`display` は不要です。

サーバー側の処理だけ、または表示後の要求だけなら境界を省略します。静的画面に操作の宣言は不要です。

[工程の条件](#process-conditions)により、後続を起動しても要求を送らないことがあります。`when` が偽、または `skip when` が真なら要求をスキップし、条件が不明なら保留します。

<details>
<summary>初回表示後に送る要求を CLI で試算する</summary>

`evaluate` の `{"query":"","branch":"P1.allowed"}` は初回に `/content` への要求を1回と数えます。`P1.denied` または `discarded` が `true` なら0回です。未指定の分岐は未評価です。`initialization.requests` には送信可能な要求だけを数えます。

`phase` が `initial` でも、送信条件と送信値は表示後の時点で再評価し、元の入口の値や初期処理で保存した判定結果を引き継ぎません。`evaluate` に `"phase":"initial"` を渡し、判断そのものが真になっても、初回表示後の要求パラメーターでその判断を参照すると `Expired entry` になります。

</details>

## ケースごとの画面間データ

[登録](../../../examples/showcase/enroll.html) → [確認](../../../examples/showcase/review.html) → [完了](../../../examples/showcase/receipt.html) の[原文を同じフォルダーに保存](../manual/handoff.md)し、[3画面をまとめて検証](../manual/handoff.md#3画面の項目を照合する)します。

`case` 内の `save: completion = ${model.receipt}` は画面、操作、工程、結果、公開名の組で公開します。`restore: SCR-REVIEW.A-Go.P1.accepted.completion = ${model.receipt}` は受取側に複写し、`consume` は読取後に消費、`discard` は公開パスだけを書いて破棄します。`case` の上から順に適用します。戻る場合の `draft` と失敗時の `attempt` は別情報です。再表示は登録処理を実行しません。

- 公開元の画面とそのパスの `save` はそれぞれ1件必要です。画面 ID が重複する、または公開が見つからないとエラーです。
- ルート型と受け取る各項目の型を一致させます。例として、送信側の `number: string?` を `string` で受ける、`mail: boolean` を `string` で受けるとエラーです。送信側の `mail` に `required when` があれば、受取側でもルート名を読み替えた同じ条件が必要です。無条件で要求するとエラーです。
- 送信側に受取項目がなければエラーです。ただし `source: external Profile contract` のような外部定義で確認できない項目は `info` です。

受け渡す値の型、明示的な null、条件付きの供給は [Screen Data](#screen-data) に宣言します。

永続化、期限、排他、外部仕様の保証は対象外です。

<details>
<summary>画面間データの受け渡しを CLI で検証・試算する</summary>

`validate` には関係する全画面を渡します。`evaluate` の `transferCase` は `A-Go.P1.first` の形式です。前段の `transfer.handoffs` を次のスナップショットの `handoffs` として渡します。

</details>

同じ公開パスに再保存する場合や、識別子ごとに処理済み結果を残す場合は、[別タブからの入力と確定の例](../manual/handoff.md#別タブからの入力と確定を照合する)を参照してください。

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
