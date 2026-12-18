# MarkVSpec

<p>
  <img src="assets/markvspec-icon.svg" alt="MarkVSpec" width="96">
</p>

**AI に画面仕様を伝え、同じ仕様書から画面を確かめる。**

MarkVSpec では、画面ごとに一つの Markdown ファイルに、項目の配置や操作の結果を書きます。AI に変更を頼むときは、そのファイルを渡します。変更後は VS Code で仕様書とプレビューを並べて、意図した画面になったかを確認できます。

ログイン画面なら、入力中と認証中で何が変わるかを見比べられます。[MarkVSpec の考え方](https://wamukat.github.io/markvspec/ja/concepts/)

- 画面のワイヤーフレームをライブプレビューで確認
- レビュー用の設計書を HTML・PDF に出力
- Git の差分で仕様の変更箇所を確認

英語版は [README.md](README.md) を参照してください。

![Login 仕様の Markdown ソースと MarkVSpec VS Code プレビュー](assets/MarkVSpec.gif)

## まず試す

インストールせずに試すなら、[ブラウザで見学会の申し込み画面を作る](https://wamukat.github.io/markvspec/ja/guide/#workshop)から始められます。

### VS Code でファイルをプレビューする

リポジトリを clone していなくても試せます。

1. [VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=wamukat.markvspec)
   から VS Code 拡張を入れます。

   ```sh
   code --install-extension wamukat.markvspec
   ```

2. VS Code で任意のフォルダを開き、`hello.vspec.md` を作ります。

3. [5分で試す](https://wamukat.github.io/markvspec/ja/start/) の Hello Screen ソースを貼り付けて保存します。

4. 次のコマンドを実行します。

   ```text
   MarkVSpec: Open Preview
   ```

## 次に読むもの

- [ブラウザで見学会の申し込み画面を作る](https://wamukat.github.io/markvspec/ja/guide/#workshop)
- [Webサイト](https://wamukat.github.io/markvspec/)
- [5分で試す](https://wamukat.github.io/markvspec/ja/start/)
- [サンプル](https://wamukat.github.io/markvspec/examples/)
- [既存の仕様書を修正する（ガイド）](https://wamukat.github.io/markvspec/ja/guide/)
- [属性の値や制約を調べる（リファレンス）](https://wamukat.github.io/markvspec/ja/reference/)
- [レシピ](https://wamukat.github.io/markvspec/ja/recipes/)
