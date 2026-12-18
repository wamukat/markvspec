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

基本情報にはファイルの最後の履歴を使います。一方、[文書一覧](./project-documents.md)の `Last Updated` は空でない日付の最大値です。日付として解釈できない値があると文字列順になり、不正な日付には診断が出ます。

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

<div id="entry-body"></div>

## 変更内容の書き方

項目の後に空行を入れ、変更内容を書きます。次の抜粋のように、本文には箇条書きも使えます。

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
