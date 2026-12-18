# VS Code の操作

<!-- markvspec-coverage:reference.page.vscode -->

[拡張機能を入れた VS Code](../manual/editor.md) で、対象の仕様書のタブを選びます。**F1** を押して `MarkVSpec:` と入力し、目的のコマンドを選んでください。CLI のインストールは不要です。

<div id="vs-code-commands"></div>

## VS Code コマンド

<!-- markvspec-coverage:external-input.vscode-commands -->

| コマンド | 使いどころ |
| --- | --- |
| `MarkVSpec: Open Preview` | 現在の `.vspec.md` または `.vspec.project.md` のライブプレビューを開く、または表示中のプレビューに戻る。 |
| `MarkVSpec: Format Structure` | 仕様書の対象の節で空行を整え、行末の空白を削る。[整形前後の確認](#format-structure)を参照。 |
| `MarkVSpec: Export Static HTML` | 現在の画面またはプロジェクトファイルから、ブラウザで読める設計書を書き出す。 |
| `MarkVSpec: Export PDF` | 互換ブラウザがある環境で、現在の画面またはプロジェクトファイルから 印刷用の設計書を書き出す。 |
| `MarkVSpec: Refresh Preview` | 自動更新を止めている、更新が遅れている、または仕様書やラベル辞書の変更が反映されない場合に、現在のプレビューを強制的に再描画する。 |

表示だけを更新するには **Refresh Preview** を使います。**Format Structure** は編集中のファイルを書き換えます。

<div id="format-structure"></div>

### 整形前後の空白を比べる

**Format Structure** は認識した節の空白を整えます。未知の節とその内容は原文に残ります。整形後に残った記述が図や表に出るとは限りません。保存前にファイルの差分と診断を確認します。

`MarkVSpec: Format Structure` は開いているファイルを書き換えます。対象は `States`、`Layout`、`Elements`、`Actions`、`Validations`、`Field Validations`、`Cross-field Validations`、`Business Rules`、`Error Codes`、`Slots`、`Slot` です。箇条書きの字下げや表の列はそろえませんが、説明文や表でも行末の空白は削ります。**Markdown の強制改行に使う行末の半角スペース2個も消えます。**

1. 練習用のコピーで、`## Elements` 内の `### E-Title Heading` の下と、ファイル末尾に追加した `## Notes` の下に説明を2行ずつ書きます。各説明の1行目の末尾に半角スペースを2個入れます。保存後も空白が残ることを確認します。
2. コマンドパレットから `MarkVSpec: Format Structure` を実行します。再び保存する前に、コマンドパレットで「保存済みと比較」を検索して実行します。差分で行末の空白が見えない場合は、設定の `diffEditor.ignoreTrimWhitespace` をオフにします。
3. `Elements` の説明では行末の空白が消え、対象外の `Notes` では残ります。節の境目の空行も確認します。必要な改行が失われたら、元に戻すか、空白を補ってから保存します。

<div id="quick-fixes"></div>

## 診断から修正する

VS Code の「問題」パネルで診断を選び、ファイルと行を確認します。プレビューのエラーに **Line** ボタンがある場合は、そこからも開けます。診断のある行でクイック フィックスを開きます。

次の修正候補は英語の診断文に対応します。プロジェクト索引（`.vspec.project.md`）は対象外です。`locale: ja` の場合、区分と起動元の診断は日本語になるため、この2件は手で直します。レイアウト直下の参照の診断は英語のままなので、移動の候補を使えます。

- **区分のない `## Layout`**　同じファイルの他のレイアウト見出しで指定した区分が `mobile` の1種類だけなら、`Change to ## Layout: mobile` が表示されます。指定がない場合や複数種類ある場合は候補が出ません。
- **レイアウト直下の参照**　親を特定できる `- E-Title` などの単独の要素・レイアウト参照は、`#### Items` の先頭に移せます。移した後の順番を確認します。
- **起動元のないアクション**　対象の見出しで `page.load` を追加できます。画面を開いたときに実行する場合だけ選びます。ボタン操作なら、ボタンの `action` を確認します。

修正後は保存し、[警告の件数と表示](../manual/editor.md#一つの書き間違いで診断が二つ出たら)を確認します。

<div id="project-outputs"></div>

## 複数の画面を確認・共有する

[プロジェクト索引](../manual/project.md)を開いた場合は、一覧と遷移図だけを渡すか、各画面の本文も渡すかで選びます。

| 機能 | 使いどころ | 出力 |
| --- | --- | --- |
| プロジェクトプレビュー | VS Code でプロジェクトの目的、画面とテンプレートの一覧、遷移図、診断結果を確認したい。 | プレビュー画面 |
| VS Code の Static HTML | プロジェクトの全体像を共有したい。 | 概要、メモ、一覧、遷移図と遷移表 |
| VS Code の Export PDF または CLI の HTML / PDF | 一覧にある画面の仕様も共有したい。 | 各画面の本文を含む設計書 |
| `export document-list` | 画面、テンプレート、参照する部分仕様を一覧にしたい。 | `document-list.md` |
| `export project-summary` | フォルダー全体や索引の遷移と診断を調べたい。 | `project-summary.md` |

[VS Code での保存手順](../manual/editor.md#複数の画面をまとめて渡す)と [CLI のコマンド一覧](./cli.md)で、選んだ形式の出力方法を確認できます。
