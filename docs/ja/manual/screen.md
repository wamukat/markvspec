# 白紙から一画面を作る

[VS Code のプレビュー](editor.md)を用意し、空のファイルを `apply.vspec.md` として保存します。まずメールアドレスとプランを指定する画面を作り、あとから「利用開始日」を追加します。

## 申込フォームを置く

次の全体をファイルに貼り付けます。先頭の `---` から始めてください。

```markdown markvspec
---
id: SCR-APPLY
type: screen
title: プランの申込
locale: ja
---

# SCR-APPLY プランの申込

## States

- idle*

## Layout: desktop

### L-Form 申込欄

- stack
- gap: sm

#### Items

- E-Title
- "メールアドレス": E-Email
- "プラン": E-Plan
- E-Apply

## Elements

### E-Title Heading

- level: 1
- label: プランを選ぶ

### E-Email Input

- placeholder: user@example.com

### E-Plan Select

- initial value: 標準
- options:
  - お試し
  - 標準
  - 法人

### E-Apply Button

- label: 申し込む
- variant: primary
```

コマンドパレットから `MarkVSpec: Open Preview` を実行します。画面図の上から「プランを選ぶ」、メール欄、「標準」と表示された選択欄、「申し込む」の順に見えるか確認します。ボタンを押した後の処理はまだ定義していません。

### どの名前を変えるか

- 文書のタイトルを変えるときは先頭の `title` と `# SCR-APPLY` の後ろをそろえます。画面内の「プランを選ぶ」を変えるときは `E-Title` の `label` を編集します。
- 画面の見出しには `Heading` を使い、`level` に 1〜6 の数字で階層を指定します。「プランを選ぶ」を 1 としたら、その下の「料金の内訳」は 2 です。
- `idle*` は最初に見える状態です。ほかの状態が増えても、`*` を付けるのは一つです。
- `L-Form` は配置のまとまりです。`stack` で縦に並べます。画面上の項目名「プラン」は `Items` の引用符の中で変えられます。半角の二重引用符とコロンを使います。
- `E-Plan` はその場所に置く要素の ID です。`Elements` の同じ ID の後ろに型名 `Select` を書き、選択肢を定義します。名前や順番を変えても ID を保てば、処理などからの参照も保てます。

## 利用開始日を加える

1. `#### Items` の `- E-Apply` のすぐ上に `- "利用開始日": E-Start` を挿入します。
2. ファイルの末尾に空行を挟んで次を追記します。

```markdown markvspec-skip reason=requires-cross-section-context
### E-Start DateInput

- initial value: 2027-04-01
```

「プラン」と「申し込む」の間に日付欄が現れれば成功です。日付の表示順や区切りは閲覧環境によって変わります。次に `Items` の日付の行だけをメール欄の上へ移してみます。定義は末尾に残したまま日付が先に表示されます。

日付が出ないときは `E-Start` を検索します。定義しかなければ、画面上の置き場所を指定してください。配置しかなければ、参照先が見つからないという診断が出ます。二か所ともある場合は `#### Items` が `### L-Form` の中にあり、`### E-Start DateInput` が `## Elements` の中にあるか確認します。

## 別の画面を作るとき

一画面につき一つの `.vspec.md` を作ります。複製したら先頭の `id` と最初の見出しにある `SCR-APPLY` の両方を新しい画面 ID に変えます。例えば、完了画面なら `SCR-THANK-YOU` とします。

| 書きたいもの | `type` と ID | 次に確認すること |
| --- | --- | --- |
| 単独の画面 | `screen`、`SCR-` | [節を追加する位置と見出しの書式](syntax.md) |
| 複数画面で共有する外枠 | `template`、`TPL-` | [共通の配置と差し込み先](reuse.md) |
| ほかの画面に埋め込む部分 | `partial`、`PRT-` | [埋め込み先と状態の対応](reuse.md) |

このフォームを使って[幅ごとに並び方を変える](layout.md)か、[入力欄に初期値を入れる](elements.md)ことができます。同じファイルで[申込ボタンに送信と受信を加える](response.md#白紙から作った画面に送信と受信を加える)と、送信中の二重操作を防げます。別の作例で操作の基本を確認するには、[操作のきっかけと結果を書く](actions.md)を開いてください。
