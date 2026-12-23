# ファイル形式

<!-- markvspec-coverage:reference.page.file-format -->

1つの画面を記述する場合は `.vspec.md` を作ります。共通部分を分けたいときや、複数の画面をまとめて確認したいときは、次の表で文書の種類を選びます。

| 用途 | `type` | ID の例 |
| --- | --- | --- |
| 画面 | `screen` | `SCR-LOGIN` |
| 共通の枠 | `template` | `TPL-ACCOUNT-SHELL` |
| 差し替える領域 | `partial` | `PRT-ACCOUNT-SUMMARY` |
| 複数画面の一覧 | `project` | `PRJ-ACCOUNT-PORTAL` |

上の3種類は `.vspec.md` を使います。`.partial.vspec.md` は部分画面を見分けるためのファイル名です。[プロジェクトファイル](#プロジェクトファイル)は `.vspec.project.md` に画面とテンプレートの参照をまとめます。

[冒頭の必須項目](#front-matter) · [本文の構造](#本文) · [出力しないメモ](#authoring-comments) · [プロジェクトの収録範囲](#project-outputs) · [診断](#diagnostics)

## 書ける構文

```markdown markvspec
---
id: SCR-LOGIN
type: screen
title: ログイン
route: /login
locale: ja
---

# SCR-LOGIN ログイン

## States

- idle*

## Layout: mobile

### L-Page ログイン画面

- stack
- gap: md

#### Items

- E-Title

## Elements

### E-Title Heading

- level: 1
- text: ログイン
```

この例の `## States` では、最初に表示する状態を `idle*` と書いています。`*` を付けるのは1つの状態だけです。[初期状態と表示前の状態](sections.md#states)を参照してください。

### Front Matter

<!-- markvspec-coverage:external-input.front-matter-fields -->
<!-- markvspec-coverage:external-input.renderer-message-resolution -->

ファイル冒頭の Front Matter には、文書全体に関する情報だけを書きます。[文法](grammar.md#document)では省略した本文も読み取れますが、[検証](#diagnostics)では YAML 全体の欠落に警告、`id`、`type`、`title` の欠落に各1件のエラーが出ます。

| 項目 | 必須 | 値 |
| --- | --- | --- |
| `id` | 必須 | `SCR-*`、または文書タイプに合う安定した ID |
| `type` | 必須 | `screen`、`template`、`partial`、`project` |
| `title` | 必須 | 人が読む文書名 |
| `route` | 任意 | 画面の URL パス |
| `default-state` | 任意 | [単独で描く図の既定の状態](#default-state) |
| `template` | 画面で任意 | 使う共通枠の `id` と `src` |
| `locale` | 任意 | `ja`、`en` などの言語 |
| `messages` | 任意 | 仕様書からラベル辞書への相対パス |
| `references.partials` | 任意 | 部分画面の ID とファイルのパスの対応 |
| `screens` | プロジェクトで必須 | [画面の一覧](#プロジェクトファイル)（1件以上、各項目に `id` と `path` が必須） |
| `templates` | プロジェクトで任意 | 共通枠の一覧（各項目に `id` と `path` が必須） |

Front Matter には要素の項目、アクション、レイアウト項目は書きません。それらは Markdown 本文に書きます。

ラベル辞書の `messages` はファイルのディレクトリ内を相対パスで指定します。絶対パスや範囲外の指定は警告の対象です。[辞書の探索順と不正値の扱い](configuration.md#renderer-message-files)を確認してください。

画面や共通枠から部分画面を参照するには、`references.partials` に部分画面の ID（`PRT-*`）とファイルのパスを指定します。`display.partial` やレイアウトの `partial.id` で未登録の ID を指定するとエラーになります。

親の状態に合わせて部分画面の状態を選ぶには、[部分更新](../manual/reuse.md)の
`partial.states` を参照してください。`route` と `navigate` の照合範囲は
[プロジェクト文書](../manual/project.md)で確認できます。

<div id="default-state"></div>

### どの状態が最初に表示されるか

たとえば `## States` が `initializing*`、`loading`、`loaded` の順で、冒頭に `default-state: loaded` と書いた場合を考えます。

| 表示先 | 選ばれる状態 | 指定を変えるには |
| --- | --- | --- |
| 状態を指定せずに一枚だけ描く図 | `loaded` | `default-state` を変更。省略すると `*` の付いた状態、次に最初の状態を使う |
| HTML 設計書の通常の状態図 | `initializing`、`loading`、`loaded` の順 | 先頭に出す状態に `*` を移す。初期表示前の状態を除き、残りは宣言順 |
| 親画面に埋め込んだ部分画面 | [配置先の `partial.states`](layout.md#partial-host) で親の状態に対応する子の状態 | 該当しなければ部分画面の `default-state`、`*`、先頭の順 |

`default-state` には `*` を付けずに状態名を書きます。未定義の名前を指定したときは、診断の対象になった名前と `## States` の綴りを照合します。

<div id="template"></div>

### 画面から共通枠と部分画面を参照する

画面の Front Matter で、使う共通枠の ID とファイルの相対パスを対にします。索引の `templates` はプロジェクト全体の一覧です。

```yaml
template:
  id: TPL-MYPAGE-SHELL
  src: ./template-shell.vspec.md
references:
  partials:
    PRT-PROFILE-SUMMARY: ./profile-summary.partial.vspec.md
```

共通枠には [Slot の内容](sections.md#slots)を渡します。

### プロジェクトファイル

<!-- markvspec-coverage:external-input.project-file-fields -->

複数の画面とテンプレートを1つのプレビューで確認したい場合はプロジェクトファイルを使います。

```markdown markvspec-skip reason=project-file-example
---
id: PRJ-ACCOUNT
type: project
title: Account Project
screens:
  - id: SCR-LOGIN
    path: screens/login.vspec.md
    title: Login
    template: TPL-ACCOUNT-SHELL
templates:
  - id: TPL-ACCOUNT-SHELL
    path: templates/account-shell.vspec.md
---

# PRJ-ACCOUNT Account Project

アカウント関連画面をまとめて確認するためのプロジェクトです。

## Notes

ナビゲーションと共通シェルの変更を同じ場所で確認します。
```

索引には対象を明示します。フォルダー内のファイルは自動で追加されません。

- `screens` は1件以上が必須です。`templates` は省略できます。どちらも各項目に参照先の `id` と索引からの相対パス `path` を書きます。項目の必須値の欠落、同じ一覧内の ID の重複、画面が0件の索引はエラーです。
- 項目の `title` は任意です。プロジェクトの一覧や PDF の目次にある画面名には、ファイルにタイトルがないときに使われます。ファイルの必須項目 `title` のエラーは残ります。
- 画面の項目には共通枠の ID を `template` で指定できます。画面ファイルに `template.id` があればその ID が優先されます。`template.src` があればそのパスから読み込みます。

<div id="project-outputs"></div>

#### プロジェクトの出力形式別の収録範囲

次の表は、プロジェクトファイルのプレビューと通常形式（`classic`）の出力が対象です。「一覧」は画面とテンプレート、「遷移」は画面間の遷移を指します。[画面設計書形式（`handoff`）](vscode.md#project-outputs)では、HTML にも PDF にも一覧、遷移図・遷移表、各画面の本文が含まれます。

| 機能 | 概要・注記 | 一覧 | 遷移図・遷移表 | 画面本文 |
| --- | --- | --- | --- | --- |
| VS Code プレビュー・静的 HTML | あり | あり | 両方 | なし |
| CLI `export html` | なし | なし | なし | あり |
| VS Code・CLI の PDF | あり | あり | 両方 | あり |
| CLI `export document-list` | なし | あり（参照する部分画面も含む） | なし | なし |

[会員ページの作例](../manual/project.md#配布する順序と対象を固定する)では、`document-list` に画面2件、テンプレート1件、部分画面1件の計4件が並びます。

関連:

- [プレビュー](../manual/editor.md): プロジェクトプレビューの表示内容。
- [プロジェクトの HTML と PDF を再生成する](../manual/project.md#受け手の環境で同じ設計書を作る)。
- [CLI](./cli.md): 一覧用の `export document-list`。
- [外部入力と設定](configuration.md): 入力の一覧とラベル辞書の優先順。

### 本文

画面の本文は `# SCR-LOGIN ログイン` のように、Front Matter と同じ ID と名称を並べた見出しで始めます。

- `##` は最上位セクション。
- `###` は対象の宣言。
- `####` は対象内のサブセクション。
- 箇条書きは項目、ルール、条件、遷移を表します。
- `###` の対象見出しは `### ID Name` または `### marker:ID Name` で書けます。

JSON は作成用フォーマットではありません。ツールの内部表現や出力結果として使われることはありますが、利用者がソースとして書く形式ではありません。

[原文の段落](../manual/syntax.md#見出しと箇条書き)は、設計書では説明（Lead）を対象の前に、補足（Notes）を後に表示します。

- 最初の `##` までが文書の説明、`## Elements` から最初の定義までが節の説明です。
- `### E-Email Input` のような定義では、箇条書きの前がその項目の説明、後の文章がその項目だけの補足（Entity Notes）です。
- 最後の定義の後に `### Section Notes` を置くと、そこから節全体の補足になります。`## Notes` は独立した自由記述の節です。

<div id="authoring-comments"></div>

### 作業メモを出力から除く

作成者向けのメモを `.vspec.md` にだけ残すには、前後の本文と行を分けて HTML コメントを書きます。

```markdown
申し込みを受け付けます。

<!-- 締め切り日を担当者に確認する -->

結果はメールでお知らせします。
```

プレビュー、HTML、PDF には前後の段落だけが表示されます。コメントの内容は画面仕様として解析・検証されません。

メモが複数行にわたる場合も、本文から独立させます。

```markdown
申し込みを受け付けます。

<!--
確認事項　入力エラーの文言
担当　設計チーム
-->

結果はメールでお知らせします。
```

本文と同じ行に書いたコメントは、出力から除かれる保証がありません。次の書き方は作業メモには使わないでください。

```markdown
申し込みを受け付けます。<!-- 締め切り日を確認する -->
```

<div id="diagnostics"></div>

## ファイル冒頭と節の順序に関する診断

- **警告**　YAML 全体がなければ、冒頭に `---` で囲んだ Front Matter を追加します。節順の警告では、[推奨順](sections.md)に合わせて、例えば `## States` を `## Elements` より前に移します。
- **エラー**　`id`、`type`、`title` の不足を Front Matter に補います。YAML 全体がない場合は上の警告と同時に出ます。

<div id="小さな例"></div>

## 一画面の記述例（Hello Screen）

以下は見出しだけを配置した短縮例です。[作例集の Hello Screen](../../../examples/showcase/hello-screen.html) と同じ画面 ID を使うため、別のフォルダーに保存してください。

```markdown markvspec
---
id: SCR-HELLO
type: screen
title: Hello Screen
route: /hello
---

# SCR-HELLO Hello Screen

## Layout: desktop

### L-Page Page

- stack

#### Items

- E-Title

## Elements

### 1:E-Title Heading

- level: 1
- text: Hello MarkVSpec
```

ファイルを開いて表示結果と見比べる手順は[プレビュー](../manual/editor.md)にあります。

<div id="注意点"></div>

## 拡張子とファイルの分け方

- ファイル拡張子は `.vspec.md` を使います。
- 画面をまたぐ仕様は、複数の画面ファイルに分けます。
- Front Matter は YAML ですが、本文を YAML や JSON に寄せないでください。
- 要素やルールは見出しと箇条書きで定義します。Markdown の表は補足説明に使えます。
- `type: partial` は再利用する部分画面を表す場合に使います。
  実装がサーバーで生成する HTML の断片の場合も、この形式で表せます。
- `type: project` は、関連する画面とテンプレートを列挙する `.vspec.project.md` にだけ使います。

## 関連ページ

- [セクション](./sections.md)
- [ID](./ids.md)
- [制限事項](./limitations.md)
- [Hello Screen](../../../examples/showcase/hello-screen.html)
