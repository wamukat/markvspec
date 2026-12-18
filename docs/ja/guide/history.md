# 更新履歴

画面仕様書を渡した相手が、いつ、誰が、なぜ仕様を変えたかを確認できるようにします。ツールの更新手順は[互換性と移行](./migration.md)を参照してください。

## いつ使うか

Git でファイルの差分を追えるだけで十分な下書きなら、履歴は省略できます。承認や監査のため、配布する設計書だけで変更理由を読めるようにしたいときに使います。

<div id="書く流れ"></div>

<div id="example"></div>

## 変更を1件記録する

[History And Errors](../../../examples/showcase/history-and-errors.html) の Markdown をコピーして `history.vspec.md` に保存し、`## History` の末尾に次の抜粋を追加します。見出し `### 0.3` が仕様の版になるので、`version` という項目は不要です。

```markdown markvspec-fragment section=history
### 0.3

- date: 2026-05-20
- author: Docs Team
- reason: Explain save failures.

Clarified how to retry a failed save.
```

<div id="basic-info-と-preview"></div>

## プレビューと出力で確認する

変更を保存し、VS Code のコマンドパレットで `MarkVSpec: Open Preview` を実行します。仕様ファイルのタブに戻り、`MarkVSpec: Export Static HTML` と `MarkVSpec: Export PDF` を順に実行して、それぞれ保存先を選びます。PDF には [Chrome 互換ブラウザ](../start/export.md#pdf)が必要です。出力したファイルを開き、次の2か所を確認します。

1. 冒頭の基本情報には `Version` が `0.3`、`Date` が `2026-05-20`、`Author` が `Docs Team` と表示されます。PDF では最初のページの **Basic Info** にあります。
2. 目次の前の **History** で、`0.3` の `Changes` に「Clarified how to retry a failed save.」と表示されます。一つ前の `0.2` の行には `DOC-118` と承認者 `QA Lead` が並びます。

![英語版 HTML の履歴表。0.2 の Ticket は DOC-118、Approved By は QA Lead。0.3 の Changes は保存失敗時の再試行についての説明](../../assets/walkthrough/ref-changes.png)

基本情報にはファイルの最後の履歴を使います。一方、[文書一覧](./project-documents.md)の `Last Updated` は空でない日付の最大値です。2件を比べるたびに、両方を `Date.parse` で解釈できれば日時順、それ以外は `localeCompare` による文字列順で比べます。この比較と、入力した日付の検査は別です。

### CLI を使う場合

[CLI](../reference/cli.md) で同じファイルに `export html` と `export pdf` を実行しても、同じ項目を確認できます。

<div id="標準-field"></div>

## 標準項目と追加の列

標準項目は日付 `date`（`YYYY-MM-DD`）と作成者 `author` が必須で、確認者 `reviewer` と理由 `reason` は任意です。日付以外は文字列です。

この作例では `## History Fields` でチケット番号と承認者の列を追加しています。標準項目と同じキーを指定すると、列名、必須かどうか、型を上書きします。次は追加列の定義の抜粋です。

```markdown markvspec-fragment section=history
## History Fields

- ticket
  label: Ticket
  required: false
  type: string

- approvedBy
  label: Approved By
  required: false
  type: string
```

最初に追加した `0.3` の `reason` の下に `- ticket: DOC-119` と `- approvedBy: QA Lead` を1行ずつ追加します。保存すると **History** の同じ行に **Ticket** として `DOC-119`、**Approved By** として `QA Lead` が表示されます。列名を変えるときは `label`、その版の値を変えるときは `0.3` の項目を直します。

### 日付の検査を残して列名を変える

`## History Fields` で標準列を再定義すると、定義全体が置き換わります。この作例には既に `- date` があるので、その下の `label: Date` だけを `label: Updated` に変え、次のように型と必須指定を残します。

```markdown markvspec-fragment section=history
## History Fields

- date
  label: Updated
  required: true
  type: date
```

標準のままでも、上のように型と必須指定を残しても、`未定` や `2026-02-30` は警告、日付の項目を省くとエラーです。`label` だけで再定義すると任意の文字列になるため、いずれも診断が出ません。

<div id="entry-body"></div>

## 変更内容の書き方

空行だけでは項目の読み取りは終わりません。`0.3` の変更内容を次の各行に置き換え、**Author** と **Changes** を比べてください。

| 空行の後の先頭行 | 読み取られる内容 |
| --- | --- |
| `- Added retry instructions.` | 通常の箇条書きとして Changes に残る |
| `- Change: Retry` | 半角コロンの前が項目名になり、未定義の Change に警告が出る。Changes は `-` |
| `- author: QA` | 警告なしで Author が QA に変わり、Changes は空欄を表す `-` になる |

先に `Clarified how to retry a failed save.` と書き、その下に空行を挟んで `- author: QA` を置くと、作成者は Docs Team のまま、文と箇条書きが Changes に残ります。

次の抜粋のように、本文には箇条書きも使えます。

```markdown markvspec-fragment section=history
### 1.0

- date: 2026-05-20
- author: Product Design
- reason: Release candidate for account settings.

Released the first reviewed account settings specification.

- Added required-field validation.
- Added save failure handling.
```

## 次に読む

- [History Reference](../reference/history.md)
- [Sections Reference](../reference/sections.md)
- [CLI Reference](../reference/cli.md)
