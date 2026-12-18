# プレビュー

VS Code で Markdown とプレビューを並べて画面を確認します。[最初の画面](./first-screen.md)で変えたボタンの文言を確認し、プレビューから見出しの編集箇所に戻ってみましょう。

## 開く

<div id="step-1-ソースを開く"></div>

<div id="step-2-コマンドパレットを開く"></div>

<div id="step-3-プレビューコマンドを実行する"></div>

VS Code で `hello.vspec.md` を開き、**F1** でコマンドパレットを開きます。`MarkVSpec: Open Preview` を選びます。

![コマンドパレットで MarkVSpec: Open Preview を選択](../../assets/walkthrough/open-command.png)

右側の **状態ビュー → mobile → idle** で「Hello MarkVSpec」の下にあるボタンを見ます。左側で `label` を「Next」に変えると、右側も「Next」になります。変更前なら「Continue」です。

![左の label と右のボタンがどちらも Next](../../assets/walkthrough/next-ja.png)

変わらない場合は保存して `MarkVSpec: Refresh Preview` を実行します。

<div id="プレビューから原稿へ戻る"></div>

## プレビューから編集箇所に戻る

見出しを直すには、ワイヤーフレームの下の **画面要素サマリー** を探します。

![番号/ID 列の先頭にある E-Title](../../assets/walkthrough/jump-ja.png)

状態別表示の要素表で `E-Title` にポインターを合わせます。「ダブルクリックまたは Enter でソースへ移動」と表示されたら、ダブルクリックするか、フォーカスを合わせて Enter を押します。ファイルの `### E-Title Heading` が選択されます。

![左側で見出しの定義が選択され、その下に label がある](../../assets/walkthrough/heading.png)

状態遷移図の見出しなど、移動の案内がない場所や「ソース位置を利用できません」と出る場所からは移動できません。VS Code の「問題」パネルで診断を選び、対象ファイルの該当行を開きます。診断がなければ、ファイルで ID を検索します。

## 見る場所

- ソースの見出しがプレビューのセクションになる。
- レイアウトグループはワイヤーフレームのまとまりとして表示される。
- 要素は種類、`label`、`variant`、`tone` などの意味情報として表示される。
- アクションはトリガー、処理、ケースの流れとして表示される。

## プレビューで確認する判断

プレビューは細かな見た目を確認するための画面ではありません。次のような仕様上の抜けや誤解を見つけるために使います。

- 画面の主要な要素が `Elements` にそろっているか。
- `Layout` の `Items` が、読み手に伝わる順番になっているか。
- `variant: primary` のアクションが画面の主操作として妥当か。
- `tone: danger` や `tone: warning` が、状態やメッセージの意図と合っているか。
- アクションの `#### From`、`#### Pn: Process ...`、`case:` が、状態遷移として読めるか。

文言や構造を変えたら、保存してプレビューを見直します。Markdown の差分とプレビューの見え方を
セットで確認すると、レビュー担当者が仕様変更を追いやすくなります。

## 警告の確認を試す（任意）

ここからは練習用の `hello.vspec.md` で警告を出し、修正して元に戻します。

### 警告の場所を確認する

試しに `## Layout: mobile` を `## Layout` に変えて保存します。上部のオレンジ色の数字が警告の件数です。

![警告が2件あるときのツールバー](../../assets/walkthrough/warnings-ja.png)

エラーや警告があるときは、プレビュー上部の件数をクリックします。該当箇所が強調されていれば、最初の箇所までスクロールします。エラーに `Line` ボタンがあれば、クリックしてその行を開けます。配置表の行からは親のレイアウトに戻ることがあるので、参照先の ID も確認します。

### 修正候補を確認する

診断のある行でクイック フィックスを開きます。この例では画面幅の区分（viewport）が必要だと警告されます。他に区分の指定がないため、手で `## Layout: mobile` に戻します。

保存すると警告の件数が消えます。

![区分を戻した後の警告がないツールバー](../../assets/walkthrough/restored-ja.png)

