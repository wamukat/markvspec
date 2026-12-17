# Reference

書きたい内容から記法を探せます。画面を一から組み立てるときは[ガイド](../guide/index.md)、既存の原稿で警告が出たときは[移行ガイド](../guide/migration.md)を開いてください。

<div id="使い方"></div>

<div id="reference-pages"></div>

## 目的から記法を引く

- **原稿の形**　[ファイル形式](file-format.md)で文書の種類を選び、[Sections](sections.md) で節の順番、[ID](ids.md) で接頭辞とマーカー、[Grammar](grammar.md) で文法規則を調べます。
- **画面と操作**　[Elements](elements.md) で表示値や入力欄の属性、[Actions](actions.md) で送信・応答・遷移を確認します。
- **配置を決める**　[Layout](layout.md) で並べ方、グループ、親の表示条件を調べます。
- **状態と表示例**　[States](sections.md#states) で初期状態を、[View Context](sections.md#view-context) で表示専用の値を定義します。[見本の値](sections.md#view-context-samples)を [Preview Scenarios](sections.md#preview-scenarios) で使えます。
- **画面を開いたときの値**　[Entry Points](actions.md#entry-points) で受け取り方を、[Screen Data](actions.md#screen-data) で後から使う値の宣言を調べます。
- **条件と記録**　[Validations](validations.md) は入力条件、[Business Rules](rules.md) は業務上の判断、[History](history.md) は設計書の変更履歴を扱います。
- **実行と設定**　[CLI](cli.md) でコマンドを探し、[外部入力と設定](configuration.md)で設定の優先順位、[制限事項](limitations.md)で評価されない条件を確認します。

[Online Live Editor](../../../examples/editor/hello-screen.html) では単一画面の記法を変更し、診断と表示を確かめられます。

## よく見る組み合わせ

- 最小構成の画面を書く　[File Format](file-format.md)、[Sections](sections.md)、[Elements](elements.md)
- パーサーが認識する正式な構文を調べる　[Grammar](grammar.md)
- フォームを作る　[Elements](elements.md)、[Validations](validations.md)、[Actions](actions.md)
- フォームグループ、プレビューのシナリオ、スロット、エラーコードを定義する　[Sections](sections.md)
- 更新履歴を書く　[History](history.md)、[Sections](sections.md)
- HTTP リクエストを送る処理を書く　[Actions](actions.md)、[Business Rules](rules.md)、[IDs](ids.md)
- 画面の一部を更新する処理を書く　[Actions](actions.md)、[Elements](elements.md)
- 外部入力や表示ラベルを設定する　[外部入力と設定](configuration.md)、[File Format](file-format.md)、[CLI](cli.md)
- 設計書を出力する　[CLI](cli.md)、[Limitations](limitations.md)

<div id="080-のデータと条件を調べる"></div>

### データと条件を調べる

- [節と参照の範囲](./sections.md) で `${entry.*}`、`${model.*}`、`${view.*}`、`${input.*}`、`${rule.*}` を選びます。
- [受信、初回表示、送信と画面間の受け渡し](./actions.md) で値がいつ使えるかを確認します。
- [判定結果の定義](./rules.md) を [表示値](./elements.md) と [検証条件](./validations.md) で共有し、[CLI の評価例](./cli.md) で確認します。

## 小さな例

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

![Hello Screen の source と描画 preview](../../assets/vscode-previews/hello-screen-vscode-preview.png)

以下の public example link は showcase page を開きます。JavaScript が有効な場合、showcase は
公開済み source から browser-generated design document を描画します。runtime failure 時は
事前生成済み example HTML artifact へ fallback せず、diagnostics と source/raw link を表示します。

## 関連ページ

- [Guide](../guide/index.md)
- [Examples](../examples/index.md)
- [Hello Screen](../../../examples/showcase/hello-screen.html)
- [History And Errors](../../../examples/showcase/history-and-errors.html)
