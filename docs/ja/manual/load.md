# 初回表示とデータ取得を分ける

[商品一覧の例](../../../examples/editor/catalog.html)では、アクセスを許可された人にだけ一覧の枠を見せ、初回表示後に中身を取得します。**Download** で原文を `catalog.vspec.md` として保存し、VS Code のプレビューで入口と最初の送信先を照合します。

## 開いた URL から何を受け取るか

`/catalog?page=0&usageStatus=` を開いた場合を考えます。ページ番号の 0 は 1 として扱い、空欄の利用状態は「すべて」として扱います。次の `GET /content` には `usageStatus` を送りません（`status` は `omitted`）。`## Entry Points` の先頭は次の形です。

```markdown markvspec-skip reason=requires-cross-section-context
## Entry Points

### GET route

- params:
  - page:
    - target: ${model.検索条件.ページ番号}
    - on missing: 1
    - validation: V-Page
    - replace:
      - 0: 1
```

`GET route` は冒頭の `route: /catalog` を使います。別の入口には `### GET /search` や `### POST /confirm` のようにパスを明記します。同じメソッドとパスを二重に宣言しないようにします。

- 後でも使う値は `target` で [Screen Data](views.md) の項目に入れます。型は格納先に従います。ここでは `ページ番号: integer` です。
- 最初の判断にだけ使う値は `target` の代わりに `type: boolean` などと指定します。例の `restoreInput` は `${entry.restoreInput}` で参照できます。評価時には `"phase":"initial"` が必要です。既定の `display` では期限切れです。
- 値は `string`、`integer`、`boolean` のいずれかです。`on missing` はキーなし、`on blank` は空文字や空白だけの場合の値です。文字列なら `trim: true` で前後の空白も取り除けます。`"0"`、`0`、`false`、`null` を書き分けます。