次の修正候補は英語の診断文に対応します。プロジェクト索引（`.vspec.project.md`）は対象外です。Hello Screen のように `locale: ja` の場合、区分と起動元の診断は日本語になるため、この2件は手で直します。レイアウト直下の参照の診断は英語のままなので、移動の候補を使えます。

- **区分のない `## Layout`**　同じファイルの他のレイアウト見出しで指定した区分が `mobile` の1種類だけなら、`Change to ## Layout: mobile` が表示されます。指定がない場合や複数種類ある場合は候補が出ません。
- **レイアウト直下の参照**　親を特定できる `- E-Title` などの単独の要素・レイアウト参照は、`#### Items` の先頭に移せます。移した後の順番を確認します。
- **起動元のないアクション**　対象の見出しで `page.load` を追加できます。画面を開いたときに実行する場合だけ選びます。ボタン操作なら、ボタンの `action` を確認します。

修正後に保存し、診断と表示を再確認します。ほかの操作は [VS Code コマンド](#vs-code-コマンド)で確認できます。

## プレビューが期待通りでないとき

- 画面に出ない要素は、`Layout` の `Items` から参照されているか確認する。
- ボタンの意図が見えない場合は、`action: A-*` と `## Actions` の ID が一致しているか確認する。
- 状態依存の表示は、`visible when`、`disabled when`、状態名の綴りを確認する。
- 構文が曖昧な場合は [リファレンス](../reference/index.md) で正確な書き方を確認する。

## プロジェクトプレビュー

プロジェクトプレビューは、まとめて確認したい画面とテンプレートを
`.vspec.project.md` に明示的に列挙している場合に使います。このファイルがプロジェクトの索引です。作業フォルダー内のほかの `.vspec.md` は自動では追加されません。

次はログイン画面と設定画面を並べる**書式例**です。手元で試す場合はこの抜粋を貼り付けず、下の[作例一式](#account-preview)を使います。

```markdown markvspec-skip reason=project-file-example
---
id: PRJ-ACCOUNT
type: project
title: Account Project
screens:
  - id: SCR-LOGIN
    path: screens/login.vspec.md
  - id: SCR-SETTINGS
    path: screens/settings.vspec.md
templates:
  - id: TPL-ACCOUNT-SHELL
    path: templates/account-shell.vspec.md
---

# PRJ-ACCOUNT Account Project

アカウント関連画面をまとめて確認するためのプロジェクトです。

## Notes

ナビゲーションと共通シェルの変更を同じ場所で確認します。
```

<div id="account-preview"></div>

### ダッシュボードから設定画面への遷移を確かめる

1. [作例のフォルダー構成](../guide/project-documents.md#コピーできる例)に沿って、`examples/07-project-documents` をフォルダーごと用意します。[索引ファイル](https://github.com/wamukat/markvspec/blob/main/examples/07-project-documents/account-project.vspec.project.md)だけを空のフォルダーに置くと、画面2件と共通枠1件を読み込めません。索引と同じ階層に `screens/`、`templates/`、部分画面のある `partials/` を置き、中のファイル名と位置を保ちます。
2. VS Code で `account-project.vspec.project.md` を開き、**F1** で `MarkVSpec: Open Preview` を選びます。
3. 画面が2件、テンプレートが1件あり、参照先のエラーがないことを確認します。遷移図で **Account Dashboard** から **Account Settings** への矢印をたどり、遷移表の **A1 Open settings** の行で行き先が `SCR-ACCOUNT-SETTINGS` か確認します。

プロジェクトプレビューには次が表示されます。

- プロジェクトの ID、タイトル、冒頭の説明。
- `## Notes` などの節に書いたメモ。
- テンプレートの一覧と読み込み状況。
- 画面の一覧。各画面の ID、タイトル、ルート、ファイルのパスを確認できます。
- 各画面の `navigate:` から作る画面遷移図。
- アクション、遷移元の状態、処理結果、遷移先の種類と画面 ID や URL などを示す遷移表。
- ファイルの欠落、画面 ID の重複、ルートの競合、遷移先の不明といった問題の診断結果。

個別の画面を詳しく見るには、その画面の `.vspec.md` を開きます。状態ごとのワイヤーフレームや、要素とアクションの詳細を確認できます。

| 機能 | 使いどころ | 出力 |
| --- | --- | --- |
| プロジェクトプレビュー | VS Code でプロジェクトの目的、画面とテンプレートの一覧、遷移図、診断結果を確認したい。 | プレビュー画面 |
| VS Code の Static HTML | プロジェクトの全体像を共有したい。 | 概要、メモ、一覧、遷移図と遷移表 |
| CLI の HTML / PDF | 一覧にある画面の仕様も共有したい。 | 各画面の仕様を含む HTML または PDF |
| `export document-list` | 画面、テンプレート、参照する部分仕様を一覧にしたい。 | `document-list.md` |
| `export project-summary` | ディレクトリ内のファイルをまとめて調べたい。 | `project-summary.md` |

プロジェクトプレビューに表示される範囲はプロジェクト索引で決まります。ディレクトリ全体を調べるには [CLI](../reference/cli.md) を使います。

<div id="vs-code-commands"></div>

## VS Code コマンド

<!-- markvspec-coverage:external-input.vscode-commands -->

これらのコマンドはコマンドパレットから実行できます。表示名は `MarkVSpec: <title>` です。

| コマンド | 使いどころ |
| --- | --- |
| `MarkVSpec: Open Preview` | 現在の `.vspec.md` または `.vspec.project.md` のライブプレビューを開く、または表示中のプレビューに戻る。 |
| `MarkVSpec: Format Structure` | 仕様書の対象の節で空行を整え、行末の空白を削る。[整形前後の確認](#format-structure)を参照。 |
| `MarkVSpec: Export Static HTML` | 現在の画面またはプロジェクトファイルから、単体で開ける HTML レビュー成果物を書き出す。 |
| `MarkVSpec: Export PDF` | 互換ブラウザがある環境で、現在の画面またはプロジェクトファイルから PDF レビュー成果物を書き出す。 |
| `MarkVSpec: Refresh Preview` | 自動更新を止めている、更新が遅れている、または仕様書やラベル辞書の変更が反映されない場合に、現在のプレビューを強制的に再描画する。 |

編集中は `Open Preview` を使い、表示中のプレビューを手動で再読み込みしたいときは
`Refresh Preview` を使います。共有用の成果物が必要な場合は `Export Static HTML` または
`Export PDF` を使います。

<div id="format-structure"></div>

### 整形前後の空白を比べる

`MarkVSpec: Format Structure` は開いているファイルを書き換えます。対象は `States`、`Layout`、`Elements`、`Actions`、`Validations`、`Field Validations`、`Cross-field Validations`、`Business Rules`、`Error Codes`、`Slots`、`Slot` です。箇条書きの字下げや表の列はそろえませんが、説明文や表でも行末の空白は削ります。**Markdown の強制改行に使う行末の半角スペース2個も消えます。**

1. 練習用のコピーで、`## Elements` 内の `### E-Title Heading` の下と、ファイル末尾に追加した `## Notes` の下に説明を2行ずつ書きます。各説明の1行目の末尾に半角スペースを2個入れます。保存後も空白が残ることを確認します。
2. コマンドパレットから `MarkVSpec: Format Structure` を実行します。再び保存する前に、コマンドパレットで「保存済みと比較」を検索して実行します。差分で行末の空白が見えない場合は、設定の `diffEditor.ignoreTrimWhitespace` をオフにします。
3. `Elements` の説明では行末の空白が消え、対象外の `Notes` では残ります。節の境目の空行も確認します。必要な改行が失われたら、元に戻すか、空白を補ってから保存します。

## 次

- [出力](./export.md)
- [ファイル形式](../reference/file-format.md)
