# MarkVSpec 日本語マニュアル

[公開マニュアル](https://wamukat.github.io/markvspec/ja/)では、申込フォームを使って、操作の結果を仕様書から読み取るところから、画面を作って配布するところまで試せます。

- [見本のボタン名を変える](https://wamukat.github.io/markvspec/ja/manual/try/)
- [白紙から画面を作る](https://wamukat.github.io/markvspec/ja/manual/screen/)
- [やりたいことから探す](https://wamukat.github.io/markvspec/ja/manual/find/)

## 原稿を編集する方へ

公開対象は [製品コンセプト](concepts/index.md)、[manual](manual/index.md) と [reference](reference/index.md) 以下です。見出しは各ページの最初の行、ナビゲーションの順序は `docs-site/src/manual.json` で決めます。作例への相対リンクはサイトの生成時に展開します。

`start`、`guide`、`recipes`、`examples` は旧版の比較・自動検査用です。公開本文や検索には使いません。旧 URL の移動先は `docs-site/src/routes.mjs` にあります。英語版は翻訳まで独立した構成を使います。
