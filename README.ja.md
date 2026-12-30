# MarkVSpec

画面の項目、配置、操作とその結果を Markdown で書くための仕様とツールです。画面ごとに `.vspec.md` を作り、変更した行と、状態ごとにどう見えるかを並べて確認できます。

## まず一画面で試す

0.9.6 から 0.10.0 に更新する場合は、[入力検査で `run` を省略したときの変更点](https://wamukat.github.io/markvspec/ja/manual/upgrade/#validation-run-migration)を確認してください。

1. [申込フォームを開く](https://wamukat.github.io/markvspec/examples/editor/form-submit-flow.html)。インストールは不要です。
2. `E-SubmitButton` の下の `- label: Submit` を `- label: 申し込む` に変え、プレビューのボタンを確認します。処理は `A-SubmitRequest` のままです。
3. **Download** で保存し、[VS Code で続きを書く](https://wamukat.github.io/markvspec/ja/manual/editor/)手順で開きます。[VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=wamukat.markvspec) から拡張機能 `wamukat.markvspec` をインストールし、F1 で **MarkVSpec: Open Preview** を選ぶと原文と図を並べられます。


![申込ボタンを変更したプレビュー](docs/assets/manual/after.png)

## 次に確かめること

- [仕様書を読む](https://wamukat.github.io/markvspec/ja/manual/read/)と、図に出ていない分岐を表から追えます。プレビューは実際の送信を行いません。
- [一画面を作る](https://wamukat.github.io/markvspec/ja/manual/screen/)ところから[部品を選ぶ](https://wamukat.github.io/markvspec/ja/manual/gallery/)ところまで、自分で試せます。
- [書く位置と記号](https://wamukat.github.io/markvspec/ja/manual/syntax/)、[作例](https://wamukat.github.io/markvspec/ja/manual/examples/)、[既存の仕様書の更新](https://wamukat.github.io/markvspec/ja/manual/upgrade/)を目的に合わせて使えます。
- [検査して配布する](https://wamukat.github.io/markvspec/ja/manual/share/)ときは、相手が手元のファイルだけで期待する動きを説明できるか確認してください。

[日本語マニュアル](https://wamukat.github.io/markvspec/ja/)　[English](README.md)
