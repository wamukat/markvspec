# リファレンス

書きたい内容から記法を探せます。画面を一から組み立てるときは[ガイド](../guide/index.md)、既存の仕様書で警告が出たときは[移行ガイド](../guide/migration.md)を開いてください。

<div id="使い方"></div>

<div id="reference-pages"></div>

## 目的から記法を引く

### 画面に何を表示するか

- **配置を決める**　[Layout](layout.md) で並べ方、グループ、親の表示条件を調べます。
- **要素を定義する**　[要素の見本](elements.md#gallery)で型を選び、[Elements](elements.md) で値や入力欄の属性を調べます。
- **作業メモを出力から除く**　[本文と行を分けて書くコメント](file-format.md#authoring-comments)を使います。
- **ファイルの構造**　[ファイル形式](file-format.md)で文書の種類を選び、[Sections](sections.md) で節の順番、[ID](ids.md) で接頭辞とマーカー、[Grammar](grammar.md) で文法規則を調べます。

### 操作と入力の結果を決める

- **操作を定義する**　[Actions](actions.md) で送信・応答・遷移を確認します。
- **状態と表示例**　[States](sections.md#states) で初期状態を、[View Context](sections.md#view-context) で表示専用の値を定義します。[見本の値](sections.md#view-context-samples)を [Preview Scenarios](sections.md#preview-scenarios) で使えます。
- **画面を開いたときの値**　[Entry Points](actions.md#entry-points) で受け取り方を、[Screen Data](actions.md#screen-data) で後から使う値の宣言を調べます。
- **入力を検査する**　[検証対象と省略時の診断](validations.md#targets)、[数値の範囲と独自の入力形式](validations.md#range-pattern)を確認します。
- **業務上の判断を記録する**　[Business Rules](rules.md) で条件と違反時の文言を定義します。

### ツールで確認する

- **VS Code**　[コマンドと診断](vscode.md)で、開いているファイルに使える操作を探します。
- **実行と設定**　[CLI](cli.md) でコマンドを探し、[外部入力と設定](configuration.md)で設定の優先順位、[制限事項](limitations.md)で評価されない条件を確認します。

[Online Live Editor](../../../examples/editor/hello-screen.html) では単一画面の記法を変更し、診断と表示を確かめられます。

## よく見る組み合わせ

- **共通枠に内容を入れる**　[Template](file-format.md#template) を参照し、[Slots と Slot](sections.md#slots) で挿入先と画面ごとの内容を対応付けます。
- **フォームを検証する**　[Form Groups](sections.md#form-groups) に項目をまとめます。[Field Validations と Cross-field Validations](sections.md#field-and-cross-field-validations) の例と、[Validations の対象・既定値](validations.md#targets)を照合します。
- **操作を開始する**　初回表示などの [Events](sections.md#events) から [Actions の工程](actions.md#blocks)へ進みます。[HTTP 送信](actions.md#http-request)と[応答](actions.md#receive-and-result)を分けます。
- **部分画面を更新する**　[親子の状態対応](layout.md#partial-host)と、[応答後の更新先](actions.md#partial-update)を確認します。
- **エラーの表示先を決める**　[Business Rules](rules.md) の文言と [Error Codes](rules.md#error-codes) の表示方法を照合します。
- **履歴を書く**　[History](sections.md#history) に版・日付・作成者・変更内容を書きます。列を追加・変更するときだけ [History Fields](history.md#history-fields) を定義します。
- **受け取った設計書を読む**　送信後の状態は[遷移表](output.md#transitions)、入力エラーの表示先は[状態別ビュー](output.md#views)で確認します。
- **設計書を配布する**　[CLI](cli.md) で出力し、[プレビュー・HTML・PDF の収録範囲](output.md)と[印刷時の制約](output.md#print)を確認します。表示ラベルは[辞書](configuration.md#renderer-message-files)で変更できます。

<div id="080-のデータと条件を調べる"></div>

### データと条件を調べる

- [節と参照の範囲](./sections.md) で `${entry.*}`、`${model.*}`、`${view.*}`、`${input.*}`、`${rule.*}` を選びます。
- [受信、初回表示、送信と画面間の受け渡し](./actions.md) で値がいつ使えるかを確認します。
- [判定結果の定義](./rules.md) を [表示値](./elements.md) と [検証条件](./validations.md) で共有し、[CLI の評価例](./cli.md) で確認します。

## 小さな例

最小構成には[ファイル形式](file-format.md)、[節の順序](sections.md)、[要素](elements.md)を使います。

```markdown markvspec
---
id: SCR-HELLO
type: screen
title: Hello Screen
route: /hello
---
# SCR-HELLO Hello Screen

## States

- idle*

## Layout: mobile

### L-Page Hello page

- stack
- gap: md
- align: center

#### Items

- E-Title
- E-Continue

## Elements

### 1:E-Title Heading

- level: 1
- text: Hello MarkVSpec

### 2:E-Continue Button

- label: Continue
- variant: primary
- action: A-Continue

## Actions

### A1:A-Continue Continue

#### P1: Process Stay on the current screen

- state: idle
```

実際に書き換えて試すには、[最初の画面](../start/first-screen.md)を開いてください。

## 関連ページ

- [Hello Screen のソースと表示](../../../examples/showcase/hello-screen.html)で、見出しとボタンの定義を図と照合できます。上の短い例のボタンは `E-Continue`、作例では `E-ContinueButton` です。どちらも `A-Continue` を呼び出します。
- [History And Errors](../../../examples/showcase/history-and-errors.html) で履歴とエラーコードを含む例を確認できます。
- [作例の見方と表示に失敗した場合の対処](../examples/index.md#preview)を参照してください。
