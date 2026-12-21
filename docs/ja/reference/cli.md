# CLI

<!-- markvspec-coverage:reference.page.cli -->

自分の画面仕様書を検証・出力するには Node.js 22 以上と npm を用意します。特に指定がなければ、対象ファイルのあるフォルダーで実行します。単独ファイルの例は [申込フォームの原文](https://github.com/wamukat/markvspec/blob/main/examples/03-actions/form-submit-flow.vspec.md)を「Download raw file」で保存すると試せます。複数の版を比べる場合は [版を固定](../manual/cli.md#同じ版を使う)してください。

| 目的 | コマンド | 結果 |
| --- | --- | --- |
| 版を調べる | [`--version`](#バージョン) | CLI の版 |
| 仕様書を検証する | [`validate`](#検証) | エラーと警告 |
| 企画文書を調べる | [`diagnose input`](#入力診断) | 入力情報の不足 |
| 入力に応じた結果を見る | [`evaluate`](#評価) | 判定や送信内容の JSON |
| 出力する画面を選ぶ | [入力と出力](#入力と出力)・[形式と関連画面](#htmlpdf-の形式と関連画面) | 出力対象と指定できるオプション |
| 設計書を配布する | [`export html`](#html-出力)・[`export pdf`](#pdf-出力) | HTML または PDF |
| 対象ファイルを確認する | [`export document-list`](#文書一覧出力) | `document-list.md` |
| 遷移と診断を確認する | [`export project-summary`](#プロジェクトサマリ出力) | `project-summary.md` |

`validate` はエラーがなければ終了コード 0 を返します。警告だけでも失敗させるには `--fail-on-warnings` を付けます。例えば、部分画面の状態名を誤記した場合は警告が出て、通常は 0、指定時は 1 になります。

[表示ラベルを変える](#表示メッセージ) · [PDF の実行環境](#pdf-環境) · [VS Code から出力する](../manual/editor.md#読みやすく整えて渡す)

<div id="書ける構文"></div>

## バージョン確認・検証・診断・出力の実行例

<!-- markvspec-coverage:external-input.cli-commands -->

### バージョン

検証や出力に使うコマンドの起動方法を保ち、`validate` や `export` 以降を `--version`（短縮形 `-v`）に置き換えます。表示された CLI の版を、実行したコマンドと一緒に記録します。

- 普段 `markvspec validate …` を使う場合は、同じターミナルで `markvspec --version` を実行します。
- プロジェクト内に導入済みの CLI を直接使う場合は、その実行ファイルを指定します。例えば Bash なら `./node_modules/.bin/markvspec --version` です。

以上は既存の版を調べる方法です。`npx` で版を指定して実行する場合は、必要なパッケージを取得することがあります。例えば 0.9.2 に固定した検証には次の確認方法を使います。

```bash
npx @markvspec/cli@0.9.2 --version
```

次は最新版を指定して起動する例です。結果はそのとき `@latest` で起動した CLI の版です。手元の固定版や VS Code の拡張機能の版とは異なることがあります。

```bash
npx @markvspec/cli@latest --version
```

拡張や作成支援スキルと結果が異なる場合は、[各ツールの版と復旧手順](../manual/upgrade.md)を確認してください。

### 検証

一画面だけ検証する場合は、原文のあるフォルダーでファイル名を指定します。

```bash
npx @markvspec/cli@latest validate form-submit-flow.vspec.md
```

画面をまとめて確認するときは、対象の仕様書だけを入れた `screens` フォルダーの**一つ上**で実行します。`screens` を指定すると、直下とサブフォルダーの両方を検証します。`"screens/**/*.vspec.md"` では直下が抜けるので、[入力の違い](#入力と出力)を確認してください。

```bash
npx @markvspec/cli@latest validate screens --fail-on-warnings
```

指定したすべての対象を合わせて、一致するファイルが **0 件** の場合、`validate` は `No MarkVSpec files matched the input.` と表示し、終了値 **1** を返します。`--fail-on-warnings` がなくても失敗です。集計に `Validated 1 file(s)` と出ても、エラーになった入力指定の分を数えており、画面を1件検証できたという意味ではありません。

複数指定のうち一部のパターン（glob）が 0 件でも、他に一致するファイルがあれば成功することがあります。`--fail-on-warnings` でも変わりません。各パターンに必ず対象があることを確かめるには、パターンごとに `validate` を実行してください。

ソースファイルを解析、検証し、構文上の不足や参照の問題を確認します。警告でも CI を
失敗させたい場合は `--fail-on-warnings` を付けます。

[部分画面の状態対応](../manual/reuse.md)を検査するには、対応を書いた親画面を
指定します。例えば `idle: loaded` の右辺を子に存在しない `ready` にすると、
`references missing partial state ready` という警告が親の対応行に出ます。
子の `## States` と照合して右辺を修正します。参照先ファイルが見つからない場合は、
先に `references.partials` のパスを確認してください。

共通テンプレート自体の診断は、テンプレートのファイル名と行番号で確認できます。
同じ定義を複数の画面から参照しても、1回の `validate` で同じ診断を数えるのは1回です。
未定義の Slot に内容を渡すなど、合成時に生じる問題は画面ごとに確認します。

<div id="入力診断"></div>

### 企画文書の入力診断

```bash
npx @markvspec/cli@latest diagnose input requirements.md
```

AI に MarkVSpec ソースの作成や修正を依頼する前に、元になる企画文書の準備状況を
JSON レポートとして出力します。レポートが `high-risk` の場合は 0 以外の終了コードになります。
`diagnose input brief.md notes.md` のように複数指定すると、標準出力の JSON は各レポートを入力順に並べた `reports` 配列を持ちます。1件でも `high-risk` なら終了値は 1、それ以外は 0 です。

例えば「ログイン画面を作る。」の一文だけを診断すると、`readinessLevel` は `high-risk` です。`axes` のうち `id` が `users-flow` の項目では、`missing` に「利用者」「シナリオ」「業務フロー」が並びます。誰が何のためにログインし、失敗したらどうするかを追記して、もう一度診断します。

### HTML・PDF の形式と関連画面

この節の `markvspec` は手元の CLI を指します。`npx` で実行する場合は、以下のコマンドの先頭の `markvspec` を `npx @markvspec/cli@latest` など、確認する版の指定に置き換えます。

`markvspec --help` に `--format` がなければ、形式の指定は省き、以下の [HTML](#html-出力) または [PDF](#pdf-出力) の例を使います。v0.9.2 は通常形式だけに対応しています。

対応版では `export html` と `export pdf` に限り、次のどちらかを一度だけ指定できます。どちらも出力先の `--out` が必要です。

- `--format classic`（省略時）では通常形式の `<base>.html` または `<base>.pdf` を作ります。
- `--format handoff` では画面設計書の `<base>.handoff.html` または `<base>.handoff.pdf` を作ります。入力を明示します。`--messages` は併用できません。PDF の生成用 HTML は残りません。

例えば [07-project-documents](https://github.com/wamukat/markvspec/tree/main/examples/07-project-documents) 一式のフォルダーで、ダッシュボードと設定画面の間にデータの受け渡しが定義されているか調べるには、次を実行します。

```bash
markvspec export html screens/account-dashboard.vspec.md --format handoff --related screens/account-settings.vspec.md --out review
```

`--related` を使うと、成功時には出力先の代わりに `Exported / 出力完了` と表示されます。`review/account-dashboard.handoff.html` を開き、末尾の **6 Transfers across screens**（関連画面の受渡し）を見ます。この例では両画面の ID が並び、受け渡しの宣言はないと表示されます。画面間の矢印を確認するには[プロジェクト索引](../manual/project.md)を使います。

`--related` は画面設計書形式で起点の画面ファイルを一つ指定した場合だけ使えます。関連画面ごとに `--related <画面ファイル>` を繰り返せます。同じファイルの重複指定はできません。プロジェクト索引、テンプレート、部分画面も関連画面には指定できません。

### HTML 出力

```bash
npx @markvspec/cli@latest export html form-submit-flow.vspec.md --out markvspec-html
npx @markvspec/cli@latest export html screens --out markvspec-html
```

プレビューと共有に使える静的 HTML を出力します。

プロジェクトの画面本文と遷移図のどちらを配布できるかは、[出力別の収録範囲](file-format.md#project-outputs)で確認できます。
入力ごとに HTML を1件出力します。通常形式では標準出力に診断と出力先が表示されます。生成後もエラーがあれば終了値は 1、なければ 0 です。`Exported 1 HTML file(s).` と表示されても、終了値が 1 なら配布を止めます。診断を直して新しい出力先に作り直し、[配布するファイルを確認](../manual/share.md#配布するファイルを選ぶ)してください。

参照先のファイルと行番号は[診断表](output.md#diagnostics)で確認できます。

### PDF 出力

次の2例はそれぞれ単体と一括の出力です。配布用には、[検査から PDF 作成までの手順](../manual/share.md#一画面だけ検査する)を使います。

```bash
npx @markvspec/cli@latest export pdf form-submit-flow.vspec.md --out markvspec-pdf
npx @markvspec/cli@latest export pdf screens --out review-02
```

PDF 出力には [Chrome 互換ブラウザ](../manual/share.md#pdf-を作れないとき)が必要です。
CLI はディスクに保存したファイルを読み、入力ごとに PDF を1件作ります。[複数画面を一冊にまとめる](../manual/project.md#二画面を一冊の-pdf-にして渡す)には、フォルダーの代わりにプロジェクト索引を指定します。通常形式では標準出力に診断と出力先が表示されます。生成後もエラーがあれば終了値は 1、なければ 0 です。

配布前に[リンク、代替テキスト、改ページ](output.md#print)を確認します。

再出力に失敗しても前回の PDF が残ることがあります。ファイルがあるだけで成功と判断せず、エラー時は配布を止めてください。

通常形式では、CLI は `<base>.pdf` と同じ場所に、生成用の `<base>.pdf-source.html` を残します。出力先を再利用しても、今回対象外の PDF は消えません。毎回新しい出力先を使い、終了コードが 0 のときだけ、予定した入力と出力パスを照合して [配布する PDF を選びます](../manual/share.md)。

### 文書一覧出力

[プロジェクトの実習](../manual/project.md)で作った索引を使う場合は、`account` フォルダーで実行します。手元の索引を使う場合は、以下の `site.vspec.project.md` をそのファイル名に置き換えてください。

```bash
npx @markvspec/cli@latest export document-list site.vspec.project.md --out markvspec-docs
```

1つのプロジェクトインデックスファイルから `<out>/document-list.md` を生成します。入力は
`screens:` と任意の `templates:` を持つ `.vspec.project.md` です。任意のディレクトリを
自動走査するコマンドではありません。

文書一覧には次の行が含まれます。

- プロジェクトファイルに列挙された画面の `Screen` 行。
- プロジェクトファイルに列挙されたテンプレートの `Template` 行。
- 宣言済み `references.partials` から到達できる部分画面の `Partial` 行。

出力テーブルの列は `No.`、`Kind`、`ID`、`Title`、`Summary`、`Route`、
`Last Updated`、`File`、`Diagnostics` です。`Diagnostics` は詳細本文ではなく、
`0 errors / 0 warnings` のような件数要約です。`Last Updated` は[各版の `date` を比較した結果](history.md#rendering)です。日付に警告がある場合は原文も確認してください。

レビュー担当者が画面、テンプレート、部分画面の一覧を確認したい場合は、この出力を使います。
プロジェクトの意図、メモ、文書一覧、遷移図を一緒に読みたい場合はプロジェクトプレビューを使います。
プロジェクト文書の長い概要文やメモ本文は `document-list.md` には含めません。

プロジェクトプレビューと `document-list` の両方に使えるソース例は
[`examples/07-project-documents/`](../../../examples/project/account-project.html)
を参照してください。
標準出力に診断と出力先が表示されます。生成後もエラーがあれば終了値は 1、なければ 0 です。

### プロジェクトサマリ出力

```bash
npx @markvspec/cli@latest export project-summary . --out reports
npx @markvspec/cli@latest export project-summary screens --out reports
npx @markvspec/cli@latest export project-summary site.vspec.project.md --out reports
```

操作、遷移、診断を Markdown で確認するには `project-summary` を使います。
VS Code で図を確認するにはプロジェクトプレビュー、プロジェクト定義から
文書種別を横断する簡潔な一覧を作るには `document-list` が適しています。

ディレクトリ、引用符で囲んだファイル名のパターン（glob）、プロジェクト定義のいずれか1つを指定します。
定義を直接指定すると画面の選択と順序を保持します。自動収集では `.vspec.md` を
パス順に読み、プロジェクト定義、配下の出力先、`.git`、`node_modules`、`build`、
`dist`、`out`、`output`、`coverage`、`_site`、`export`、`exports` を除外します。
画面数に含めるのは `type: screen` のみです。テンプレートと参照先の部分画面は別表に載ります。

出力先は `<out>/project-summary.md` です。各画面の ID、タイトル、ルート、任意の
ステータス、ファイル、概要、History の末尾の変更日・作成者・版、操作、ソースの診断件数を
掲載します。内部・外部・参照先不明の遷移とプロジェクト全体の診断も確認できます。
URL から画面 ID を特定する条件は[プロジェクト文書](../manual/project.md)を参照してください。

画面一覧の `Screen diagnostics` 列は画面単体を解析した結果だけを集計します。
ほかの文書を参照する検査は全体の `Diagnostics` 節で確認してください。
例えば、上の `idle: ready` の警告は対応を書いた親のファイルと行に出ます。
共通テンプレートに書いた同じ定義の診断は、参照画面の数によらず1回だけ載ります。
部分画面のファイル自体がない場合は参照エラーが出ます。

画面 ID の重複はエラー、ルート重複は警告です。
集計結果は `project-summary.md` にまとまります。標準出力に診断と出力先が表示されます。生成後もエラーがあれば終了値は 1、なければ 0 です。警告だけでも `--fail-on-warnings` 指定時は 1 です。

Transitions の行き先が想定と異なる場合は、[画面 ID と URL の照合規則](actions.md#navigation)を確認し、Diagnostics で重複候補を調べます。

<div id="小さな例"></div>

<div id="検証後の-html-出力と文書一覧出力の例"></div>

## 単体の検証と HTML 出力、プロジェクト索引からの文書一覧出力

Bash では `&&` でつなぐと、検証が警告やエラーで失敗した時点で止まります。修正してから先頭行に戻ります。

```bash
npx @markvspec/cli@latest validate form-submit-flow.vspec.md --fail-on-warnings &&
npx @markvspec/cli@latest export html form-submit-flow.vspec.md --out markvspec-html
```

プロジェクトの文書一覧は、[索引と参照先一式](../manual/project.md)を用意し、作例の `account` フォルダーに移動し、次のコマンドで出力します。

```bash
npx @markvspec/cli@latest export document-list site.vspec.project.md --out markvspec-docs
```

## 入力と出力

<!-- markvspec-coverage:external-input.cli-options -->

`evaluate` と `diagnose input` は標準出力に JSON を返します。出力先の指定は不要です。

`export` は HTML、PDF、文書一覧、プロジェクトサマリのいずれも出力先 `--out <dir>`（短縮形 `-o <dir>`）が必須です。例えば `export html form-submit-flow.vspec.md -o out` は `out/form-submit-flow.html` を作ります。

`screens/main.vspec.md` と `screens/mobile/form.vspec.md` がある場合、入力の指定によって処理対象が変わります。

| 入力 | `validate`・`export html`・`export pdf` | `export project-summary` |
| --- | --- | --- |
| `screens` | 両方 | 両方 |
| `"screens/*.vspec.md"` | 直下の main だけ | 直下の main だけ |
| `"screens/**/*.vspec.md"` | 下位の form だけ | 両方 |

`validate` で一致が0件の場合の診断と終了値は[検証](#検証)を参照してください。検証と出力では、最後のパターンに一致するファイルが下位に一つでもあれば、直下の画面が抜けても成功することがあります。全画面を扱う場合はフォルダー名を指定してください。プロジェクトサマリの対象には[別の除外規則](#プロジェクトサマリ出力)もあります。

- `--messages markvspec.messages.yml` を付けるのは、通常形式で出力ラベルを変更する辞書を用意した場合だけです。
- `validate`、`export html`、`export pdf` はファイル、ディレクトリ、glob を受け取ります。
- `validate` と通常形式の HTML・PDF では、入力を省略すると現在のディレクトリから `.vspec.md` / `.vspec.project.md` を探します。画面設計書形式では入力を明示します。スクリプトではファイルやフォルダー、または対象を絞るパターンを指定してください。
- ディレクトリ / glob の展開では `.git` と `node_modules` を除外します。
- 通常形式では `export html` は `<base>.html`、`export pdf` は `<base>.pdf` を出力します。
- `login.vspec.md` は `login.html` / `login.pdf` になります。
- `admin.vspec.project.md` は `admin.project.html` / `admin.project.pdf` になります。
- `vspec.project.md` は `vspec.project.html` / `vspec.project.pdf` になります。
- 複数の入力が同じ出力名になる場合は、片方を上書きせず出力を失敗させます。

<div id="評価"></div>

<div id="画面の条件と表示する値の評価"></div>

## evaluate で画面の条件と値を JSON で確認する

`evaluate <screen> [snapshot.json]` は画面1件を読み、JSON を標準出力に返します。スナップショットを省略すると `{}` です。評価結果の `status` が `invalid` なら終了値は 1、情報不足の `unknown` を含む他の結果は 0 です。例えば [Listing](../../../examples/showcase/listing.html) で `{}` は受信内容が不明、`{"query":""}` は既定の1ページ目、`{"query":"page="}` は不正値です。

| スナップショットの入力 | 照合する出力 |
| --- | --- |
| [入口](actions.md#entry-points)の `point`、`query` | `input` の受信結果。初回処理の `branch`、`discarded` は `initialization` に反映 |
| `model`、`state`、`phase`、`rule` | [判定](rules.md)の `results`、`visibility`、`validations` |
| `view`、[要素](elements.md)の `edits` | `display` の表示値と未評価の理由 |
| `elements`、繰り返しの `rows` | `requests` の送信内容 |
| [受け渡し](actions.md#ケースごとの画面間データ)の `transferCase`、`handoffs` | `transfer` の反映結果と消費後の値 |

`markvspec evaluate screen.vspec.md snapshot.json` は JSON の `{"query":"page=00&sortJoken=1"}` などを受信して結果を出力します。URL のクエリ文字列を指定する `query` を省くと、判定に必要な情報が不足しているものとして扱います。空文字列なら、キーがないと判定します。`point` で評価対象の入口を指定します。省略時は `GET route`（GET で画面を開く入口）です。通信は行いません。

### 入力欄の元の値と編集値を比べる

`edits` には、要素 ID ごとに編集後の**文字列**を指定します。名前の欄を空にした場合と、一度も編集していない場合を区別してみましょう。

[decisions.vspec.md](https://raw.githubusercontent.com/wamukat/markvspec/v0.9.2/examples/08-contracts/decisions.vspec.md) を保存し、同じフォルダーに次の JSON を `name.json` として保存します。

```json
{
  "model": {"profile": {"name": "Alice", "caption": "Name"}},
  "edits": {"E-Name": ""}
}
```

そのフォルダーで次のコマンドを実行します。

```bash
npx @markvspec/cli@0.9.2 evaluate decisions.vspec.md name.json
```

出力の `display` 配列で `id` が `E-Name`、`property` が `value` の項目を探します。`result.value` は元の式の値 `"Alice"` のまま、隣の `edit` は空文字列です。次に `edits` の行と直前の行末のカンマを削除して保存し、再実行します。今度は `edit` がありません。

`"edits": {"E-Name": {"value": ""}}` のように値をオブジェクトで囲むのは誤りです。0.9.2 ではそのオブジェクトがそのまま `edit` に出ます。3通りとも終了値は 0 です。名前以外の判定に使う `model.profile.code` などを省いているため、全体の `status` は `unknown` になります。

<div id="090-で完了案内を評価する"></div>

### 完了画面の案内を評価する

申込画面から確認画面を経て完了画面に渡った値で、どの案内が表示されるかを調べます。

作業フォルダーに `receipt` フォルダーを作り、次の4ファイルを名前を変えずに保存します。

- **画面仕様書**　[enroll.vspec.md](https://raw.githubusercontent.com/wamukat/markvspec/v0.9.2/examples/08-contracts/enroll.vspec.md)、[review.vspec.md](https://raw.githubusercontent.com/wamukat/markvspec/v0.9.2/examples/08-contracts/review.vspec.md)、[receipt.vspec.md](https://raw.githubusercontent.com/wamukat/markvspec/v0.9.2/examples/08-contracts/receipt.vspec.md)。画面間の受け渡しを検証するため、3画面とも必要です。
- **入力データ**　[receipt-email.json](https://raw.githubusercontent.com/wamukat/markvspec/v0.9.2/examples/08-contracts/receipt-email.json)。完了画面に渡す値が入っています。

作業フォルダーでターミナルを開き、次のコマンドを実行します。Bash で3画面をまとめて検証し、成功した場合だけ入力データを使って完了画面を評価します。作例と同じ版の CLI を指定しています。

```sh
npx @markvspec/cli@0.9.2 validate "receipt/*.vspec.md" --fail-on-warnings &&
npx @markvspec/cli@0.9.2 evaluate receipt/receipt.vspec.md receipt/receipt-email.json
```

[Receipt](../../../examples/showcase/receipt.html) の `first` に番号が `null` の完了情報を渡します。`results.notice.value` は `email`、`results.showError.value` は `true`、消費後の `transfer.handoffs` は空です。JSON をコピーして `number` キーを削除すると、必須の値が未供給になり `invalid` になります。

<div id="表示メッセージ"></div>

## HTML・PDF の表示ラベル

<!-- markvspec-coverage:external-input.renderer-message-resolution -->

出力の言語は仕様書の [Front Matter](configuration.md#front-matter) に `locale: ja` などと書きます。通常形式の HTML と PDF では `--messages <path>` で出力ラベルを変更できます。標準出力の `messages:` で使用したファイルを確認し、意図したラベルが出ない場合は[辞書の探索順と対応キー](configuration.md#renderer-message-files)を確認します。

## PDF 環境

手元で試すには、[PDF 出力](#pdf-出力)の単体の例を実行します。終了コードが 0 で、`markvspec-pdf/form-submit-flow.pdf` を開けることを確認します。

CI でもヘッドレス実行用に[対応ブラウザー](../manual/share.md#pdf-を作れないとき)をインストールしてください。

<div id="注意点"></div>

## CI での実行順と文書一覧の入力条件

- CLI は作成用ソースとして JSON を要求しません。入力は `.vspec.md` または `.vspec.project.md` です。
- CI ではまず `validate` を実行し、成功したソースだけを出力します。
- `export document-list` はプロジェクトインデックスファイルを1つだけ受け取り、`<out>/document-list.md` を書き出します。
- VS Code 拡張から HTML/PDF を出力できる場合、個人作業では拡張の出力の方が簡単です。


## 関連ページ

- [HTML・PDF の読み方と出力仕様](./output.md)
- [外部入力と設定](./configuration.md)
- [ファイル形式](./file-format.md)
- [セクション](./sections.md)
- [制限事項](./limitations.md)
- [Hello Screen](../../../examples/showcase/hello-screen.html)
