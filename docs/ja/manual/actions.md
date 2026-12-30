# 操作のきっかけと結果を書く

**既存画面に送信後の入力検査を加える方**は、[各欄の最初の違反を選ぶ作例](checks.md#submitted-field-checks)へ進みます。操作のきっかけと表示を初めて結ぶ方は、次のプラン選択の実習を進めてください。

[申込フォームを開き](../../../examples/editor/form-submit-flow.html)、原文を編集できる状態にします。プランを選び直すと「申込後もプランを変更できます。」とフォームの下に出る仕様を加えます。確認に使うのは、変更後の画面を示すプレビューです。プレビューでプランを選び直しても処理は実行されません。変更後の図は手順4で指定します。

この実習はブラウザーで開いた元の見本から始めます。[白紙から作った画面](screen.md)とは項目の ID や処理が異なります。ほかの練習で変更したファイルは別に残してください。

## プランの変更と案内を結ぶ

プラン欄を開いて候補を見る操作と、値を選び直す操作を区別します。選択した値が変わったときに案内を出すため、`action event: change` を指定します。`From` に `idle` を書き、入力中だけこの操作を始められるようにします。案内を表示したら、`stop` でこの操作を終えます。

1. `## Elements` の `### 3:E-PlanSelect Select` に次の2行を追加します。`options:` の子に入らないよう、`initial value:` の前に置きます。

```markdown markvspec-skip reason=requires-cross-section-context
- action: A-PlanHelp
- action event: change
```

2. 同じ節の末尾、`## Form Groups` の直前に案内を定義します。最初から表示する項目には含めないので、レイアウトの `Items` はそのままにします。

```markdown markvspec-skip reason=requires-cross-section-context
### 6:E-PlanHelp Text

- text: 申込後もプランを変更できます。
```

3. `## Actions` の末尾、`## Preview Scenarios` の直前に、選択時に起こることを書きます。フォームの下には既に `L-MessageArea` という空の領域があります。

```markdown markvspec-skip reason=requires-cross-section-context
### A3:A-PlanHelp プランの説明を表示

#### From

- idle

#### P1: Process 説明を出す

- case: changed
  - display:
    - target: L-MessageArea
    - element: E-PlanHelp
  - stop
```

4. 既存の `## Preview Scenarios` の直下に次の見本を加えます。

```markdown markvspec-skip reason=requires-cross-section-context
### idle-plan-help

- state: idle
- cases:
  - A-PlanHelp.P1.changed
```

**Download** で変更後の原文を保存し、[VS Code でプレビューを開きます](editor.md)。状態ビューで `idle` と `idle / idle-plan-help` を比べます。後者だけに案内が出れば、表示先と内容を確認できました。次にアクション詳細で `A-PlanHelp` の起点がプラン欄の **change** かを確認します。`action event` を消すと、見本には案内が残っていても、起点はクリックになります。

案内が両方に出るときは `Items` に直接置いていないかを調べます。どちらにも出ないときはシナリオの「操作 ID・処理番号・結果名」の順に原文をたどります。最後に、表示先とその親が対象の[画面幅](layout.md)・[状態](views.md)で表示されるかを調べます。

<details>
<summary>拡張を使わずに確認する場合</summary>

ブラウザーの見本の編集画面は初期表示を描きます。[原文の入力欄](screen.md#原文を確認する)で保存した原文のファイルを選び、**状態ごとの図を作る** を押します。`desktop / idle` と `desktop / idle / idle-plan-help` の図を比べ、後者だけに案内が出ることを確認します。

[CLI で PDF を作る](share.md)と、VS Code と同じ二つの図を比較できます。HTML を出力した場合は、**Display Content Spec** の `E-PlanHelp` で文言を、**Action Details** の `A-PlanHelp` で起点と表示先を確認してください。

</details>

実習はここまでです。二つの図で案内の有無を比べ、アクション詳細または原文でプラン欄の `action event: change` を確かめれば完了です。以降は、別の画面で操作のきっかけ、処理の分岐、表示先を選ぶときに参照してください。

<div id="どの操作から始めるか"></div>

## 操作のきっかけを選ぶ

要素の `action` に操作 ID を書き、`action event` でタイミングを指定します。

| きっかけ | 指定 |
|---|---|
| ボタンを押す | `click`（通常の省略値） |
| 値が変わる | `change` |
| フォーカスが入る、離れる | `focus`、`blur` |
| フォームを送る | `submit`（`custom:Form` の省略値） |
| 開く、閉じる | `open`、`close` |

[通知設定の例](../../../examples/editor/event-triggers.html)では、メール欄を離れると検証し、ヘルプにフォーカスすると説明を表示します。フォーム自体と送信ボタンの両方に同じ操作を指定しています。複数の入口を設けた場合は、どの入口からも同じ検証を通るか確認してください。

画面を開いたときは [page.load](load.md)、通信の結果を受けたときは [receive の response](response.md) から始めます。

## 処理を続けるか、ここで終えるか

`#### From` の下に、操作を始められる状態を1行ずつ列挙します。申込フォームでは `idle` から送信でき、`submitting` から応答を処理できます。送信中に欄もボタンも使えなくする指定は親の `L-Form` にある `disabled when: submitting` です。開始条件と見た目の両方を確認します。

操作内では `#### P1: Process 入力確認`、`#### P2: Process 送信` のように実行順に書きます。処理を挿入して番号を変えたら、応答元とシナリオの参照も直します。操作が違えば同じ番号を使えます。

- 処理全体の実行条件は `when:`、省略する条件は `skip when:` で指定します。
- 結果が複数あれば同じ深さに `case:` を並べます。各結果の下に `description:` で判断の根拠を書き、`state:` で次の状態、`navigate:` で遷移先を示します。
- `continue` は後続処理へ進み、`stop` はここで処理を終えます。送信前の不備で `continue` と書くと、不備を表示したまま送信に進む仕様になります。終了しても、別の操作による応答の受け取りは書けます。

その場で済む計算は工程の `- sync:` の一段下に `- calculateTotal()` のように書けます。分岐せずに状態を変える場合は、工程の直下に `- state: idle` と書きます。どの分岐にも当てはまらなかったときだけ `idle` に戻す場合は、操作の末尾に工程と同じ深さで `#### Otherwise` を置き、その下に `- state: idle` と書きます。

処理の順序、条件や終了の指定をまとめて確認するには、[操作と分岐の記法](../reference/actions.md)を使います。

## 表示する場所と内容を選ぶ

`display:` を該当する結果の下に置きます。場所は `target:`、内容は次のいずれかです。

| 表示したいもの | 場所 | 内容 |
|---|---|---|
| 入力欄に付くエラー | `E-EmailInput.error` | `message: V-SubmitRequest.messages` |
| 業務上の拒否理由 | `E-EmailInput.error` | `message: R-EmailMustBeUnique.messages` |
| 案内やバナー | `L-MessageArea` | `element: E-PlanHelp` など |
| ダイアログやトースト | `target` を省略 | `element` に Dialog や Toast の ID |
| 部分更新 | 部分仕様を配置した領域 | `partial` に部分仕様の ID |

`message` に文を直接書くと警告が出ます。複数の項目を一緒に出すときは `element` に既存の領域の ID（`L-…`）も指定できます。`display` の下では `content` や `mode` を使いません。断片の名前や更新方法を記録するには [更新先と断片の指定](response.md#画面の一部を更新する)を使います。

検証用の `F-` で始まるグループは表示領域に使えません。同じ状態で表示先を比べるには、[表示方法の見本](../../../examples/editor/display-effects.html)を **Download** で保存します。[VS Code のプレビュー](editor.md)または [PDF](share.md) の **State Views** で、`idle-field-error` と `idle-toast` のメッセージがどこに出るかを見比べてください。

次は、[入力を直せば送れる場合と、送った後で拒否される場合](checks.md)を書き分けます。
