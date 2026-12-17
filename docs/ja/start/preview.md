# プレビュー

[最初の画面](./first-screen.md)の原稿と、そこから生成した設計書を並べて確認します。

## 開く

<div id="step-1-ソースを開く"></div>

<div id="step-2-コマンドパレットを開く"></div>

<div id="step-3-プレビューコマンドを実行する"></div>

1. VS Code で `hello.vspec.md` を開き、コマンドパレットで `MarkVSpec: Open Preview` を実行します。
2. 状態別の表示で `idle` を探し、見出しとボタンを確認します。要素の `label` を変えるとプレビューも変わります。
3. 変わらない場合は `MarkVSpec: Refresh Preview` を実行します。診断があれば対象のファイルと行を開き、指摘された見出しや ID を確認します。

## プレビューが期待通りでないとき

- 画面に出ない要素は、`Layout` の `Items` から参照されているか確認する。
- ボタンの意図が見えない場合は、`action: A-*` と `## Actions` の ID が一致しているか確認する。
- 状態依存の表示は、`visible when`、`disabled when`、状態名の綴りを確認する。
- 構文が曖昧な場合は [リファレンス](../reference/index.md) で正確な書き方を確認する。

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
| `export project-summary` | ディレクトリ内の原稿をまとめて調べたい。 | `project-summary.md` |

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
