# 同じ画面の別の状態を見せる

送信中はボタンを押せない。追加料金がない人には説明を添える。この二つを一枚の仕様に書き、[プレビュー](editor.md)で三つの図を見比べます。VS Code を使う場合は空の `check.vspec.md` を用意してください。

- **状態**を増やす目安は、できる操作や処理の段階が変わることです。入力待ちの `idle` と送信中の `submitting` に分けます。
- **シナリオ**を足すと、同じ状態のまま違うデータや処理結果を見せられます。入力待ちのまま、追加料金がない例も見せます。

## 三つの図を作る

VS Code では次の原文を保存し、`MarkVSpec: Open Preview` の「状態ビュー」を開きます。ブラウザーで試す場合は次の原文全体をコピーします。

```markdown markvspec
---
id: SCR-PLAN-CHECK
type: screen
title: 申込内容の確認
locale: ja
route: /apply/:number
---

# SCR-PLAN-CHECK 申込内容の確認

## States

- idle*
- submitting

## Layout: desktop

### L-Check 確認欄

- stack

#### Items

- "受付番号": E-Number
- "契約者": E-Name
- E-Fees
- E-Help
- E-Apply
- E-Wait

## Elements

### E-Number Text

- value: ${route.number}

### E-Name Text

- source: data
- sample: 田中 花

### E-Fees Table

- label: 追加料金
- source: data
- Columns:
  - item: 項目
  - fee: 月額
- sample rows:
  - row:
    - item: 保存容量の追加
    - fee: 300 円

### E-Help Paragraph

- text: 追加料金のないプランです。
- visible when: ${view.showHelp}

### E-Apply Button

- label: 申し込む
- disabled when: submitting

### E-Wait Spinner

- label: 送信中
- visible when: submitting

## View Context

### showHelp

- type: boolean
- values:
  - false*
  - true

## View Context Samples

### help

- ${view.showHelp}: true

## Preview Scenarios

### idle

- route:
  - number: M-01
- samples:
  - E-Name: 鈴木 一郎

### no-options

- state: idle
- view: help
- route:
  - number: M-02
- samples:
  - E-Fees:
    - rows: []

### submitting

- route:
  - number: M-03
```

