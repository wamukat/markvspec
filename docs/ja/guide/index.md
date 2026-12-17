# ガイド

[Hello Screen を Online Live Editor で開き](../../../examples/editor/hello-screen.html)、`E-Title` の `label: Hello MarkVSpec` を `label: ようこそ` に変えてみましょう。プレビューで見出しの文字が変わります。

`## Elements` で見出しやボタンを定義し、`## Layout` の `Items` にその ID を並べると、画面上の表示順が決まります。[Markdown モデル](./markdown-model.md)に、ファイル全体の最小例があります。

![VS Code で hello.vspec.md と MarkVSpec プレビューを並べて表示している画面](../../assets/start/vscode-preview-clean.png)

## まず覚えること

1. [文書構造](./document-structure.md)で、説明文とプレビューに使う項目の置き場所を確認します。
2. [状態](./states.md)に初期状態を一つ書き、[レイアウト](./layout.md)と[要素](./elements.md)で画面を組み立てます。
3. [アクション](./actions.md)で操作と結果を結び、[バリデーション](./validation.md)で入力の条件とエラー表示を決めます。
4. [シナリオ](./scenarios.md)で入力エラーなどの表示を試し、画面の一部だけを変える場合は[部分更新](./partial-updates.md)を確認します。
5. 複数画面の関係は[プロジェクト文書](./project-documents.md)に、仕様の変更は[更新履歴](./history.md)に残せます。

## 読み方

1. ソースを見る。
2. プレビューで結果を見る。
3. 足りない状態、要素、アクションを足す。
4. 詳細が必要になったらリファレンスを引く。

## 最小の流れ

```markdown markvspec-fragment section=screen
## States

- idle*

## Elements

### E-Continue Button

- label: Continue
- action: A-Continue

## Actions

### A-Continue Continue

#### P1: Process Navigate

- state: idle
```

この抜粋では、ボタンの `action` と処理の見出しを同じ ID で結びます。

## 見て理解する

作例を開き、原稿と設計書を見比べてください。ブラウザでの生成には JavaScript が必要です。生成に失敗すると、診断と原稿へのリンクが表示されます。

- [Hello Screen](../../../examples/showcase/hello-screen.html): 最小構成。
- [Form Submit Flow](../../../examples/showcase/form-submit-flow.html): フォーム送信とエラー表示。
- [Async Fetching](../../../examples/showcase/async-loading.html): 読み込み中 / 空表示 / エラー。
- [Scenario Preview Data](../../../examples/showcase/scenario-samples.html): 同じ画面の確認パターン。
- [Profile Page With Template](../../../examples/showcase/profile-page-with-template.html): 部分更新。
- [History And Errors](../../../examples/showcase/history-and-errors.html): Error Codes と更新履歴。

複数画面をまとめるには `.vspec.project.md` を使います。

- [Project Documents](../../../examples/project/account-project.html): プロジェクトの原稿と `export document-list` で出力した一覧。

<div id="080-で入力から表示までを追う"></div>

## 入力から表示までを追う

たとえば会員登録で「名前欄を表示するか」「確認時に必須か」を決めるときは、項目の区分を一度判定し、両方で使います。[Decisions の設計書](../../../examples/showcase/decisions.html) を開き、`E-Name` と `V-Name` が同じ `field` を参照していることを確認してください。

| 設計で決めること | 書く場所 | 試す作例 |
| --- | --- | --- |
| どの値を受け取り、いつまで使うか | [Entry Points と Screen Data](./document-structure.md) | [一覧のページ番号](../../../examples/showcase/listing.html) |
| どの値を表示するか | [Elements の value・text・label](./elements.md) | [名前欄とラベル](../../../examples/showcase/decisions.html) |
| どの条件で表示・検証するか | [Business Rules の Inputs と Results](./validation.md) | [判定の共有](../../../examples/showcase/rule-results.html) |
| いつ取得し、何を送るか | [Events と Actions](./actions.md) | [初回表示](../../../examples/showcase/catalog.html)・[行ごとの送信](../../../examples/showcase/preferences.html) |

[完了画面を CLI で評価](../reference/cli.md)すると、入力の変更で案内が切り替わることを確かめられます。

## 詳細を引く

- [リファレンス](../reference/index.md): 正確な構文。
- [レシピ](../recipes/index.md): よくある画面パターン。

旧 Action の診断やツールの版ずれは[互換性と移行](./migration.md)で確認できます。
