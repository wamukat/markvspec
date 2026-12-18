# コマンドと診断を調べる

[CLI の導入](share.md)を済ませてから、原文を置いたフォルダーで実行します。`markvspec --version` または `markvspec -v` で使っている版を確認できます。

## 目的からコマンドを選ぶ

`validate`、`export html`、`export pdf` の対象は省略すると実行場所になります。意図した一画面だけを扱うならファイル名を指定してください。次の表の山括弧は実際のパスに置き換えます。角括弧の部分は省略できます。出力先はフォルダーで指定し、`--out` は `-o` とも書けます。

| 目的 | `markvspec` に続ける引数 | 結果 |
| --- | --- | --- |
| 原文や参照を検査する | `validate <対象> [--fail-on-warnings]` | 端末に診断と件数 |
| [閲覧用に出力する](share.md) | `export html <対象> --out <出力先> [--messages <辞書>]` | HTML |
| [印刷用に出力する](share.md) | `export pdf <対象> --out <出力先> [--messages <辞書>]` | PDF と印刷用の中間 HTML |
| [対象文書を列挙する](project.md) | `export document-list <索引> --out <出力先>` | `document-list.md` |
| 画面、遷移、診断を集計する | `export project-summary <フォルダーかパターンか索引> --out <出力先> [--fail-on-warnings]` | `project-summary.md` |
| 設計前の資料を診断する | `diagnose input <資料.md>` | 不足情報と質問を含む JSON |
| 値を与えて結果を調べる | `evaluate <画面> [snapshot.json]` | 計算結果を含む JSON |

## 同じ版を使う

Node.js 22 以上と npm があれば、比較する版をコマンドごとに選べます。次は 0.9.0 を指定する例です。インストール済みの `markvspec` の版は変わりません。

```bash
npx @markvspec/cli@0.9.0 --version
npx @markvspec/cli@0.9.0 validate form-submit-flow.vspec.md --fail-on-warnings
npx @markvspec/cli@0.9.0 export html form-submit-flow.vspec.md --out review-0.9.0
```

最初の出力が `0.9.0` であることを確認します。検査に失敗したら出力に進みません。別の版と比較する場合は、三つのコマンドすべてで版を変え、出力先も分けます。[CLI の引数と診断](../reference/cli.md)で操作別の条件を確認できます。

## 対象ファイルを絞る

`validate`、`export html`、`export pdf` はファイル、フォルダー、引用符で囲んだパターンを複数指定できます。対象省略時は実行場所を使います。次は[会員ページの実習](project.md)で作った五ファイルでの例です。

```bash
markvspec validate account
markvspec validate "account/*.vspec.md"
markvspec validate account/basic-slot-page.vspec.md account/profile-page-with-template.vspec.md
```

順に、索引を含む五ファイル、直下の四ファイル、指定した二画面を対象にします。参照される外枠や部分仕様の診断も出るので、診断のファイル名が入力と違う場合があります。

- フォルダー指定は `.git` と `node_modules` を除いて下位をたどり、`.vspec.md` と `.vspec.project.md` で終わるファイルを拾います。作業用コピーは対象の外に置きます。
- この三コマンドでは `*` はパスの区切りをまたがず、`?` は区切り以外の一文字、`**` は区切りをまたいで一致します。`"account/**/*.vspec.md"` では `**` の後の `/` が必要なため、直下だけの例では `No MarkVSpec files matched the input.` になります。`validate` の終了値は 1 です。[件数と終了値の読み方](../reference/cli.md#検証)も確認してください。全階層ならフォルダーを指定します。
- `export project-summary` は一つの入力を取ります。自動収集では `.vspec.md` から画面とテンプレートを拾い、参照される部分仕様も集計します。出力先の配下と `.git`、`node_modules`、`build`、`dist`、`out`、`output`、`coverage`、`_site`、`export`、`exports` を除きます。索引指定では記載された範囲と順序を使います。
- `export document-list` は索引一つを取ります。索引は `site.vspec.project.md` のように命名します。`vspec.project.md` という名前も索引専用の処理では認識されますが、上の三コマンドのファイル抽出には接頭辞付きの名前を使ってください。

HTML と PDF は一つの出力先にファイル名をそろえて出します。`a/login.vspec.md` と `b/login.vspec.md` のような同名ファイルをまとめて指定すると `Export output collision` になります。別々の出力先で実行してください。出力先を使い回すと前回だけ対象だった画面も残ります。配布用には新しいフォルダーを指定し、端末に出たパスと実際のファイルを照合します。

## 設計前の資料に足りない情報を探す

次の二行だけを `requirements.md` に保存します。

```text
# 申込
利用者はメールアドレスとプランを指定して申し込む。
```

```bash
markvspec diagnose input requirements.md > input.json
```

この例では `readinessLevel` が `high-risk` で終了値は 1 です。`input.json` にある `missingInformation` と `questions` を読み、誰が申し込めるか、重複時にどうするかなどを確認して資料を補います。資料を複数並べると `reports` に各結果が入ります。[資料から仕様を作る手順](ai.md)も参照してください。

## 値を変えて判断の結果を比べる

[受領画面の原文](https://github.com/wamukat/MarkVSpec/blob/main/examples/08-contracts/receipt.vspec.md)を `receipt.vspec.md` として保存し、同じフォルダーに `snapshot.json` を作ります。

```json
{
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
markvspec evaluate receipt.vspec.md snapshot.json
```

`results.notice.value` と `display` 内の `E-Notice` の `result.value` が両方 `login` になります。`mail` だけを `true` にして再実行すると両方 `email` です。判断と表示先が食い違うときは `Business Rules` の計算式と `E-Notice` の参照式を照合します。

画面に応じて `state` で状態、`phase` で評価時点（`initial`、`display`、`confirm`）、`query` でクエリー文字列、`view` で表示用の値も指定できます。JSON を省略すると空の入力で評価します。`unknown` は値が決まらない結果なので `reason` を読みます。`ready` でも個別の値まで確定したとは限りません。`requests` は送信内容を調べるための結果で、実際のサーバー応答は取得しません。

## 自動検査で配布を止める

通常の成功は終了値 0、入力の誤りや処理失敗は 1 です。`validate` と `export project-summary` は `--fail-on-warnings` で警告も失敗にできます。HTML・PDF の出力時には[辞書の警告](labels.md)を別途確認します。`diagnose input` は一件でも `high-risk`、`evaluate` は全体の `status` が `invalid` で失敗します。

次は Node.js 22 以上の CI で、検査が通ったときだけ閲覧用ファイルを作る例です。最初にプロジェクトで `npm install --save-dev @markvspec/cli` を実行し、`package.json` と `package-lock.json` を原文と一緒に管理します。CI の Bash で次を実行します。

```bash
set -e
npm ci
npx markvspec validate account --fail-on-warnings
npx markvspec export project-summary account --out report --fail-on-warnings
npx markvspec export html account/site.vspec.project.md --out review
```

集計に失敗した場合も `report/project-summary.md` が生成されていれば `Diagnostics` の `File` と `Line` を修正の手掛かりにできます。CI で配布用の成果物を保存する処理は、全コマンド成功時だけに設定します。最後に担当者が `Screens (2)` の対象と `review/site.project.html` の両画面を照合し、[修正版の確認](share.md)を依頼します。
