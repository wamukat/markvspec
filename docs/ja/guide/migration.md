# 互換性と既存の設計書の移行

更新前に、対象の設計書と参照先、現在の診断、比較用の HTML を保存します。
同じ設計書を新旧のツールで比較すれば、記法の変更とツールの版ずれを切り分けられます。

## 利用中の版や症状から探す

- **0.8.0 を使っている** → [0.9.0 の表示と繰り返しキーを確認する](#080-から-090-へ更新するとき)
- **0.7.1 を使っている** → [0.8.0 への移行](#071-から-080-へ更新するとき)から順に確認する
- **`legacy list-based` の警告が出る** → [旧 Action を見出しに直す](#旧-action-を移行する)
- **CLI と VS Code で結果が違う** → [版を記録する](#使っている版を記録する) → [版の混在を解消する](#版が混在しているときの復旧)
- **ラベルや値が変わった** → [外部の式と画面のデータを区別する](#display-source)
- **判定結果が表示されない** → [判定に必要な入力と結果を確認する](#shared-rule)
- **完了画面を再表示すると登録を繰り返す** → [下書きと完了情報を区別する](#下書きと完了情報を区別する)
- **初回に同じデータを二度取得する** → [最初の要求と追加取得を分ける](#first-load)
- **空欄や空白だけの値で結果が変わる** → [キーの省略と空白の補正を分ける](#受信値を補正する)
- **チェックを外した行の ID まで消える** → [送信を省く項目を行ごとに決める](#送信を省く項目を行ごとに決める)
- **完了時の案内が違う** → [Receipt で判定結果を比較する](#receipt-check)

どの経路でも、[変更の影響](#変更の影響を判断する)を確認し、更新前と同じファイルで `validate --fail-on-warnings` と出力の比較を行います。

## 0.8.0 から 0.9.0 へ更新するとき

CLI と VS Code 拡張を 0.9.0 にそろえます。ログイン画面などを再出力し、状態ごとの比較表、遷移図、PDF の改ページを確認してください。

`request.params` に `questions[].options[].id` などの[多段の繰り返しキー](../reference/actions.md#多段の繰り返しキー)がある場合は再検証してください。親と子の行を区別し、参照元のパス全体を検査します。[CLI の評価](../reference/cli.md#評価)で `evaluate` が展開できるのは一段までです。実行対象の多段キーは `blocked` となり、要求は `ready: false` になります。

## 変更の影響を判断する

| 区分 | 既存の設計書で確認すること |
| --- | --- |
| 互換 | 既存の正式な記法が同じ意味で読め、必要な表示・遷移と検証結果を維持できる。例は、省略時の挙動が変わらない任意項目の追加。 |
| 警告の追加 | 出力できても、`--fail-on-warnings` を使う CI が失敗する可能性がある。該当行が出力に反映されているかも確認する。 |
| 破壊的変更 | 必須項目の追加や記法の削除で従来の入力が通らない。または、受理されても状態・処理・表示の意味が変わる。 |

[リリースノート](https://github.com/wamukat/markvspec/releases)を対象版ごとに読み、
変更対象、影響する版、推奨する代替記法、移行例、廃止予定の明記を確認します。
非推奨は新規記述で避ける判断、警告は実際の入力に対する診断です。
警告だけで廃止時期は決まりません。廃止かどうかは対象版の告知と
[文法](../reference/grammar.md)を照合し、実際の出力でも確認します。
診断のために認識されるだけの旧記法もあります。ここでは一律の猶予期間や将来の対応版を定めません。

チームで更新を案内するときは、代替記法で同じ結果を再現できるかを先に確認します。
利用箇所が残る間は、警告が出た行と修正例を共有します。旧記法の利用を終える判断は、
対象文書の厳格な検証と表示比較を終え、切り戻せる版を記録した後に行います。

## 使っている版を記録する

以下はプロジェクトで選んだ [CLI](../reference/cli.md) を `markvspec` として実行する例です。

```bash
markvspec --version
code --list-extensions --show-versions
```

- **CLI** はローカルと CI の両方で、実行したコマンドと表示された版を控えます。
  `@latest` の再取得で比較対象が変わらないよう、検証中は版を固定します。
- **VS Code** は一覧の `wamukat.markvspec@版番号` を探します。リモート環境や別のプロファイルでは、
  実際に開いたウィンドウの拡張機能ビューでも有効な版を確認します。

リリースごとの案内に対応の記載がなければ、次の例と実際の設計書で組み合わせを検証します。

### AI の作成支援スキルを使っている場合

AI が編集した箇所だけに旧記法が残る場合は、読み込まれたスキルと同梱例を確認します。`markvspec-authoring` に独立した版番号がない場合は、取得元と取得時のコミット SHA を記録します。取得元のチェックアウトでは `git rev-parse HEAD`で確認できます。コピー済みのスキルは `SKILL.md` と `references/` をそのコミットの`skills/markvspec-authoring/` と比較します。取得履歴がない場合は対応版を未確認とします。 復旧時はスキルも以前の版に戻します。

## 旧 Action を移行する

### 1. 比較用の画面を作る

次が移行後の全文です。空の作業用フォルダーに `review.vspec.md` として保存します。

```markdown markvspec
---
id: SCR-REVIEW
type: screen
title: Review
locale: en
---

# SCR-REVIEW Review

## States

- idle*
- ready

## Layout: desktop

### L-Main Main

- stack

#### Items

- E-Prepare
- E-Result

## Elements

### E-Prepare Button

- label: Prepare
- action: A-Prepare
- visible when: idle

### E-Result Text

- value: Ready for review
- visible when: ready

## Actions

### A-Prepare Prepare

#### From
- idle

#### P1: Process Prepare review
- case: success
  - state: ready
```

### 2. 変更前の診断を再現する

上のファイルの `#### From` から末尾までを、次の旧記法に置き換えます。

```markdown markvspec-skip reason=noncanonical-example
- From
  - idle
- Process P1: Prepare review
  - case: success
    - state: ready
```

```bash
markvspec validate review.vspec.md
markvspec validate review.vspec.md --fail-on-warnings
```

この例では43行目の `legacy list-based From syntax` と45行目の
`legacy list-based Process syntax` が警告になります。エラー0件、警告2件で、
通常の終了コードは0、厳格な検証では1です。ボタンが見えていても、旧記法の
開始状態や処理が読み取られたとは限りません。

### 3. 見出しに直して結果を比較する

`- From` を `#### From` に、`- Process P1: Prepare review` を
`#### P1: Process Prepare review` に戻します。`- idle` と `- case: success` を
行頭に移し、`- state: ready` はそのケースの子として2字下げます。
ボタンの `action: A-Prepare` と処理の番号は維持します。[アクション](./actions.md)の作例と、[From と Process の構文](../reference/actions.md#blocks)を参照してください。

```bash
markvspec validate review.vspec.md --fail-on-warnings
markvspec export html review.vspec.md --out review-html
```

厳格な検証でエラー0件、警告0件、終了コード0を確認します。VS Code の
`MarkVSpec: Open Preview` と `review-html/review.html` で次を比較します。

- **State Views** で `idle` のワイヤーフレームには「Prepare」ボタン、`ready` には
  「Ready for review」だけが表示されます。
- **Action Details** で `E-Prepare.click`、開始状態 `idle`、処理 `P1` と `success` を確認します。
  **State Transitions** には `idle` から `ready` への遷移が載ります。

## 版が混在しているときの復旧

1. 同じ保存済みファイルと参照先を使い、CLI とプレビューの最初の差を記録します。
   例は通って実ファイルだけが失敗する場合は、Template、Partial、設定の差も確認します。
2. CLI と拡張で結果が違う場合は、動作確認済みの組み合わせを基準に、片方ずつ版を揃えます。
   拡張を切り替えたらウィンドウを再読み込みし、別の出力先に HTML を再生成します。
3. 解消しない場合は変更差分を保全し、以前動いた CLI、拡張と設計書の組み合わせを
   別の作業場所で復元します。厳格な検証と表示比較をやり直してから移行を再開します。
   問題を報告する場合は、匿名化した最小例、版と分かる範囲の SHA、診断行、期待した表示と実際の差を添えます。

## 0.7.1 から 0.8.0 へ更新するとき

更新前の文書と出力を保存し、更新前後で同じ範囲に `markvspec validate "**/*.vspec.md" --fail-on-warnings` を実行します。診断が増えた場合は次の順で確認します。

- 主 GET と server が混在する場合は、初回応答後に別の要求が本当に必要か確認します。必要な場合だけ `after initial display` を使います。
- request の各パラメーターの下には `send when` を最大1件置けます。受信時の検証は Entry Points と Validations に移します。
- Partial の状態名を親の対応表と照合します。共通ファイルを含めて再検証し、表示と要求回数を比較します。

## 画面データと判定を移す

CLI と VS Code 拡張のバージョンをそろえてください。旧記法の互換モードはありません。移行前の表示、受信した値、実際の要求回数を記録し、同じ入力で比較します。

<div id="1表示の出所と供給を分ける"></div>
<div id="display-source"></div>

### 外部の式と画面のデータを区別する

`src` の式は一括置換せず、どこで値を決めるかを確認します。移行前の `src: ${view.response.name}` が外部式ならそのまま残します。画面の値として扱うなら、[Action Data](../reference/actions.md#action-data) の `#### Data` に `profile: object` を宣言し、source、scope、fields に供給元、有効範囲と `name: string` を記します。共有するときは同じリストを `## Screen Data` へ移し、元の宣言を削除します。

[移行後の入力例](../../../examples/showcase/decisions.html) は `value: ${model.profile.name}` と `label: ${model.profile.caption}` を別々に読みます。固定ラベルに翻訳指定があれば `kind: i18n` を残します。由来が一意なら `source` は省略できます。マスク、結合、コード変換は供給元で明示し、編集の保存はアクションに記述します。表示用の `${view.selectedTab}` は View Context に宣言します。

<div id="2自然文から共有する判定だけを抽出する"></div>
<div id="shared-rule"></div>

### 自然文から共有する判定だけを抽出する

「番号あり、メールなしならログイン案内」のような説明を残し、[完了例](../../../examples/showcase/receipt.html) のように Inputs の `number: ${model.receipt.number}` を Results の `from: ${input.number} != null AND NOT (${model.receipt.mail} OR ${model.receipt.social})` で読みます。

[名前付き判定結果](../reference/rules.md#名前付き判定結果)の真偽を `map` で `login` と `email` に対応させ、`text: ${rule.notice}` で読みます。自然文や未供給は未評価のまま扱い、`sample` で成功判定しません。番号が明示的に `null` ならメール情報は不要です。

### 下書きと完了情報を区別する

[登録](../../../examples/showcase/enroll.html) の下書き（`draft`）と [確認](../../../examples/showcase/review.html) 失敗時の試行データ（`attempt`）を分けます。成功時だけ完了情報（`completion`）を保存し、完了画面で一度消費します。再表示では登録を繰り返しません。

<div id="3初回-get-と追加取得を分ける"></div>
<div id="first-load"></div>

### 初回 GET と追加取得を分ける

[一覧例](../../../examples/showcase/catalog.html) では、開いた URL に再度送信していた `request`、その送信結果（`sent`）、以前の応答受信処理（`receive`）を一緒に取り除きます。

`Entry Points` で GET リクエストを受け取り、`target` に値を格納します。`page.load` でサーバー側の認証を行い、許可された分岐にだけ `after initial display: A-Content` を置きます。後続の送信処理（`request`）と、それに対応する応答の受信（`receive`）と表示（`display`）は保持します。親が取得した内容を `partial.render` で再取得しません。

Catalog の設計書で `A-Prepare` の `allowed` から `A-Content` の `GET /content` までをたどります。初回応答後の追加取得は許可時に1回、`denied` では0回です。再読込時も許可されたときだけ1回です。これは仕様上の回数です。実際の回数はアプリの通信記録と照合します。

表示後は状態切替の `A-Filter` が選択状態とページ1を、ページ移動の `A-Page` が確定済み状態と移動先をそれぞれ `/panel` に送ります。成功応答まで現在の検索条件を保持します。[初回応答の境界](../reference/actions.md#初回応答の境界)を過ぎると `${entry.restoreInput}` は、入力値や業務規則を介しても再評価できません。

### 受信値を補正する

[Listing](../../../examples/showcase/listing.html) のようにページ番号を受け取る場合は、[画面データの評価例](./screen-data.md#受信結果を-cli-で確かめる)で 0 と未指定が 1、空値が `invalid` になることを確認します。

従来の「空なら既定値」をキーなしの `on missing` と空白だけの `on blank` に分けます。`trim: true` は前後の Unicode White_Space を除きます。改行しない空白（NBSP）や全角空白を含む値を使い、従来の ASCII 中心の空白除去と結果を比べてください。

ページは数字と範囲を検査し、整数化後 `replace` の `0: 1` で同型の完全一致だけを補正し、最終範囲を再検査します。0 をエラーにするかは契約で決めます。

### 送信を省く項目を行ごとに決める

Catalog では利用状態が `null` のときだけ `send when` で送信を省き、文字列 0 と 1 を残します。

別の作例 [Preferences](../../../examples/showcase/preferences.html) では、設計書の送信パラメーターで `interestList[].interestFlg: "1"` の下にだけ `send when: E-InterestCheckbox.checked` があることを確認します。未選択行でも添字を保ち、`attrId` と `attrName` は送ります。省くのはその行の `interestFlg` だけです。

<div id="4比較する"></div>
<div id="receipt-check"></div>

### 完了画面の案内を比較する

ここからは完了画面 Receipt の判定だけを評価します。Catalog の追加取得や Preferences の送信内容は、前の各作例で個別に確認してください。

[完了画面の作例](../reference/cli.md#完了画面の案内を評価する)にある4ファイルを `receipt` フォルダーに保存します。以前の手順で作った同名の画面とは別のファイルです。4ファイルのうち、`receipt/receipt-email.json` には次の入力が入っています。

```json
{"transferCase":"A-Go.P1.first","handoffs":{"SCR-REVIEW.A-Go.P1.accepted.completion":{"number":null,"failed":true}}}
```

作業フォルダーから、作例と同じ版の CLI で次を実行します。PDF の出力には[対応ブラウザーの準備](../recipes/pdf-export.md#pdf-environment)が必要です。

```sh
npx @markvspec/cli@0.9.0 validate "receipt/*.vspec.md" --fail-on-warnings
npx @markvspec/cli@0.9.0 export project-summary receipt --out reports --fail-on-warnings
npx @markvspec/cli@0.9.0 export html receipt/receipt.vspec.md --out reports
npx @markvspec/cli@0.9.0 export pdf receipt/receipt.vspec.md --out reports
npx @markvspec/cli@0.9.0 evaluate receipt/receipt.vspec.md receipt/receipt-email.json
```

診断を確認し、`evaluate` の JSON と設計書を分けて読みます。

- **入力を渡した CLI** では `results.notice.value` が `email` です。`display` 配列で `id` が `E-Notice`、`property` が `text` の項目を探し、`result.value` も `email` であることを確認します。`results.showError.value` は `true`、消費後の `transfer.handoffs` は空です。
- **入力を渡していないプレビュー、HTML、PDF** では、Transfers の `consume` と Display references の未評価理由を確認します。State Views の `ready` で `E-Notice` を置く `L-Page` には表示条件がありません。親の条件がないことと、入力不足で `${rule.notice}` の値が決まらないことは別です。

外部仕様の内容と実通信は別途確認します。

同じ入力で結果が違う場合は、[CLI の評価例](../reference/cli.md#評価)で入力項目と終了値を照合します。
