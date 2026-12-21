# 画面・文書の一覧を作り、変更の影響を調べる

| 調べたいこと | 用意するもの | 出力と確認箇所 |
| --- | --- | --- |
| 画面の移動を図で追いたい | [索引と参照先一式](#図で画面の移動を追う) | VS Code のプロジェクトプレビューで矢印と遷移表を照合 |
| 画面と遷移先、診断を調べたい | [原文フォルダー](#folder-summary) | `project-summary.md` の **Screens**（画面2件）、**Transitions**（遷移先）、**Diagnostics**（診断） |
| 共通部分を使う画面を調べたい | [原文4ファイル](#集計する範囲を決める) | **Supporting documents** の ID から[間接的に使う画面まで探す](#共通部分を間接的に使う画面まで探す) |
| 配布する文書を順に並べたい | [プロジェクト索引](#配布する順序と対象を固定する) | `document-list.md`。画面2件にテンプレートと部分画面を加えた4件 |

手元の原文で画面だけを一覧にするには、[集計コマンド](#folder-summary)の `account` を対象フォルダーに置き換えます。配布一覧の例も最初から試す場合は、まず[集計範囲を決めて](#集計する範囲を決める)四つのファイルをそろえてください。

会員ページの共通見出しを変更するとき、確認すべき画面を洗い出してから修正します。ここでは [CLI](share.md#cli-を用意する) と二画面を使います。最後に、定義元の履歴と両画面の新しい見出しを照合します。配布順を指定した索引があれば、[二画面を一冊の PDF にして渡す](#二画面を一冊の-pdf-にして渡す)手順に進めます。

## 図で画面の移動を追う

この実習だけは [07-project-documents 一式](https://github.com/wamukat/MarkVSpec/tree/main/examples/07-project-documents) を使います。リポジトリのトップで **Code → Download ZIP** を選び、展開して `examples/07-project-documents` を VS Code で開きます。`account-project.vspec.project.md` と同じ階層に `screens`、`templates`、`partials` を残してください。

1. `account-project.vspec.project.md` を開き、コマンドパレットで `MarkVSpec: Open Preview` を実行します。画面単体を開くと、その画面内の状態遷移が表示されます。索引だけを保存した場合は参照先を読み込めないため、`Diagnostics` のパスとフォルダー構成を照合します。
2. `Project Transition Diagram` で `Account Dashboard` から `Account Settings` に向かう矢印をたどります。`A1 Open settings / selected` が目印です。
3. `Project Transitions` で `A1 Open settings` の行を探します。出発時の状態は `idle`、結果は `selected`、遷移先は `SCR-ACCOUNT-SETTINGS` です。`Screens` で遷移元 `SCR-ACCOUNT-DASHBOARD` のパスを調べ、`screens/account-dashboard.vspec.md` の `A-OpenSettings` で `navigate` を確認します。

![英語のプロジェクトプレビューで、Dashboard から Settings への矢印と表の A1 Open settings の行が対応する](../../assets/walkthrough/project-arrow.png)

## 集計する範囲を決める

ここからは `05-reuse` の作例を使います。[会員ページの実習](reuse.md#プロフィールを部分仕様に分ける)で三つのファイルを保存した人は `account` に [basic-slot-page.vspec.md](https://github.com/wamukat/MarkVSpec/blob/main/examples/05-reuse/basic-slot-page.vspec.md) を追加します。ここから始める場合は、空の `account` を作り、上の `basic-slot-page.vspec.md` に加えて、 [template-shell.vspec.md](https://github.com/wamukat/MarkVSpec/blob/main/examples/05-reuse/template-shell.vspec.md)、[profile-page-with-template.vspec.md](https://github.com/wamukat/MarkVSpec/blob/main/examples/05-reuse/profile-page-with-template.vspec.md)、[profile-summary.partial.vspec.md](https://github.com/wamukat/MarkVSpec/blob/main/examples/05-reuse/profile-summary.partial.vspec.md) も保存します。

<div id="folder-summary"></div>

対象フォルダーの一つ上で次を実行します。手元の原文を使う場合は `account` を自分のフォルダー名に置き換えます。

```bash
markvspec export project-summary account --out report
```

`report/project-summary.md` を開きます。

| 節 | 今回の確認結果 |
| --- | --- |
| Screens (2) | `SCR-BASIC-SLOT-PAGE` と `SCR-PROFILE-HOME`。File 列から原文へ戻れる |
| Transitions | `None.`。この二画面に集計対象の遷移はない |
| Supporting documents | 外枠 `TPL-MYPAGE-SHELL` と部分仕様 `PRT-PROFILE-SUMMARY` |
| Diagnostics | 問題がなければ `None.` |

配布する画面を個別に選ぶ場合は、[索引に対象の画面を順に書きます](#配布する順序と対象を固定する)。

## 遷移先から元の画面を探す

`Transitions` では、操作の結果に書いた `navigate: SCR-THANK-YOU` などの遷移先を調べます。遷移先が `missing-screen` なら、先の画面を集計範囲に含めたか、ID が合っているか確認します。

例えば完了画面を変更するときは、`Target` が `SCR-THANK-YOU` の行をすべて拾います。`Source` が遷移元の画面 ID です。`Screens` の `File` から原文を開き、`Action` と `Case` で操作と結果を特定します。`State` は出発時の状態、`Navigate` は原文の指定です。URL から画面 ID に解決した行も確認できるので、原文で ID を検索するだけでは漏れる遷移も追えます。

この調査は省略できます。試す場合は、`account` と同じ階層に空の `signup` フォルダーを作ります。そこに[申込フォームの原文](../../../examples/editor/form-submit-flow.html)だけを **Download** で保存します。画面 ID が `SCR-FORM-SUBMIT-FLOW` であることを確認し、名前に連番が付いた場合は `form-submit-flow.vspec.md` に戻してから、そのフォルダーで次を実行します。

```bash
markvspec export project-summary form-submit-flow.vspec.md --out trace
```

完了画面がないため、コマンドはエラーで終了します。それでも `trace/project-summary.md` の `Transitions` に、`SCR-FORM-SUBMIT-FLOW` の `A-HandleSubmitResponse` が `success` で `SCR-THANK-YOU` に進む行が残ります。原文の `receive` から `A-SubmitRequest.P2.response` をたどり、`action: A-SubmitRequest` を探すと、送信を始める `E-SubmitButton` が見つかります。

<div id="missing-file"></div>

**診断にファイル名がないとき**　この例の `Diagnostics` では `File` が `-`、`Line` が `137` です。`Message` にある操作と遷移先を `Transitions` で探し、その行の `Source`（`SCR-FORM-SUBMIT-FLOW`）を `Screens` の画面 ID と照合します。`File` にある `form-submit-flow.vspec.md` を開き、該当行の `navigate: SCR-THANK-YOU` を確認します。行番号は原文を編集すると変わります。

URL で遷移する画面を集計する場合は、例えば `/items?sort=date` と `/items#details` はどちらも `route: /items` に一致します。候補が複数なら外部扱いになります。`Diagnostics` に出た候補から目的の画面 ID を選び、`navigate` に指定して再集計します。[URL の照合条件](../reference/actions.md#画面遷移)も確認してください。

## 共通部分を間接的に使う画面まで探す

ここからは会員ページの作業です。`signup` 内で遷移を調べた場合は、端末で `cd ..` を実行します。調査を省いた場合は移動しません。どちらの場合も、`account` と `report` が並ぶ場所で以降のコマンドを実行します。

共通部分の利用画面は、`Supporting documents` で ID を拾い、エディターで `account` 全体を検索して特定します。`TPL-MYPAGE-SHELL` を `template.id` で参照する画面は二つ、`PRT-PROFILE-SUMMARY` を `references.partials` に持つ画面はプロフィールだけです。定義自身や同じ画面内の複数の使用箇所は画面数に加えません。

検索結果に別の部分仕様や外枠があれば、その ID でも参照元を探します。例えば次の二画面はどちらも見出しの変更を受けます。

- `SCR-DIRECT` → `PRT-HEADER`
- `SCR-INDIRECT` → `PRT-WRAP` → `PRT-HEADER`

`PRT-HEADER` の検索で分かるのは、直接使う画面と、それを含む `PRT-WRAP` までです。次に `PRT-WRAP` を検索すると、もう一つの画面が見つかります。調べた ID を記録し、新しい参照元がなくなるまで繰り返します。参照先のパスと配置を確かめ、見つかった各画面で合成後の見出しを照合します。診断がなくても、意図しない画面の表示まで変わることがあります。

## 配布する順序と対象を固定する

- **手元の索引を使う場合**は、[一覧を出力するコマンド](#distribution-commands)の `account/site.vspec.project.md` を索引のパスに置き換えます。出力した一覧の画面 ID と順番を、索引の `screens` と比べてください。
- **会員ページの例を試す場合**は、先に[四つの原文を保存して集計](#集計する範囲を決める)し、`report/project-summary.md` を作ってからここに戻ります。

`account` の一つ上から作業を再開します。指定した画面だけを同じ順序でレビューしたいときは、次を `account/site.vspec.project.md` として保存します。`path` はこのファイルがある場所を基準にします。

```markdown markvspec-skip reason=project-file-example
---
id: PRJ-ACCOUNT
type: project
title: Account
templates:
  - id: TPL-MYPAGE-SHELL
    path: template-shell.vspec.md
screens:
  - id: SCR-BASIC-SLOT-PAGE
    path: basic-slot-page.vspec.md
  - id: SCR-PROFILE-HOME
    path: profile-page-with-template.vspec.md
---

# PRJ-ACCOUNT Account
```

<div id="distribution-commands"></div>

```bash
markvspec export document-list account/site.vspec.project.md --out review
markvspec export project-summary account/site.vspec.project.md --out review
```

`review/document-list.md` は受け手と対象を照合するための一覧です。`Screen` が二行、`Template` と `Partial` が各一行あります。部分仕様はプロフィールから参照されるため一覧に入ります。`review/project-summary.md` の画面数は二つのままです。

フォルダーから作った `report` と、指定した画面から作った `review` の画面 ID を比べてください。新しい画面を追加した後は配布対象への書き忘れや、配布に含めない下書きを区別できます。

## 診断から定義元を直す

**手元の診断を調べる場合**は、[対象フォルダーを集計](#folder-summary)し、`report/project-summary.md` の `Diagnostics` で該当するメッセージを探します。`File` と `Line` が示すファイルと行を直して保存し、同じコマンドで診断が消えたか確かめます。`File` が `-` なら[遷移元からファイルを探します](#missing-file)。

**会員ページの例で試す場合**は、実習用のコピーで、`template-shell.vspec.md` の `L-Sidebar` の `Items` にある `- E-Brand` を一度 `- E-Missing` に変更して保存します。

```bash
markvspec export project-summary account --out check --fail-on-warnings
```

この例では共通の外枠に誤りがあるため検査が失敗し、ファイル名が表示されます。`check/project-summary.md` の `Diagnostics` で次の行を確認します。

| File | Line | Severity | Message |
| --- | --- | --- | --- |
| template-shell.vspec.md | 38 | error | Layout L-Sidebar contains missing target E-Missing. |

行番号は未編集の作例での位置です。外枠の該当行を `- E-Brand` に戻します。二画面とも同じ定義を使うので、各画面に要素を追加する必要はありません。

## 履歴を残し、二画面を再確認する

[レビュー用の差分を渡す](#変更前後の差分を保存して渡す)場合は、変更前に `account` の隣に `before` フォルダーを用意します。前の実習で作った `before` に HTML があれば、そのまま残します。`before/account` がまだないことを確かめ、`account` をフォルダーごと `before` にコピーします。既に `before/account` があるときは、別の空のフォルダーを用意し、そこに `account` をコピーします。以降のパスと比較コマンドの `before` をそのフォルダー名に読み替えてください。`before/account/template-shell.vspec.md` に元の見出しがあることを確認します。

同じ外枠で `E-SectionTitle` の `- label: Account workspace` を `- label: Member workspace` に変更します。ファイル末尾に履歴を追加します。

```markdown markvspec-skip reason=requires-cross-section-context
## History

### v2

- date: 2026-04-15
- author: 田中
- reason: 会員向けの画面であることを明確にするため

共通見出しを Account workspace から Member workspace に変更しました。
```

`reason` は変更の理由です。空行の後の本文が変更内容になります。[一画面での記入と出力確認](../reference/history.md#標準の列で記録する)も参照してください。

[変更内容と別の版の承認者・管理番号を照合する](../reference/history.md#版ごとに変更内容と承認者を照合する)には、独自の列を持つ作例を使います。

既存の `History` がある場合は最後に新しい `###` から追記します。標準では `date` と `author` が必須で、`reviewer` と `reason` も書けます。版名、日付、担当者は実際の内容に置き換えます。

画面の基本情報と `project-summary` の画面一覧には、履歴の最後に書いた版・日付・担当者が載ります。一方、`document-list` の `Last Updated` は、履歴の中で最も新しい日付です。過去の変更を末尾に書き足すと、二つの日付がずれることがあります。末尾の担当者が空でも前の版からは引き継ぎません。[履歴の診断と日付の決め方](../reference/history.md#rendering)を参照してください。

管理番号を追加する場合は `## History` の直前に次を置き、該当する版に `- ticket: AC-42` のように記録します。

```markdown markvspec-skip reason=requires-cross-section-context
## History Fields

- ticket
  label: 管理番号
  required: false
  type: string
```

```bash
markvspec validate account --fail-on-warnings
markvspec export project-summary account --out revised --fail-on-warnings
markvspec export document-list account/site.vspec.project.md --out revised
markvspec export html account/site.vspec.project.md --out revised
```

1. `validate` は画面二つ、外枠、部分仕様、索引の計五ファイルを検査します。`revised/project-summary.md` の `Diagnostics` が `None.` に戻ったことを確認します。
2. `revised/document-list.md` の `Template` 行の `Last Updated` が外枠の履歴の最新日になっていることを確認します。例のままなら `2026-04-15`、書き換えた日がそれ以前なら既存の日付も含めて比べます。画面自身の履歴を追加した場合は、集計の `Screens` で `Date`、`Author`、`Version` も照合できます。
3. `revised/site.project.html` を開き、`Basic Slot Page` と `Profile Home` の両方で `Member workspace` を確認します。

### 二画面を一冊の PDF にして渡す

[Chrome 互換ブラウザー](share.md#pdf-を作れないとき)を用意し、上と同じ場所で、画面ごとの原文ではなく配布順を決めた索引を指定します。

```bash
markvspec export pdf account/site.vspec.project.md --out revised
```

`revised/site.project.pdf` を開き、目次の画面が `screens` の順で、両方に変更後の見出しがあることを確認します。配布するのは PDF です。`site.project.pdf-source.html` は生成途中のファイルで、原文や画像を含むので渡しません。

HTML を[配布する](share.md)場合は、`site.project.html` と一覧を同じ場所に置き、変更した外枠の版と確認対象の二画面を伝えます。編集を引き継ぐ人には `account` の相対パスを保った原文一式も渡します。

### 変更前後の差分を保存して渡す

変更した行も渡したいときは、Git が使える端末で変更前の `before/account` と変更後の `account` を比較します。Git のリポジトリやコミットは不要です。変更前のコピーがない場合は、保管してある元の版を用意してから比較します。

二つのフォルダー `before` と `account` が並ぶ場所で実行します。同名の差分ファイルが既にあれば、出力名を変えてください。

```bash
git diff --no-index --output=changes.diff -- before/account account
```

差があれば終了値は `1` で、`changes.diff` に差分が残ります。`0` なら差はありません。変更したはずならコピー元と保存先を確認します。ファイルを開けないなどのエラーが出たら、パスと読み書きの権限を確認してやり直します。

`changes.diff` をエディターで開き、次を確認してから、配布する HTML や PDF に添えます。

- `diff --git` で始まる行で変更したファイルを確認します。この例では `template-shell.vspec.md` だけです。
- `-` の行で変更前の `Account workspace`、`+` の行で変更後の `Member workspace` と追加した履歴を確認します。
- 差分には削除した内容や前後の行も含まれます。関係のない変更や共有できない情報があれば、送る前に比較対象を見直します。

## 受け手の環境で同じ設計書を作る

送る人は `markvspec --version` の結果と、出力に使ったコマンド、変更した見出しを添えます。外部の画像やラベル辞書を使った場合は、それらも相対位置を保って渡します。

受け手は[同じ版の CLI](share.md#cli-を用意する) を用意し、受け取った `account` の一つ上で、まだ使っていない出力先を指定します。ローカルに導入する場合は、導入したフォルダーの直下に `account` を置き、その親フォルダーで `npx markvspec --version` を確認します。以下も同じ場所で `markvspec` を `npx markvspec` に置き換えます。

```bash
markvspec validate account --fail-on-warnings
markvspec export document-list account/site.vspec.project.md --out received
markvspec export html account/site.vspec.project.md --out received
```

この例では検査対象が5ファイル、エラーと警告が0件です。索引自体を除いた一覧は4行、出力する HTML は1本です。件数が違えば、余分なコピーや欠けた参照先を調べます。送付された一覧と `received/document-list.md` の ID・順番・更新日・ファイル名（`File`）を比べます。辞書を使っていれば、送付元と同じ [`--messages` または `messages:` の指定](labels.md)で同じ内容のファイルを読んだことも確認します。次に `received/site.project.html` で二画面の新しい見出しを確認します。違いがあれば、同名の古い外枠を参照していないか、索引の `path`、各画面の `template.src` や `references.partials` の参照先をたどってください。

PDF も受け取った場合は、[Chrome 互換ブラウザー](share.md#pdf-を作れないとき)を用意し、同じ索引から PDF を作ります。

```bash
markvspec export pdf account/site.vspec.project.md --out received
```

エラーがないことを確かめ、`received/site.project.pdf` を開きます。受け取った PDF と見比べて、目次の画面の順序と両画面の見出しが一致することを確認します。同じフォルダーの `site.project.pdf-source.html` は PDF 生成用の中間ファイルです。仕様の本文や画像を含むため、配布するファイルから外してください。
