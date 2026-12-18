# 考え方

## AI に正確に伝え、人が目で確かめる

申し込みフォームの「送信」を押して、うまくいかなかったとします。メールアドレスの入力漏れと、通信の失敗。どちらも同じ場所に、同じメッセージを出しますか？

MarkVSpec では、**画面ごとに一つの Markdown ファイル**に、項目の並びと操作の結果を書きます。AI にはその仕様書を渡して、どんなときに何を表示するかを伝えます。人は同じファイルを読みながら、VS Code のプレビューで画面を確認できます。

![VS Code の左側で E-SubmitError に指定した文言が、右側の申し込みフォームでは Submit ボタンの下に赤い帯で表示される](../../assets/vscode-previews/form-submit-flow-vscode-preview.png)

左の `E-SubmitError` に書いた「Request could not be submitted.」が、右の **Submit** ボタンの下に表示されています。仕様書の文言を直すとプレビューも変わるので、確認用の画面を別に描き直す必要がありません。

<div id="視覚優先ではなくテキスト優先"></div>

<div id="ai-と-git-に向いた形式"></div>

<div id="画面単位で書く"></div>
<div id="画面ごとに原稿を分ける理由"></div>

<div id="画面ごとにファイルを分ける理由"></div>

## なぜ Markdown に見出しと箇条書きで書くのか

「エラーを表示する」とだけ書くと、どの欄に何を出すかは読み手の解釈に任されます。そこで、見出しで入力欄や操作に ID を付け、箇条書きで条件と表示先を結び付けます。人も AI も同じ ID をたどって、どの操作がどの部分に影響するかを確認できます。

一つの画面の入力欄、状態、操作と結果を `.vspec.md` にまとめ、判断の理由は文章で添えます。複数の画面で使う枠は[テンプレート](../guide/templates.md)（`type: template`）、独立して更新する領域は[部分画面](../guide/partial-updates.md)（`type: partial`）として別ファイルに分けられます。

## 送信できなかったとき、どこに何を表示するか

[申し込みフォームの仕様書](https://github.com/wamukat/markvspec/blob/main/examples/03-actions/form-submit-flow.vspec.md)を保存し、VS Code で開きます。`MarkVSpec: Open Preview` を実行し、**State Views** の **desktop** で、同じ `idle` の二つの表示例を比べてください。

| 何が起きたか | 表示例 | 確認すること |
| --- | --- | --- |
| メールアドレスが空だった | `idle-validation-error` | メール欄に入力を促すメッセージを出し、送信を止める |
| 入力はそろったが送信できなかった | `idle-submit-error` | フォームの下の `L-MessageArea` に `E-SubmitError` を表示する |

送信中はどうでしょうか。`submitting` に切り替えると、フォーム全体が無効になります。こうして、二重送信を防ぐ間にどの項目を操作できなくするかも、実装前に話し合えます。プレビューは仕様に書いた結果を示します。実際に申し込みを送信することはありません。

[ブラウザで作例を見る](../../../examples/showcase/form-submit-flow.html)場合、送信失敗時のワイヤーフレームには表示先の「Message area」が示されます。文言はその下の **Display Content Spec** で `E-SubmitError` の行を確認してください。

<div id="ボタンの文言を変えると何が分かるか"></div>

## AI に変更を頼み、結果を確かめる

たとえば、普段使っている AI にこの仕様書を渡して、次のように頼みます。

> `E-SubmitButton` の表示を「Submit」から「Subscribe」に変更してください。送信処理とエラーの表示先は変えないでください。

返ってきた変更を Git の差分で確認します。変わるのはボタンの文言だけです。

```diff
-- label: Submit
+- label: Subscribe
```

`action: A-SubmitRequest` がそのままかを読み、VS Code のプレビューで **Subscribe** の下に送信失敗のメッセージが出るかを確かめます。意図と違えば、該当する ID と期待する結果を伝えて修正を頼めます。

<div id="意味で書く-ui-仕様"></div>

<div id="markvspec-ではないもの"></div>

## どんなチームに向くか

画面に何を置き、操作するとどうなるかを、企画・デザイン・開発の担当者で実装前に合意したいときに役立ちます。たとえば、ボタンの優先度は `variant`、警告や危険といった意味は `tone` で伝えます。

色や余白の細かな調整にはデザインツールを使います。CSS、フレームワークの属性、API やデータベースのスキーマ、実際の通信処理はそれぞれの設計や実装で扱います。

## 次に読むもの

- [はじめる](../start/)
- [ガイド: 文書構造](../guide/document-structure.md)
- [ガイド: Markdownモデル](../guide/markdown-model.md)
- [ガイド: アクション](../guide/actions.md)
- [リファレンス](../reference/)
- [サンプル](../../../examples/)
