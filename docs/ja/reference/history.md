# 履歴と日付（History）

<!-- markvspec-coverage:reference.page.history -->

`## History` に設計書の変更を記録します。ツールを更新して旧版の仕様書を使うときは[移行手順](../manual/upgrade.md)に進んでください。

見出しは日本語のファイルでも英語表記を使います。[変更内容と承認者を照合する作例](#版ごとに変更内容と承認者を照合する)では、異なる版の行を比較できます。初めての一画面には[標準の列で記録する](#標準の列で記録する)の例を使います。

- **変更を記録する**　最初の例の `### 0.1` が版、[標準項目](#標準-field)の `date` と `author` が既定の必須項目です。項目の後の本文が `Changes` 列になります。
- **列を追加する**　[History Fields](#history-fields) でキーと列名を定義します。[履歴](#history)の版 `0.2` では、[作例](#example)の `ticket` は `Ticket` 列に `DOC-118` を表示します。
- **日付が違う**　[出力の規則](#rendering)を確認します。基本情報はファイルの最後の履歴、文書一覧は各版の `date` のうち最も新しい値を使います。日付の[診断](#validation)は列の型と必須指定によって変わります。

## 標準の列で記録する

```markdown markvspec-fragment section=history
## History

### 0.1

- date: 2026-05-10
- author: 設計チーム

ログイン画面を追加しました。
```

初回はこの例をファイルの末尾に追加します。既に `## History` がある場合は、その節の末尾に `### 0.1` から下だけを追加し、版名、日付、担当者、本文を今回の変更に合わせます。

変更の理由も残すときは、`author` の下に `- reason: 会員専用の入口が必要になったため` を加えます。その後に空行を挟み、何を変更したかを本文に書きます。[VS Code で HTML・PDF に出力](../manual/editor.md#読みやすく整えて渡す)し、履歴表で今回の版の行を探します。英語表示なら理由は **Reason**、本文は **Changes** に出ます。理由だけでは **Changes** は埋まりません。

複数の画面にまたがる変更には、[共通の外枠を用意する](../manual/project.md#集計する範囲を決める)手順で4ファイルを保存し、[配布用の索引を作成](../manual/project.md#配布する順序と対象を固定する)します。5ファイルがそろったら、[外枠に履歴を残す](../manual/project.md#履歴を残し二画面を再確認する)例を試せます。

変更内容は版ごとの箇条書きの後に書きます。次の版は同じ節に `### 0.2` として追記します。

## History Fields

標準項目だけを使う場合は `## History Fields` を省略できます。項目を追加したり、列名・必須条件・型を変更したりするときに定義します。次はチケット番号の列を追加する例です。[各版に番号を記入する例](#history)では、`## History Fields` の後に `## History` を置きます。

```markdown markvspec-fragment section=history
## History Fields

- ticket
  label: Ticket
  required: false
  type: string
```

<div id="field-bullet"></div>

### 列の定義

最上位の箇条書きにキーを書きます。上の例では `ticket` がファイルで使うキー、`Ticket` が設計書に表示される列名です。各キーの下に次の属性を指定できます。

| 属性 | 必須 | 値 | 既定値 |
| --- | --- | --- | --- |
| `label` | no | text | 項目のキー |
| `required` | no | `true` またはそれ以外 | `false` |
| `type` | no | `string`, `date` | `string` |

未対応の属性は出力に反映されません。

英語の履歴表は左から `Version`、[標準項目](#標準-field)、追加した列、`Changes` の順です。追加列は `## History Fields` で宣言した順に並びます。標準項目の定義を上書きしても列の位置は変わりません。

<div id="標準-field"></div>

### 標準項目

| Field | Label | Required | Type |
| --- | --- | --- | --- |
| `date` | `Date` | yes | `date` |
| `author` | `Author` | yes | `string` |
| `reviewer` | `Reviewer` | no | `string` |
| `reason` | `Reason` | no | `string` |

標準項目と同じキーを定義すると、その項目の定義全体を置き換えます。日付列を「更新日」に変えて日付と必須の検査を保つには、`## History Fields` に次のように書きます。

```markdown markvspec-fragment section=history
## History Fields

- date
  label: 更新日
  required: true
  type: date
```

| `date` の定義 | `未定` または `2026-02-30` | 日付の省略 |
| --- | --- | --- |
| 標準のまま | 警告 | エラー |
| `label` だけを指定 | 文字列として受け付ける | 任意なので診断なし |
| 上の例のように必須と型も指定 | 警告 | エラー |

## History

`### <version>` ごとに履歴を1件記録します。末尾に書いた版が[文書の基本情報](#rendering)に使われます。文書一覧の更新日は全版の日付から決まります。

次の例では `0.2` が版、`DOC-118` が追加した列の値です。

```markdown markvspec-fragment section=history
## History Fields

- ticket
  label: Ticket
  required: false
  type: string

## History

### 0.2

- date: 2026-05-15
- author: Docs Team
- reviewer: QA Lead
- ticket: DOC-118
- reason: Added release review metadata.

Added custom History Fields for release review.
```

下の図を選んで拡大し、英語の HTML 出力で `0.2` の行を右にたどります。`label: Ticket` が列名に、`- ticket: DOC-118` の値がその列のセルに入ります。

![履歴の Ticket 列に DOC-118 が表示され、その右の Changes 列には変更内容が入る](../../assets/walkthrough/ref-ticket.png)

<div id="entry-metadata"></div>

### 項目と変更本文の境目

見出し直後の `- date: 2026-05-15` や `- ticket: DOC-118` が表の各列に入ります。未定義のキーも読み取りますが、警告が出ます。

空行を挟んでも、先頭の箇条書きが `- キー: 値` の形なら項目として読み取ります。変更内容にこの形を使うときは、先に短い本文を書いてください。

```markdown markvspec-skip reason=requires-cross-section-context
### 0.3

- date: 2026-06-01
- author: Docs Team
- ticket: DOC-119

記入例を追加しました。

- author: QA
```

上の例の `ticket` の後を変えて、英語の出力で `Ticket` が `DOC-119` の行を比べます。先頭の行を項目として読み取り、変更本文が残らないときは、HTML の `Changes` 列にハイフン（`-`）が表示されます。

| 空行の後に書く内容 | Author | Changes | 診断 |
| --- | --- | --- | --- |
| `- 記入例を追加` | Docs Team | 箇条書き | なし |
| `- Change: 内容` | Docs Team | `-` | 未定義の項目 `Change` に警告 |
| `- author: QA` | QA | `-` | なし |
| 上の例のように一文を置いてから `- author: QA` | Docs Team | 一文と箇条書き | なし |

本文が始まると、以降の文章や箇条書きは変更内容として `Changes` 列に Markdown で表示されます。

<div id="validation"></div>

## 履歴の診断

仕様書の診断では、次の条件を確認します。

| Case | Severity | Message shape |
| --- | --- | --- |
| 追加したキーの重複 | error | duplicate history field |
| 未対応の `type` | warning | use `string` or `date` |
| 必須項目の欠落 | error | `History <version> is missing required field <key>.` |
| 未定義の項目 | warning | `History <version> uses undefined field <key>.` |
| `type: date` の値が実在する `YYYY-MM-DD` の日付でない | warning | `History <version> field <key> must be a date in YYYY-MM-DD format.` |

`type: date` の項目は、追加列も含めて `YYYY-MM-DD` 形式で検査します。

<div id="rendering"></div>

## 基本情報と文書一覧の日付

プレビュー、HTML、PDF では、`Version` と `Changes` の間に各項目の列が並びます。

- **文書冒頭の基本情報**は、ファイルの最後に書いた履歴から版、日付、作成者を取得します。末尾の `author` が空でも、前の版の担当者で補いません。標準では必須なので、エラーが出たら末尾の記録を直してください。
- [文書一覧](cli.md#文書一覧出力)の `Last Updated` は、全版の空でない **`date` だけ** を比較します。`type: date` で追加した `reviewDate` は日付の検査を受けますが、更新日の候補には入りません。

例えば、版 `0.1` の `reviewDate` を `2026-04-01`、版 `0.2` の `date` を `2026-03-01` とし、版 `0.1` の `date` だけを変えて比較します。

| 版 `0.1` の `date` | 日付の検査 | CLI で出力した `Last Updated` の例 |
| --- | --- | --- |
| `2026-02-28` | 警告なし | `2026-03-01` |
| `2026-02-30` | 存在しない日付の警告 | `2026-02-30` |

日付の検査で警告が出ても、その値は比較に残ります。比較する2つの値をどちらも日時として解釈できれば日時順、どちらかを解釈できなければ文字列順で比べます。不正な日付の解釈は実行環境に依存します。2行目のような場合は原文を正しい日付に直し、再検査してから一覧を出力してください。

<div id="generated-grammar"></div>

## 独自の列を履歴で使う条件

`ticket` を追加する場合は [History Fields](#history-fields) で先に宣言し、[History](#history) の各版に `- ticket: 123` のように書きます。`label` で表示名を変更しても、ここで指定するキーは `ticket` のままです。未定義のキーには[警告](#validation)が出ます。

[節の順序](sections.md#書ける構文) · [列の属性](grammar.md#history-fields)

<div id="example"></div>

<div id="作例"></div>

## チケット番号を列に追加した作例

英語の履歴表で版 `0.2` の行を探します。`Ticket` 列の `DOC-118` を、原文の `### 0.2` にある `- ticket: DOC-118` と照合してください。

- Source: `examples/06-structured-sections/history-and-errors.vspec.md`
- Showcase: [History And Errors](../../../examples/showcase/history-and-errors.html)

### 版ごとに変更内容と承認者を照合する

VS Code の MarkVSpec 拡張機能とブラウザーを使い、通常形式の HTML で比較します。形式を選べない版や既定の設定ではそのまま進めます。画面設計書形式に切り替えている場合は、[出力形式](../manual/editor.md#読みやすく整えて渡す)を `classic` に戻します。

[作例の原文](https://github.com/wamukat/MarkVSpec/blob/main/examples/06-structured-sections/history-and-errors.vspec.md)を「Download raw file」で保存し、末尾の `## History` に次の一件を追記します。

```markdown markvspec-skip reason=requires-cross-section-context
### 0.3

- date: 2026-06-01
- author: Docs Team

Clarified the save error message.
```

追記した原文を保存し、VS Code でそのタブを選びます。コマンドパレットから **MarkVSpec: Export Static HTML** を実行し、保存した HTML をブラウザーで開いて **History** を探します。

[CLI を用意](../manual/share.md#cli-を用意する)している場合は、拡張機能の代わりに原文のフォルダーで次を実行し、`out/history-and-errors.html` を開くこともできます。

```bash
markvspec export html history-and-errors.vspec.md --out out
```

英語の表で、まず `0.3` の行を右端までたどります。`Changes` は追加した本文の `Clarified the save error message.` です。承認者と管理番号は未記入です。

一つ上の `0.2` では、`Approved By` が `QA Lead`、`Ticket` が `DOC-118` です。`Reviewer` にも同じ名前がありますが、承認者は原文の `approvedBy` と照合します。図を選ぶと拡大できます。

![履歴表の 0.2 は Ticket が DOC-118、Approved By が QA Lead。0.3 は両列ともハイフンで、Changes は「Clarified the save error message.」](../../assets/walkthrough/history-versions.png)
