# CLI で検査・出力する

[CLI の導入](share.md)を済ませてから、各例で指定したフォルダーで実行します。`markvspec --version` または `markvspec -v` で使っている版を確認できます。

エラーや警告の原因を調べるときは、[症状ごとの対処](fix.md)を参照してください。

## 目的からコマンドを選ぶ

`validate`、`export html`、`export pdf` の対象は省略すると実行場所になります。意図した一画面だけを扱うならファイル名を指定してください。次の表の山括弧は実際のパスに置き換えます。角括弧の部分は省略でき、`...` は直前の引数を空白で区切って繰り返せることを表します。括弧と `...` 自体は入力しません。出力先はフォルダーで指定し、`--out` は `-o` とも書けます。

| 目的 | `markvspec` に続ける引数 | 結果 |
| --- | --- | --- |
| 原文や参照を検査する | `validate [<対象> ...] [--fail-on-warnings]` | 端末に診断と件数。対象省略時は実行場所 |
| [閲覧用に出力する](share.md) | `export html [<対象> ...] --out <出力先> [--messages <辞書>]` | HTML。対象省略時は実行場所 |
| [印刷用に出力する](share.md) | `export pdf [<対象> ...] --out <出力先> [--messages <辞書>]` | PDF と印刷用の中間 HTML。対象省略時は実行場所 |
| [画面・テンプレート・部分画面の配布一覧を作る](project.md#配布する順序と対象を固定する) | `export document-list <索引> --out <出力先>` | `document-list.md` |
| [画面一覧と遷移、診断を集計する](project.md#集計する範囲を決める) | `export project-summary <フォルダーかパターンか索引> --out <出力先> [--fail-on-warnings]` | `project-summary.md` |
| 設計前の資料を診断する | `diagnose input <資料.md> [<資料.md> ...]` | 不足情報と質問を含む JSON |
| 値を与えて結果を調べる | `evaluate <画面> [<入力JSON>]` | 計算結果を含む JSON |

検査と HTML・PDF 出力の対象にはファイル、フォルダー、引用符で囲んだパターンを混ぜて指定できます。`project-summary` には入力を一つだけ渡します。`diagnose input` は[複数の資料を個別のファイル名で指定](../reference/cli.md#入力診断)できます。

## 同じ版を使う

Node.js 22 以上と npm があれば、比較する版をコマンドごとに選べます。次は 0.9.5 を指定する例です。[申込フォームの原文](https://github.com/wamukat/MarkVSpec/blob/v0.9.5/examples/03-actions/form-submit-flow.vspec.md)を「Download raw file」で `form-submit-flow.vspec.md` として保存し、そのフォルダーで実行します。インストール済みの `markvspec` の版は変わりません。

```bash
npx @markvspec/cli@0.9.5 --version
```

`0.9.5` と表示されたら検査します。エラーや警告が出たら出力に進まず、原文を直して再検査してください。

```bash
npx @markvspec/cli@0.9.5 validate form-submit-flow.vspec.md --fail-on-warnings
```

エラーも警告も 0 件なら、次を実行します。

```bash
npx @markvspec/cli@0.9.5 export html form-submit-flow.vspec.md --out review-0.9.5
```

別の版と比較する場合は、三つのコマンドすべてで版を変え、出力先も分けます。[CLI の引数と診断](../reference/cli.md)で操作別の条件を確認できます。

## 対象ファイルを絞る

`validate`、`export html`、`export pdf` はファイル、フォルダー、引用符で囲んだパターンを複数指定できます。対象省略時は実行場所を使います。複数指定では、一部のパターンに一致するファイルがなくても検査が成功することがあります。対象漏れを防ぐには、必須のパターンごとに `validate` を実行し、件数も照合します。次は[会員ページの実習](project.md)で `site.vspec.project.md` まで保存した五ファイルの例です。`account` の一つ上で実行します。端末が `account` の中なら、先に `cd ..` で移動します。

```bash
markvspec validate account
markvspec validate "account/*.vspec.md"
markvspec validate account/basic-slot-page.vspec.md account/profile-page-with-template.vspec.md
```

順に、索引を含む五ファイル、直下の四ファイル、指定した二画面を対象にします。参照される外枠や部分仕様の診断も出るので、診断のファイル名が入力と違う場合があります。

- フォルダー指定は `.git` と `node_modules` を除いて下位をたどり、`.vspec.md` と `.vspec.project.md` で終わるファイルを拾います。作業用コピーは対象の外に置きます。
- この三コマンドでは `*` はパスの区切りをまたがず、`?` は区切り以外の一文字、`**` は区切りをまたいで一致します。`"account/**/*.vspec.md"` では `**` の後の `/` が必要なため、直下だけの例では `No MarkVSpec files matched the input.` になります。`validate` の終了値は 1 です。[件数と終了値の読み方](../reference/cli.md#検証)も確認してください。全階層ならフォルダーを指定します。
- `export project-summary` は一つの入力を取ります。こちらは `markvspec export project-summary "account/**/*.vspec.md" --out summary` でも直下を含みます。自動収集では `.vspec.md` から画面とテンプレートを拾い、参照される部分仕様も集計します。出力先の配下と `.git`、`node_modules`、`build`、`dist`、`out`、`output`、`coverage`、`_site`、`export`、`exports` を除きます。索引指定では記載された範囲と順序を使います。
- `export document-list` は索引一つを取ります。索引は `site.vspec.project.md` のように命名します。`vspec.project.md` という名前も索引専用の処理では認識されますが、上の三コマンドのファイル抽出には接頭辞付きの名前を使ってください。

HTML と PDF は一つの出力先にファイル名をそろえて出します。`a/login.vspec.md` と `b/login.vspec.md` のような同名ファイルをまとめて指定すると `Export output collision` になります。別々の出力先で実行してください。出力先を使い回すと前回だけ対象だった画面も残ります。配布用には新しいフォルダーを指定し、端末に出たパスと実際のファイルを照合します。

<div id="設計前の資料に足りない情報を探す"></div>

## 企画資料の不足を診断する

次の二行だけを `requirements.md` に保存し、そのフォルダーで実行します。

```text
# 申込
利用者はメールアドレスとプランを指定して申し込む。
```

```bash
markvspec diagnose input requirements.md > input.json
```

この例では `readinessLevel` が `high-risk` で終了値は 1 です。`input.json` にある `missingInformation` と `questions` を読み、誰が申し込めるか、重複時にどうするかなどを確認して資料を補います。資料を複数並べると `reports` に各結果が入ります。[資料から仕様を作る手順](ai.md)も参照してください。

## 値を変えて判断の結果を比べる

[受領画面の原文](https://github.com/wamukat/MarkVSpec/blob/main/examples/08-contracts/receipt.vspec.md)を `receipt.vspec.md` として保存し、同じフォルダーに次の入力を保存します。ファイル名は任意です。ここでは `trial.json` とし、そのフォルダーで実行します。

```json
{
  "state": "ready",
  "phase": "display",
  "query": "",
  "view": {},
  "model": {
    "receipt": {
      "number": "A1",
      "mail": false,
      "social": false,
      "failed": false
    }
  }
}
```

```bash
markvspec evaluate receipt.vspec.md trial.json
```

`results.notice.value` と `display` 内の `E-Notice` の `result.value` が両方 `login` になります。`mail` だけを `true` にして再実行すると両方 `email` です。判断と表示先が食い違うときは `Business Rules` の計算式と `E-Notice` の参照式を照合します。

この判断に使うのは `model.receipt` の値です。ほかの四つは省略できます。指定する場合は `model` と同じ階層に置きます。

| キー | 値の型と用途 |
| --- | --- |
| `state` | 状態名を表す文字列 |
| `phase` | 評価時点を表す文字列。`initial`、`display`、`confirm` のいずれか |
| `query` | 入口で受け取るクエリー文字列、または名前と値のオブジェクト |
| `view` | 表示用の名前と値のオブジェクト。値は文字列、数値、真偽値 |

[評価の入力と出力](../reference/cli.md#評価)には、入口や表示値を使う場合の確認箇所があります。

`markvspec evaluate receipt.vspec.md` と JSON を省略すると空の入力で評価します。この例では `results.notice.status` が `unknown` になります。`unknown` は値が決まらない結果なので `reason` を読みます。`ready` でも個別の値まで確定したとは限りません。`requests` は送信内容を調べるための結果で、実際のサーバー応答は取得しません。

<div id="自動検査で配布を止める"></div>

## 自動検査で配布を止め、出力時の警告を目視で確認する

通常の成功は終了値 0、入力の誤りや処理失敗は 1 です。`validate` と `export project-summary` は `--fail-on-warnings` で警告も失敗にできます。HTML・PDF の出力時には[辞書の警告](labels.md)を別途確認します。`diagnose input` は一件でも `high-risk`、`evaluate` は全体の `status` が `invalid` で失敗します。

次は Node.js 22 以上の CI で、検査が通ったときだけ閲覧用ファイルを作る例です。最初にプロジェクトで `npm install --save-dev @markvspec/cli` を実行し、`package.json` と `package-lock.json` を原文と一緒に管理します。二画面と索引を用意した `account` と `package.json` が並ぶ場所で、CI の Bash から次を実行します。

```bash
set -e
npm ci
npx markvspec validate account --fail-on-warnings
npx markvspec export project-summary account --out report --fail-on-warnings
npx markvspec export html account/site.vspec.project.md --out review
```

集計に失敗した場合も `report/project-summary.md` が生成されていれば `Diagnostics` の `File` と `Line` を修正の手掛かりにできます。CI で配布用の成果物を保存する処理は、全コマンド成功時だけに設定します。

配布前に、担当者が最後の `export html` の標準出力で `warning:` の有無を確認します。辞書を使う場合は `messages:` のパスも照合します。警告がある、または指定した辞書のパスが出ない場合は、終了値が 0 でも配布を保留し、辞書を直して再出力します。最後に `Screens (2)` の対象と `review/site.project.html` の両画面を照合し、[修正版の確認](share.md)を依頼します。
