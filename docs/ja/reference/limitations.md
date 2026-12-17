# 制限事項

<!-- markvspec-coverage:reference.page.limitations -->

プレビューと実装で結果が違う場合は、まずどこまでツールが判断できるかを確認してください。

## 症状から確認先を探す

- **入力欄が空でもボタンが有効に見える**　[Login](../../../examples/showcase/login-basic.html) で `idle` と `authenticating` を比較します。状態名で決まる無効化はプレビューに反映されます。空欄など、未評価と記載された条件は実際のアプリで確かめます。
- **値が表示されても判定が確定しない**　[シナリオ](../guide/scenarios.md)のサンプルは表示例です。[CLI の評価](cli.md#評価)に必要な入力を渡してください。実際の通信は行いません。
- **検証が通っても要求が `ready: false` になる**　[多段の繰り返しキー](actions.md#多段の繰り返しキー)は検証できますが、評価で展開できるのは一段までです。対象の引数の `reason` を確認します。
- **ツールによって警告が異なる**　[版の確認と復旧](../guide/migration.md)を参照してください。

<div id="書ける構文"></div>

## 見た目の指定を画面の意図に置き換える

MarkVSpec では、実装詳細ではなく意味を持つ DSL を書きます。

```markdown markvspec-skip reason=requires-elements-context
### E-Submit Button

- label: Submit
- variant: primary
- tone: neutral
- action: A-Submit
```

### 書かないもの

| 対象 | 理由 | 代わりに書くもの |
| --- | --- | --- |
| 生の色指定 | デザイントークンや実装テーマに依存するため | `tone: danger` などの意味上の意図 |
| CSS class | 実装詳細であり仕様の安定した約束ではないため | 要素の種類、variant、tone |
| 生の width / height / pixel 値 | レイアウト実装に依存するため | `stack`、`row`、`gap`、`align` などの意味 |
| JSON ソース | 作成用フォーマットではないため | Markdown の見出しと箇条書き |
| Markdown table をソースにすること | 解析対象の正本構造にしないため | 見出し、箇条書き、サブセクション |
| component implementation | 主要なモデルは画面単位のため | 画面、レイアウトグループ、要素、アクション |

### 既存原稿の入力幅を読み解く

[イベントの作例](../../../examples/showcase/event-triggers.html)の検索欄にある `width: medium` は、入力幅の目安です。`Input` など対応する要素に限り、`short`、`medium`、`long`、`full` の4種類を解釈します。`width: 240px` のような寸法は指定できません。

画面の配置を伝えるときは、縦並びを `stack`、横並びを `row` で表し、実際の幅は実装側で決めます。

## 小さな例

避ける例:

```markdown markvspec-skip reason=noncanonical-example
### E-Submit Button

- class: btn btn-blue w-240
- color: #0066ff
- width: 240px
```

推奨:

```markdown markvspec-skip reason=requires-elements-context
### E-Submit Button

- label: Submit
- variant: primary
- action: A-Submit
```

![Source Kind Metadata の意味的な DSL プレビュー](../../assets/vscode-previews/source-kind-metadata-vscode-preview.png)

## 注意点

- MarkVSpec は低忠実度ワイヤーフレームと仕様確認に向いた形式です。
- 細かな視覚デザインは別のデザインシステムや UI 実装で扱います。
- JSON は解析や出力の内部表現として使われることがありますが、利用者がソースとして書く形式ではありません。
- Markdown table は補足説明には使えますが、要素、アクション、ルールの正本にはしません。
- コンポーネント化は実装側の関心です。MarkVSpec の主要な作成モデルは画面単位です。

## 関連ページ

- [ファイル形式](./file-format.md)
- [要素](./elements.md)
- [アクション](./actions.md)
- [ガイド](../guide/index.md)
