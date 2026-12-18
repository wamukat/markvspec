# プレビュー

[最初の画面](./first-screen.md)で変えたボタンの文言を確認し、プレビューから見出しの編集箇所に戻ってみましょう。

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

文言や構造を変えたら、保存してプレビューを見直します。Markdown の diff とプレビューの見え方を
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

- **区分のない `## Layout`**　同じファイルの他の Layout 見出しで指定した区分が `mobile` の1種類だけなら、`Change to ## Layout: mobile` が表示されます。指定がない場合や複数種類ある場合は候補が出ません。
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
`.vspec.project.md` に明示的に列挙している場合に使います。workspace 内のすべての
`.vspec.md` を自動 discovery する機能ではありません。プロジェクトファイルが明示的な
index です。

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

`.vspec.project.md` を開き、同じコマンドを実行します。

```text
MarkVSpec: Open Preview
```

リポジトリには、そのままコピーできるプロジェクト例として
[`examples/07-project-documents/account-project.vspec.project.md`](https://github.com/wamukat/markvspec/blob/main/examples/07-project-documents/account-project.vspec.project.md)
があります。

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
| Project preview | VS Code でプロジェクトの目的、画面とテンプレートの一覧、遷移図、診断結果を確認したい。 | プレビュー画面 |
| VS Code の Static HTML | プロジェクトの全体像を共有したい。 | 概要、メモ、一覧、遷移図と遷移表 |
| CLI の HTML / PDF | 一覧にある画面の仕様も共有したい。 | 各画面の仕様を含む HTML または PDF |
| `export document-list` | 画面、テンプレート、参照する部分仕様を一覧にしたい。 | `document-list.md` |
| `export project-summary` | ディレクトリ内のファイルをまとめて調べたい。 | `project-summary.md` |

プロジェクトプレビューに表示される範囲はプロジェクト索引で決まります。ディレクトリ全体を調べるには [CLI](../reference/cli.md) を使います。

## VS Code コマンド

<!-- markvspec-coverage:external-input.vscode-commands -->

これらのコマンドはコマンドパレットから実行できます。表示名は `MarkVSpec: <title>` です。

| コマンド | 使いどころ |
| --- | --- |
| `MarkVSpec: Open Preview` | 現在の `.vspec.md` または `.vspec.project.md` のライブプレビューを開く、または表示中のプレビューに戻る。 |
| `MarkVSpec: Format Structure` | レビュー前に、開いているソースの認識済み MarkVSpec 構造だけを整理する。一般的な Markdown formatter ではありません。文章、未知のセクション、Markdown tables、list indentation は保持します。 |
| `MarkVSpec: Export Static HTML` | 現在の画面またはプロジェクトファイルから、単体で開ける HTML レビュー成果物を書き出す。 |
| `MarkVSpec: Export PDF` | 互換ブラウザがある環境で、現在の画面またはプロジェクトファイルから PDF レビュー成果物を書き出す。 |
| `MarkVSpec: Refresh Preview` | 自動更新を止めている、更新が遅れている、または source / message file の変更が反映されない場合に、現在のプレビューを強制的に再描画する。 |

authoring 中は `Open Preview` を使い、既存 preview を手動で再読み込みしたいときは
`Refresh Preview` を使います。共有用の成果物が必要な場合は `Export Static HTML` または
`Export PDF` を使います。`Format Structure` は、説明文を書き換えずに認識済み
MarkVSpec block だけを整える場合に限って使います。

## 次

- [出力](./export.md)
- [ファイル形式](../reference/file-format.md)
