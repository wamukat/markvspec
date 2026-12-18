# MarkVSpec 日本語ドキュメント

「予約の返事を待つ間に、もう一度ボタンを押せますか？」

MarkVSpec では、画面に置く項目と操作の結果を一つの Markdown ファイルに書きます。たとえば予約ボタンに `- disabled when: waiting` を加えると、返事を待つ間だけボタンが無効になります。仕様から状態ごとの図が作られるので、図を一枚ずつ描き直さずに変更を確認できます。

[本の予約の完成例](../../examples/showcase/book.html)で、予約前の `ready` と待機中の `waiting` を見比べてください。失敗した `failed` では、同じボタンをもう一度押せます。図が同じでも送信先や成功後の行き先は違うかもしれません。**アクション詳細**で `A-Reserve` の送信先と `A-Receive` の応答ごとの結果も確認します。

プレビューで確認できるのは設計上の動きです。実際の送信や決済、サーバー側の二重処理の防止は実装したアプリで試します。

<div id="ドキュメント"></div>

## 体験・作成・レビューの入口

| したいこと | 最初に開くページ |
| --- | --- |
| インストールせずに試す | [本の予約画面](start/first-screen.md#reservation)でボタンの文言を変えるか、[見学会の申し込み](guide/index.md#workshop)で表示順を変えます。閉じる前に **Download** で保存できます。 |
| 手元のファイルを開く・新しく作る | [VS Code ではじめる](start/index.md)。仕様書とプレビューを並べ、編集した箇所を確認できます。 |
| 似た画面を探す | [作例](examples/index.md)で完成した画面と記述を見比べ、[レシピ](recipes/index.md)でログインや部分更新の手順を確認します。 |
| 仕様を書く・直す | [ガイド](guide/index.md)で作業を選び、書ける場所や値の制約を[リファレンス](reference/index.md)で調べます。 |
| 部品を選ぶ | [要素の見本](reference/elements.md#gallery)で、選択肢を並べる方法や保存結果の知らせ方を見比べます。 |
| コマンドや警告を調べる | [VS Code の操作](reference/vscode.md)と[CLI のコマンド](reference/cli.md)から、使っているツールを選びます。 |
| チームで共有する | [出力形式を選ぶ](start/export.md)。受け取った方は[HTML・PDF の読み方](reference/output.md)から、操作の結果やエラーの表示先を確認できます。 |
| 更新後に以前の仕様が表示されない | [移行ガイド](guide/migration.md)から、利用している版や警告に合う手順を選びます。 |

導入を検討する方は、[MarkVSpec の考え方](concepts/index.md)で、仕様として残すことと実装側で決めることを確認してください。

[English documentation](../en/)