ブラウザーでは[原文の入力欄](screen.md#原文を確認する)に貼り付けて **状態ごとの図を作る** を押します。受付番号で三つの図を見分けてください。

| 図 | 受付番号と契約者 | 追加料金 | 申し込む |
| --- | --- | --- | --- |
| `idle` | M-01、鈴木 一郎 | 保存容量の追加、300 円 | 有効 |
| `idle` の `no-options` | M-02、鈴木 一郎 | `(no data)` と説明文 | 有効 |
| `submitting` | M-03、田中 花 | 保存容量の追加、300 円 | 無効。「送信中」が出る |

`no-options` の `- view: help` だけを消してみます。表は空のまま、説明文だけが消えます。表の行数を数えて説明を自動で出す仕組みは書いていません。行数の例と説明の表示条件は別々に指定しています。

追加のシナリオは通常、同じ状態の最後の図の後ろに並びます。順番を変えるときは [Preview Scenarios の `before`](../reference/sections.md#preview-scenarios) を使ってください。HTML の通常の状態図には、[初期状態](../reference/sections.md#states)が最初に出て、残りは初期表示前の状態を除いて `## States` の記述順に並びます。先頭のメタデータの `default-state` を変えても図の順序は変わりません。

## 見本の値をどこに書くか

1. 全体の見本は `Elements` の `source: data` に `sample` または `sample rows` を添えます。田中 花と 300 円の行がこれに当たります。
2. 特定の状態の標準例は `Preview Scenarios` に状態と同名の見出しを作り、`state` を省いて `samples` と `route` だけを指定します。`idle` では鈴木 一郎になります。
3. 別の例は新しい名前と `state: idle` を使います。指定しない項目はその状態の標準例を引き継ぎます。`no-options` では契約者名が残り、表の行全体が入れ替わります。`rows: []` を省くと標準の行が戻ります。

`Table` と `List` の各行を指定するには、`no-options` の `- rows: []` の行を次の三段のリストに置き換えます。`rows` は `E-Fees:` の子、`row` はその子です。先ほどの「追加料金のないプランです。」が出ないよう `- view: help` は外したままにします。

```markdown markvspec-skip reason=requires-cross-section-context
    - rows:
      - row:
        - item: 電話サポート
        - fee: 500 円
```

図を更新し、M-02 の表だけが「電話サポート」「500 円」になったことを確認します。M-01 の料金まで変わったら、`Elements` の `sample rows` を編集していないか確認します。

通常の値は `E-Name: 鈴木 一郎` のように直接書きます。`Input` に `initial value` があると見本より優先されます。`value` がモデルの参照式なら、未評価でも見本には切り替わりません。選択欄の選択印は[候補と初期選択](elements.md)で指定します。

<div id="画面内の切り替えと経路"></div>

### タブや開閉の状態と URL の値を指定する

- `View Context` は、説明の開閉や選択中のタブなど、同じ状態の中で変わる値を定義します。二択なら `type: boolean` と `true`、`false`、候補名なら `type: enum` と `basic`、`detail` などを `values` に並べます。既定の候補に `*` を付けます。
- 値を宣言しただけでは図は変わりません。[タブ](gallery.md#part-tabs)の `active when` や[折りたたみ](gallery.md#part-accordion)の `open when` に、どのときに選択・展開するかを書きます。部品の例では状態名 `ready` を使っています。表示用に宣言した値を使う場合は `${view.名前}` で参照します。[説明文を開く例](../reference/sections.md#view-context-samples)では `visible when: ${view.open}` で表示を切り替えます。
- `View Context Samples` に値の組を作り、シナリオの `view` にはその組の名前を書きます。`view` の指定がないときは `### default` があればその組を使います。組にない値には定義の既定値、次いで先頭候補が使われます。
- `route: /apply/:number` の `:number` に対応する例は、シナリオの `route` の下に `number: M-02` と書きます。画面では `${route.number}` を使います。経路にないパラメーターを指定すると診断が出ます。
- 追加の図を特定の状態やシナリオの直前に置くには `before: submitting` のように指定します。図の並びだけに効きます。

### シナリオの model で指定できること

追加の図で `model: submitting` と書くと、表示条件に使う真偽値を `submitting` に遷移する操作から推定します。省略するとその図の状態を使います。例えば、操作に `- model: ${model.busy} = true` があれば、`visible when: ${model.busy}` の判定に使われます。分岐を実行して得た値ではないので、どの経路で真になるかは操作の定義で確かめます。

推定の対象は明示的に `true` を設定した項目です。`false` への変更や `${model.total} = 0` のような整数の代入は再現できません。氏名や合計を表示式に渡すには、[画面データを指定して評価](#表示式と画面データ)します。

## 表示条件を読む

別の例として、検索結果が 0 件のときは条件を変え、取得に失敗したときは再試行できる画面を考えます。二つの操作を同時に見せたくないので、結果を `empty` と `fetch-error` の二つの状態に分けます。条件変更ボタンには `visible when: empty`、再試行ボタンには `visible when: fetch-error` を指定します。取得後の[応答処理](response.md)でも、該当する `case` の下にそれぞれ `state: empty`、`state: fetch-error` と書きます。

`States` の `*` は最初に表示する状態です。初回表示前に処理があるときは別に `before-load+` を置き、[読み込み処理](load.md)の開始点にします。条件には印を外した状態名を書きます。

| 指定 | 図での判定 |
| --- | --- |
| `visible when: submitting` | `submitting` で表示。`state is submitting` も同じ |
| `hidden when: submitting` | `submitting` で隠す。表示条件も一致した場合はこちらが優先 |
| `disabled when: submitting` | 表示を残して操作を無効にする |
| 配置の `enabled when: idle` | `idle` のときだけ有効にする。親の無効指定は子でも引き継ぐ |
| 配置の `selected when`、`active when` | 選択中は枠の色、アクティブなときは内側の線で区別する |
| `visible when: not ${state.submitting}` | 送信中以外で表示 |
| `visible when: ${view.showHelp}` | 真偽値が真のときに表示 |
| `visible when: ${route.number} = M-02` | 経路の値が右辺と一致したら表示 |

同じ `visible when` を二行書くと、どちらか一方の成立で表示します。両方の成立を求めるなら、例えば親の配置を `visible when: idle`、中の説明文を `visible when: ${view.showHelp}` とします。親が隠れていれば、子だけを表示することはできません。

### 条件が効かないとき

状態名だけの条件、`${state.…}`、`${view.…}`、`${route.…}`、`${model.…}` の単独参照や `=` での比較は図で判定できます。比較値は上の `M-02` のように書きます。単独参照は値が渡らないと偽として扱われます。画面データの型だけを宣言しても、図にその値は渡りません。

`visible when: 送信が終わっていない場合` のような自由文は図で判定されず、項目が残ります。判定できない文を `hidden when` や `disabled when` に書いても非表示や無効にはなりません。`idle AND …` と書いた文が意図どおり絞り込まれると考えず、まず状態名だけにして図の差を確認してください。

`${rule.性別区分} != hidden` のように[業務ルールの結果](checks.md)を使う条件には専用の判定があります。列挙値との比較、`AND`、`OR`、`NOT`、括弧を使えます。結果が不明な場合、表示条件だけでは項目は消えません。図に残ったことだけで業務上の許可を判断しないでください。

条件を満たす項目が見えないときは[親の配置までたどります](fix.md#項目が一つだけ消えた)。参照先の ID に警告が出たら、[つづりと定義元を確認します](fix.md#警告の行を直しても消えない)。

## 表示式と画面データ

実際の照会結果に含まれる氏名を指定したいときは、ほかの画面と同じ ID が重複しないよう、集計対象外の新しいフォルダーに最初の例のコピーを `member.vspec.md` として保存します。`E-Name` の `source` と `sample` を `- value: ${model.会員.氏名}` に置き換え、`### idle` から `samples` とその下の契約者名の二行を削ります。`## View Context` の直前に次を加えます。

```markdown markvspec-skip reason=requires-cross-section-context
## Screen Data

- 会員: object
  - source: 契約者の照会結果
  - scope: 申込確認中
  - fields:
    - 氏名: string
    - 会社名: string?
```

`source` に取得元、`scope` に使う範囲を書きます。型は `string`、`integer`、`boolean`、`object` です。`object` の直下の項目を `fields` に並べ、`null` を許す項目の型に `?` を付けます。処理の中で定義したい場合は、対象の操作の `#### Data` に同じ形で書けます。文書内で同名の宣言は重複できません。

`label`、`text`、`value` の値全体を参照式にします。たとえば `${model.会員.氏名}` は宣言した項目、`${view.showHelp}` は画面内の値、`${rule.判定名}` は判定結果を指します。文の途中に式を埋め込んでも文字列の置換はされません。`${input.…}` はルール内の入力名、`${entry.…}` は初回処理の引数なので、表示まで必要な値は画面データに持たせます。

型を宣言しても氏名の実値までは決まりません。図に `[not evaluated in preview]` と出たら、[CLI](cli.md) で値を渡して確認できます。同じフォルダーに `person.json` を作り、次を保存します。

```json
{"model":{"会員":{"氏名":"山田 光","会社名":null}}}
```

```bash
markvspec evaluate member.vspec.md person.json
```

出力の `display` で `E-Name` の `result` が `"status": "known"`、`"value": "山田 光"` になることを確認します。これは渡した値に対する評価です。プレビューにこのファイルが自動で読み込まれることはありません。

## 処理の分岐を指定して見せる

[送信処理を含む申込フォーム](../../../examples/showcase/form-submit-flow.html)では、入力不備と送信失敗のどちらも `idle` で確認できます。次はその仕様の抜粋です。

```markdown markvspec-skip reason=requires-cross-section-context
### idle-validation-error

- state: idle
- cases:
  - A-SubmitRequest.P1.invalid

### idle-submit-error

- state: idle
- cases:
  - A-SubmitRequest.P2.send-failed
```

`cases` は「操作 ID・処理番号・分岐名」をピリオドでつなぎます。分岐に遷移先がある場合はその状態と `state` を合わせます。[見本の PDF](../../../docs-site/public/manual-files/form.pdf) で、`idle-validation-error` のメール欄のエラーと `idle-submit-error` のメッセージ領域のバナーを見比べてください。ブラウザーの見本で領域の枠しか見えない場合は、[表示内容と操作の表を照合します](read.md#ほかの結果と見分ける)。指定した分岐の表示結果を比べるだけなので、通信や入力検証を実行する必要はありません。自分の画面にこの違いを書くには[送信と応答の処理](response.md)に進みます。