`sortJoken` に全角空白だけを渡すと `on blank` の `"0"` が入ります。[受信値の補完と検査の順序](../reference/validations.md#entry-checks)で、取り除く空白や補完値の扱いを確認できます。

例の `## Validations` では、格納先と別に、受信キーに対する検証を書きます。

```markdown markvspec-skip reason=requires-cross-section-context
### V-Page Page number

- target: ${entry.page}
- check: digits, input 0..2147483647, final 1..2147483647
- message: Invalid page
```

整数の文字列は半角数字だけを受け付けます。`input` で置換前の範囲を確かめ、`replace` を1回適用し、`final` で置換後の範囲を確かめます。端の値も範囲に含みます。`on missing` と `on blank` の補完値は置換を通らず、直接 `final` で検査されます。この例で `on missing: 0` にすると、URL に `page=0` を指定したときと違って 1 には変わりません。置換を連鎖させることはできません。

文字列の候補は `one of 0|1`、`null` を許すなら `nullable, one of 0|1` と書けます。真偽値を URL から渡す場合は小文字の `true` と `false` を使います。

## 表示の前後で処理を分ける

原文を上からたどり、次の4点をそろえます。

1. `## States` の `before-load+` が初回表示前、`loading*` が最初に見せる状態です。
2. `## Events` の `- page.load: A-Prepare` から、`From` が `before-load` の操作を開始します。
3. `A-Prepare` のサーバー処理で次のように分けます。

```markdown markvspec-skip reason=requires-cross-section-context
#### P1: Process Prepare shell

- server:
  - Check access
- case: allowed
  - state: loading
  - after initial display: A-Content
- case: denied
  - navigate: /signin
  - stop
```

4. `A-Content` は `loading` から開始し、`GET /content` を送ります。`A-Receive` で `A-Content.P1.response` を受け、成功時は `loaded`、失敗時は `failed` に移ります。

`after initial display` は許可された分岐の最後に1回置き、同じ分岐で `stop`、`continue`、`navigate` を併記しません。呼び出す側の `page.load` に表示後の `request` を混ぜず、呼ばれる側にも独立した起点を付けません。部分更新のたびに初回取得を繰り返す指定ではありません。

<div id="許可拒否不正値を試す"></div>

## 許可・拒否で初回の要求を比べ、不正値のエラーを確認する

プレビューの **Entry Points** で `GET /catalog` の `page` を探します。未指定時は `on missing: 1`、保存先は `${model.検索条件.ページ番号}` です。**Request parameters** の `A-Content.P1` で `page` が同じ保存先を読んでいれば、初回の取得にページ番号を引き継げます。別の操作の `page` と取り違えないでください。

プレビューは URL の値を評価しないため、`blocked / unknown` と表示されても、取得の失敗を意味しません。ここまでで指定のつながりを確認できます。値を変えて送信候補まで調べる場合は、原文のフォルダーで [CLI](cli.md) を使います。実際に通信はしません。

**CLI で値を変えて試す場合**　次を `start.json` に保存します。`branch` には初回処理の「処理番号.結果名」を指定します。

```json
{"query":"page=0&usageStatus=","branch":"P1.allowed"}
```

```bash
markvspec evaluate catalog.vspec.md start.json
```

まず `initialization.requests` に `/content` があることを確認します。次に、空欄の利用状態が送信から外れたかを調べます。

1. `input.model.検索条件` のページ番号は `1`、利用状態は `null` です。ここで分かるのは受け取った値までです。
2. 原文の `A-Content` の P1 で `path: /content` を探します。`params` の `usageStatus` に付いた `send when: ${model.検索条件.利用状態} != null` が、この項目を送る条件です。
3. 出力の最上位の `requests` から `step` が `A-Content.P1` のものを選びます。ほかの操作にも同名の項目があります。この工程の `params` で `name` が `usageStatus` の項目を見てください。`status` が `omitted` なら、キーごと送信から外れます。
4. `start.json` の `query` だけを `page=0&usageStatus=1` に変え、同じコマンドを実行します。同じ項目の `status` が `send`、`value` が文字列の `"1"` に変わります。

最上位の `requests` は送信候補の一覧です。許可されたときだけ初回取得に進むことは、`initialization.requests` で確かめます。

<div id="page-request"></div>

**URL のページ番号を次の操作まで追う**　ここから始める場合は、[商品一覧の原文を保存](load.md)し、[プレビューで保存先と送信項目を照合](#許可拒否不正値を試す)してください。

CLI で試す場合は、同じ `start.json` で `query` を `page=3` に変え、もう一度評価します。作例のページ自体の URL は変えません。

- 受信後の `input.model.検索条件.ページ番号` は数値の `3` です。原文の `A-Content` の P1 で、`params` の `page` が `${model.検索条件.ページ番号}` を読んでいます。
- 出力の `requests` で `step` が `A-Content.P1` の項目を選び、`params` の `name` が `page` の行を見ます。`status` が `send`、`value` が `3` なら、後続の取得でも同じ値を使えます。`page=0` で試すと、受信時に補正された `1` が送信候補になります。
- `${entry.restoreInput}` は初回限定です。後でも使う値は、ページ番号のように入口の `target` で画面データに保存します。

次は毎回、最初の `start.json` に戻してから1か所だけ変え、結果を比較します。

| 元の入力からの変更 | 期待する結果 |
|---|---|
| `branch` を `P1.denied` にする | `initialization.requests` が空になる |
| `query` を `page=` にする | `Invalid page`。空欄の置換は未指定 |
| `query` を `page=1&page=2` にする | 同じキーが複数あり不正 |
| `query` を空文字にする | 既定値で受理。`query` 自体を省くと受信値が不明 |

不正な項目が一つでもあると、`evaluate` は `errors` を返します。ほかの項目が正しくても、受信値を格納したモデルや初回処理の結果は出ません。まず入力を直してもう一度実行します。

初回表示後の要求には、初回限定の値から求めた判定結果も使えません。[期限切れになる参照](../reference/actions.md#初回応答の境界)を調べます。

別の入口は `point` に見出しの文字列を指定して調べます。アクセス可否の判定自体は外部の処理です。ここでは指定した分岐で起きることを確かめています。

<div id="複数の結果を待ってから表示する"></div>

## 複数の応答から次の状態を決める

[並行取得の例](../../../examples/editor/parallel-initial-load.html)は、プロフィールとポイントの両方が必要な画面です。`A-InitialLoad` の P0 で `initializing` に移り、P1 と P2 の両方に `- group: initial-load` を置きます。それぞれに `server` を書き、送信した結果に `continue` を指定します。

両方の応答を待つのは、次の状態を決めるためです。両方が成功すると `ready` から `idle` へ、一方でも失敗すると `failed` から `initialize-error` へ進みます。図には取得中の `initializing` でも氏名とポイントの見本値が出ます。

同じ作例の `## Actions` で、送信側の P2 の後にある**別の操作**を確認します。受信側では `From` が `initializing` で、処理番号は再び P1 から始まります。送信側に P1 を追加すると番号が重複します。

```markdown markvspec-skip reason=requires-cross-section-context
### A2:A-HandleInitialLoadResponse Handle initial load response

#### From
- initializing

#### P1: Process Apply initial load responses

- receive:
  - response: A-InitialLoad.P1.response
  - response: A-InitialLoad.P2.response
- case: ready
  - response: profile and points loaded
  - state: idle
  - stop
- case: failed
  - response: one or more calls failed
  - state: initialize-error
  - stop
```

受信操作を確かめるには、この作例全体を `parallel-initial-load.vspec.md` として保存し、`markvspec validate parallel-initial-load.vspec.md --fail-on-warnings` を実行します。上の抜粋はすでに作例に含まれています。

**別の書き方**として、同じ操作の中で結果をまとめる場合は、並行する各工程に `- parallel: initial-load` を指定し、その後に `#### P3: Process Resolve initial load` を置いて `- resolve: initial-load` と書きます。並行する工程の `case` に `stop`、`state`、`navigate` を書くと警告が出ます。どの状態に進むかは結果がそろってから決めます。

作例に戻り、ポイントだけ取得できない場合を追ってください。`initialize-error` にはエラー案内が出ます。見本では各パネルに状態による表示制限がないため、見本値も残ります。両方の取得が成功するまでプロフィールとポイントを隠す場合は、`L-ProfilePanel` と `L-PointsPanel` の両方で `- stack` の直後に `- visible when: idle` を加えます。初期化中と失敗時にはどちらも見えず、成功時の `idle` で両方が見えることを[状態ごとの図で確認します](views.md)。
