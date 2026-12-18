# Reference

書きたい内容から記法を探せます。画面を一から組み立てるときは[ガイド](../guide/index.md)、既存の仕様書で警告が出たときは[移行ガイド](../guide/migration.md)を開いてください。

<div id="使い方"></div>

<div id="reference-pages"></div>

## 目的から記法を引く

- **配置を決める**　[Layout](layout.md) で並べ方、グループ、親の表示条件を調べます。
- **要素を定義する**　[Elements](elements.md) で表示する値や入力欄の属性を調べます。
- **作業メモを出力から除く**　[本文と行を分けて書くコメント](file-format.md#authoring-comments)を使います。
- **ファイルの構造**　[ファイル形式](file-format.md)で文書の種類を選び、[Sections](sections.md) で節の順番、[ID](ids.md) で接頭辞とマーカー、[Grammar](grammar.md) で文法規則を調べます。
- **操作を定義する**　[Actions](actions.md) で送信・応答・遷移を確認します。
- **状態と表示例**　[States](sections.md#states) で初期状態を、[View Context](sections.md#view-context) で表示専用の値を定義します。[見本の値](sections.md#view-context-samples)を [Preview Scenarios](sections.md#preview-scenarios) で使えます。
- **画面を開いたときの値**　[Entry Points](actions.md#entry-points) で受け取り方を、[Screen Data](actions.md#screen-data) で後から使う値の宣言を調べます。
- **条件と記録**　[Validations](validations.md) は入力条件、[Business Rules](rules.md) は業務上の判断、[History](history.md) は設計書の変更履歴を扱います。
- **実行と設定**　[CLI](cli.md) でコマンドを探し、[外部入力と設定](configuration.md)で設定の優先順位、[制限事項](limitations.md)で評価されない条件を確認します。

[Online Live Editor](../../../examples/editor/hello-screen.html) では単一画面の記法を変更し、診断と表示を確かめられます。

## よく見る組み合わせ

- **共通枠に内容を入れる**　[Template](file-format.md#template) を参照し、[Slots と Slot](sections.md#slots) で挿入先と画面ごとの内容を対応付けます。
- **フォームを検証する**　[Form Groups](sections.md#form-groups) に項目をまとめます。[Field Validations と Cross-field Validations](sections.md#field-and-cross-field-validations) の例と、[Validations の対象・既定値](validations.md#targets)を照合します。
- **操作を開始する**　初回表示などの [Events](sections.md#events) から [Actions の工程](actions.md#blocks)へ進みます。[HTTP 送信](actions.md#http-request)と[応答](actions.md#receive-and-result)を分けます。
- **部分画面を更新する**　[親子の状態対応](layout.md#partial-host)と、[応答後の更新先](actions.md#partial-update)を確認します。
- **エラーの表示先を決める**　[Business Rules](rules.md) の文言と [Error Codes](rules.md#error-codes) の表示方法を照合します。
- **履歴を書く**　[History Fields](history.md#history-fields) で列を決め、[History](history.md#history) に変更を記録します。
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

以下の作例を開くと、ブラウザーが JavaScript を使って公開中の仕様書から設計書を生成します。
生成に失敗したときは、画面に表示される診断と、リンク先のソースや元ファイルを確認してください。
あらかじめ作成した HTML に切り替わることはありません。

## 関連ページ

- [Guide](../guide/index.md)
- [Examples](../examples/index.md)
- [Hello Screen](../../../examples/showcase/hello-screen.html)
- [History And Errors](../../../examples/showcase/history-and-errors.html)
