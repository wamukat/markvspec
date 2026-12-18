# ガイド

MarkVSpec では、画面の仕様を Markdown で書き、プレビューで確かめます。

初めての方は、[見学会の申し込み画面を作ってみましょう](#workshop)。ブラウザだけで、画面の文言や並び順を変えられます。

<div id="読み方"></div>

<div id="詳細を引く"></div>

## 目的から探す

| やりたいこと | 読むページ |
| --- | --- |
| 最初のファイルを書く | [Markdown の基本](./markdown-model.md)・[文書構造](./document-structure.md) |
| 画面に項目を並べる | [レイアウト](./layout.md)・[要素](./elements.md) |
| スマホと PC で並べ方を変える | [ビューポート別の配置](./layout.md#two-viewports) |
| 複数の画面でメニューを共通にする | [テンプレート](./templates.md) |
| 入力を確認して送信する | [バリデーション](./validation.md)・[アクション](./actions.md) |
| 画面を開いたときに一覧を読み込む | [初回の取得と再試行、0件と失敗の違い](../recipes/loading-error.md) |
| 操作に応じて表示を変える | [状態](./states.md)・[部分更新](./partial-updates.md) |
| URL のページ番号（`page`）を後で使う | [画面データ](./screen-data.md)・[一覧画面の作例](../../../examples/showcase/listing.html)で [`Entry Points`](../reference/actions.md#entry-points) → `target` → [`Screen Data`](../reference/actions.md#screen-data) を追う |
| 表示例や複数の画面を確認する | [シナリオ](./scenarios.md)・[プロジェクト文書](./project-documents.md) |
| 設計書を更新する | [更新履歴](./history.md)・[互換性と移行](./migration.md) |

記法を確認するなら、並べ方は [Layout](../reference/layout.md)、表示を切り替える条件は [States](../reference/sections.md#states) を開きます。同じ状態で見本を変えるには [View Context](../reference/sections.md#view-context) の値を [Preview Scenarios](../reference/sections.md#preview-scenarios) に渡します。

[作例を探す](../examples/index.md)　[記法を調べる](../reference/index.md)　[レシピを読む](../recipes/index.md)

<div id="workshop"></div>

<div id="まず覚えること"></div>

<div id="最小の流れ"></div>

## 見学会の申し込み画面を作る

完成すると、「申し込む」ボタンの下に参加費の案内が表示されます。

![「見学会のお申し込み」という見出しの下に「申し込む」ボタンがあり、その下に「参加費は無料です。」と表示された画面](../../assets/open-house-ja.png)

### 1. 見出しとボタンの文言を変える

[Online Live Editor で Hello Screen を開く](../../../examples/editor/hello-screen.html)と、画面仕様を記述した Markdown とプレビューが表示されます。

ファイルの `## Elements` を探します。ここで見出し、説明文、ボタンに表示する文字を指定します。

この作例の見出しには `label` があるので、その値を変更します。新しい見出しを追加するときは[`level` と `text`](./elements.md) を使います。

まず、`E-Title` の `- label: Hello MarkVSpec` を次のように書き換えます。

```markdown markvspec-skip reason=requires-elements-context
- label: 見学会のお申し込み
```

**Live Preview** で、見出しだけが変わり、ボタンはまだ「Continue」と表示されることを確認します。

![左の Markdown で E-Title の label に指定した「見学会のお申し込み」が右の見出しに反映される](../../assets/walkthrough/editor-title-ja.png)

続けて、説明文とボタンも書き換えます。

- `E-Lead` の説明文を `- text: 参加費は無料です。` にします。
- `E-ContinueButton` のボタン名を `- label: 申し込む` にします。

いまは「参加費は無料です。」がボタンの**上**にあります。完成例と同じ位置に移してみましょう。

### 2. 参加費の案内をボタンの下に移す

編集欄を上にスクロールして、`## Layout: mobile` の中にある `#### Items` を探してください。ここに並ぶ `E-Title` などの名前は、先ほど編集した要素の ID です。

`- E-Lead` の行を `- E-ContinueButton` の下に移します。

```markdown markvspec-skip reason=requires-element-definitions
#### Items

- E-Title
- E-ContinueButton
- E-Lead
```

「申し込む」ボタンの下に「参加費は無料です。」と表示されれば完成です。ボタンを押したときに申し込みを送る処理は、まだ書いていません。

今回編集したのは、**何を表示するか**を決める `Elements` と、**どの順に並べるか**を決める `Layout` の `Items` です。

ページを閉じる前に **Download** を選ぶと、ファイルを `hello-screen.vspec.md` として保存できます。**Reset** を選ぶと、編集内容が消えて最初の作例に戻ります。

<div id="080-で入力から表示までを追う"></div>
<div id="入力から表示までを追う"></div>

<div id="見て理解する"></div>

## 申し込み画面に機能を足すなら

- **名前欄を追加する**　[会員登録の作例](../../../examples/showcase/decisions.html)で、入力が任意のときに名前欄を表示し、空欄でも先に進める仕組みを確認できます。[表示と必須チェックの条件](./validation.md#表示と必須チェックに同じ判定を使う)を見比べてください。
- **申し込みを送信する**　[フォーム送信の作例](../../../examples/showcase/form-submit-flow.html)で、ボタンを押してから入力を検査し、結果を表示するまでを追えます。
- **送信中はボタンを無効にする**　[ログイン画面の作例](../../../examples/showcase/login-basic.html)で、認証中にボタンを押せなくする方法を確認できます。

<details>
<summary>ほかの作例を目的から探す</summary>

- [最初の画面](../../../examples/showcase/hello-screen.html)・[読み込み中](../../../examples/showcase/async-loading.html)・[データの切り替え](../../../examples/showcase/scenario-samples.html)
- [部分更新](../../../examples/showcase/profile-page-with-template.html)・[更新履歴](../../../examples/showcase/history-and-errors.html)・[複数画面](../../../examples/project/account-project.html)
- [ページ番号の受け取り](../../../examples/showcase/listing.html)・[判定の共有](../../../examples/showcase/rule-results.html)
- [初回表示](../../../examples/showcase/catalog.html)・[行ごとの送信](../../../examples/showcase/preferences.html)
- [CLI で完了画面を評価する](../reference/cli.md)

</details>
