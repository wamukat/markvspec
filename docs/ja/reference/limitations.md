# 制限事項

<!-- markvspec-coverage:reference.page.limitations -->

プレビューと実装で結果が違う場合は、まずどこまでツールが判断できるかを確認してください。

## 症状から確認先を探す

- **入力欄が空でもボタンが有効に見える**　[Login](../../../examples/showcase/login-basic.html) で `idle` と `authenticating` を比較します。状態名で決まる無効化はプレビューに反映されます。空欄など、未評価と記載された条件は実際のアプリで確かめます。
- **値が表示されても判定が確定しない**　[シナリオ](../guide/scenarios.md)のサンプルは表示例です。[CLI の評価](cli.md#評価)に必要な入力を渡してください。実際の通信は行いません。
- **検証が通っても要求が `ready: false` になる**　[多段の繰り返しキー](actions.md#多段の繰り返しキー)は検証できますが、評価で展開できるのは一段までです。対象の引数の `reason` を確認します。
- **ツールによって警告が異なる**　[版の確認と復旧](../guide/migration.md)を参照してください。

<div id="書ける構文"></div>

<div id="見た目の指定を画面の意図に置き換える"></div>

<div id="書かないもの"></div>

## プレビューに反映されないスタイル指定

色、CSS クラス、ピクセル単位の幅や高さは指定しても反映されません。配置には `stack`、`row`、`gap`、`align` を使えます。警告などの意味を示す `tone: danger` は特定の色を保証しません。[優先度や意味を仕様に残す理由](../concepts/index.md)は「考え方」で説明しています。

<div id="既存原稿の入力幅を読み解く"></div>

<div id="既存ファイルの入力幅を読み解く"></div>

## 入力幅に使える値と対応する要素

[イベントの作例](../../../examples/showcase/event-triggers.html)の検索欄にある `width: medium` は、入力幅の目安です。[対応する要素](elements.md#width)に限り、`short`、`medium`、`long`、`full` の4種類を解釈します。`width: 240px` のような寸法は指定できません。

画面の配置を伝えるときは、縦並びを `stack`、横並びを `row` で表し、実際の幅は実装側で決めます。

<div id="小さな例"></div>

### 幅の指定に対する診断

`Input` の `width: 240px` は値が未対応なので警告が出ます。`Button` の `width: medium` は型が未対応なので拡張属性として情報診断が出ます。どちらも値は保持されますが、幅には反映されません。

<div id="注意点"></div>

## 仕様の定義に使えない形式

JSON は出力に、Markdown 表は説明に使えますが、どちらも画面の定義には使えません。要素や操作は[見出しと箇条書き](./file-format.md)で定義します。

## 関連ページ

- [ファイル形式](./file-format.md)
- [要素](./elements.md)
- [アクション](./actions.md)
- [ガイド](../guide/index.md)
