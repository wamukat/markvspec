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

### L-Page Login page

- stack
- gap: md
```

### Front Matter

<!-- markvspec-coverage:external-input.front-matter-fields -->
<!-- markvspec-coverage:external-input.renderer-message-resolution -->

Front Matter は文書全体のメタデータだけを書きます。

| 項目 | 必須 | 値 |
| --- | --- | --- |
| `id` | yes | `SCR-*`、または文書タイプに合う安定した ID |
| `type` | yes | `screen`、`template`、`partial`、`project` |
| `title` | yes | 人が読む文書名 |
| `route` | no | 画面の URL パス |
| `locale` | no | `ja`、`en` などの言語 |
| `messages` | no | renderer message file の path。MarkVSpec file からの相対 path |
| `references.partials` | no | `PRT-*` ID から partial document path への map |
| `screens` | project only | `.vspec.project.md` project file の screen entry |
| `templates` | project only | `.vspec.project.md` project file の template entry |

Front Matter には要素の項目、アクション、レイアウト項目は書きません。それらは Markdown 本文に書きます。

ラベル辞書の `messages` はファイルのディレクトリ内を相対パスで指定します。絶対パスや範囲外の指定は警告の対象です。[辞書の探索順と不正値の扱い](configuration.md#renderer-message-files)を確認してください。

screen または template が `PRT-*` partial document を参照する場合は
`references.partials` を使います。`display.partial` や layout の `partial.id` が Front
Matter で宣言されていない partial ID を参照すると、missing diagnostic が出ます。

親の状態に合わせて部分画面の状態を選ぶには、[部分更新](../guide/partial-updates.md)の
`partial.states` を参照してください。`route` と `navigate` の照合範囲は
[プロジェクト文書](../guide/project-documents.md)で確認できます。

### Template

画面の Front Matter で、使う共通枠の ID とファイルの相対パスを対にします。索引の `templates` はプロジェクト全体の一覧です。

```yaml
template:
  id: TPL-MYPAGE-SHELL
  src: ./template-shell.vspec.md
references:
  partials:
    PRT-PROFILE-SUMMARY: ./profile-summary.partial.vspec.md
```

共通枠には [Slot の内容](sections.md#slots)を渡します。[部分画面の配置先](layout.md#partial-host)の `partial.id` や応答の `display.partial` に使う ID が `references.partials` にないとエラーです。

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

#### Project Outputs

プロジェクトファイルを指定したときの収録範囲です。「一覧」は画面とテンプレート、「遷移」は画面間の遷移を指します。

| 機能 | 概要・注記 | 一覧 | 遷移図・遷移表 | 画面本文 |
| --- | --- | --- | --- | --- |
| VS Code プレビュー・静的 HTML | あり | あり | 両方 | なし |
| CLI `export html` | なし | なし | なし | あり |
| VS Code・CLI の PDF | あり | あり | 両方 | あり |
| CLI `export document-list` | なし | あり | なし | なし |

[プロジェクト文書の作例](../guide/project-documents.md)で、共通枠の参照と出力を確認できます。

関連:

- [プレビュー](../start/preview.md): プロジェクトプレビューの表示内容。
- [出力](../start/export.md): プロジェクト HTML/PDF 出力。
- [CLI](./cli.md): 一覧用の `export document-list`。
- [外部入力と設定](configuration.md): 入力の一覧と renderer message file の優先順。

### 本文

画面の本文は `# SCR-LOGIN ログイン` のように、Front Matter と同じ ID と名称を並べた見出しで始めます。

- `##` は最上位セクション。
- `###` は対象の宣言。
- `####` は対象内のサブセクション。
- 箇条書きは項目、ルール、条件、遷移を表します。
- `###` の対象見出しは `### ID Name` または `### marker:ID Name` で書けます。

JSON は作成用フォーマットではありません。ツールの内部表現や出力結果として使われることはありますが、利用者がソースとして書く形式ではありません。

[文書構造の図](../guide/document-structure.md#Markdown と図を見比べる)のように、設計書では説明（Lead）を対象の前に、補足（Notes）を後に表示します。

- 最初の `##` までが文書の説明、`## Elements` から最初の定義までが節の説明です。
- `### E-Email Input` のような定義では、箇条書きの前がその項目の説明、後の文章がその項目だけの補足（Entity Notes）です。
- 最後の定義の後に `### Section Notes` を置くと、そこから節全体の補足になります。`## Notes` は独立した自由記述の節です。

### Diagnostics

- **警告**　YAML 全体がなければ、冒頭に `---` で囲んだ Front Matter を追加します。節順の警告では、[推奨順](sections.md)に合わせて、例えば `## States` を `## Elements` より前に移します。
- **エラー**　`id`、`type`、`title` の不足を Front Matter に補います。YAML 全体がない場合は上の警告と同時に出ます。

### Authoring Comments

`.vspec.md` に作成者向けの source-only メモを残したい場合は standalone HTML
comment を使います。standalone comment は、前後の paragraph text から分離して単独行または
複数行に置いた HTML comment block です。

```markdown
comment の前に表示される paragraph。

<!-- todo: confirm final copy -->

comment の後に表示される paragraph。
```

前後の paragraph は prose として残ります。comment 行は VS Code preview、static HTML export、
PDF export に表示されず、parser / validator が扱う DSL semantic model にも入りません。

複数行の standalone comment も同じ扱いです。

```markdown
comment の前に表示される paragraph。

<!--
todo: confirm validation wording
owner: product design
-->

comment の後に表示される paragraph。
```

非表示の authoring note には inline HTML comment を使わないでください。

```markdown
Visible text <!-- inline comment remains visible source -->.
```

inline comment は standalone authoring comment として扱われないため、preview / export output
から note を隠すための supported な書き方ではありません。非表示の作業メモは standalone
comment block に置いてください。

## 小さな例

```markdown markvspec
---
id: SCR-HELLO
type: screen
title: Hello Screen
route: /hello
---

# SCR-HELLO Hello Screen

## Elements

### 1:E-Title Heading

- level: 1
- text: Hello MarkVSpec
```

![Hello Screen のファイル形式例と描画プレビュー](../../assets/vscode-previews/hello-screen-vscode-preview.png)

## 注意点

- ファイル拡張子は `.vspec.md` を使います。
- 画面をまたぐ仕様は、複数の画面ファイルに分けます。
- Front Matter は YAML ですが、本文を YAML や JSON に寄せないでください。
- 要素やルールは見出しと箇条書きで定義します。Markdown の表は補足説明に使えます。
- `type: partial` は再利用する partial 文書や画面断片を表す場合に使います。
  実装がサーバー生成 HTML partial の場合も、この形式で表せます。
- `type: project` は、関連する画面とテンプレートを列挙する `.vspec.project.md` にだけ使います。
- state は `## States` の下に箇条書きで書き、初期状態には `*` を1つだけ付けます。

## 関連ページ

- [セクション](./sections.md)
- [ID](./ids.md)
- [制限事項](./limitations.md)
- [Hello Screen](../../../examples/showcase/hello-screen.html)
