# MarkVSpec

<p>
  <img src="assets/markvspec-icon.svg" alt="MarkVSpec" width="96">
</p>

**画面仕様を Markdown で書き、プレビューで確かめる。**

MarkVSpec では、画面ごとに一つの Markdown ファイルに、項目の配置や操作の結果を書きます。VS Code で仕様書と画面を並べて、実装する前にチームで動きを確認できます。

[ログイン画面の例](https://wamukat.github.io/markvspec/examples/showcase/login-basic.html)で、入力中（`idle`）と認証中（`authenticating`）を見比べてみましょう。認証中は「Sign in」ボタンを含むフォーム全体が無効になり、「Signing in...」が表示されます。[MarkVSpec の考え方](https://wamukat.github.io/markvspec/ja/concepts/)

- 画面のワイヤーフレームをライブプレビューで確認
- レビュー用の設計書を HTML・PDF に出力
- Git の差分で仕様の変更箇所を確認

英語版は [README.md](README.md) を参照してください。

![Login 仕様の Markdown ソースと MarkVSpec VS Code プレビュー](assets/MarkVSpec.gif)

## まず試す

インストールせずに[ブラウザで見学会の申し込み画面を作れます](https://wamukat.github.io/markvspec/ja/guide/#workshop)。編集内容を残すには、ページを閉じる前に **Download** で `hello-screen.vspec.md` を保存します。

### VS Code でファイルをプレビューする

リポジトリを clone していなくても試せます。

1. [VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=wamukat.markvspec)
   から MarkVSpec 拡張を入れます。ターミナルから入れる場合は次のコマンドを使います。

   ```sh
   code --install-extension wamukat.markvspec
   ```

2. VS Code でダウンロードしたファイルを開きます。新しく作る場合は、任意のフォルダーに `hello.vspec.md` を作り、[5分で試す](https://wamukat.github.io/markvspec/ja/start/) の Hello Screen の全文を貼り付けて保存します。

3. 仕様書を開いたまま **F1** で VS Code のコマンドパレットを開き、`MarkVSpec: Open Preview` を選びます。

Markdown の右隣にプレビューが開きます。見学会の例なら編集した文言が、Hello Screen なら「Hello MarkVSpec」と「Continue」がワイヤーフレームに表示されます。

## 次に読むもの

- [ブラウザで見学会の申し込み画面を作る](https://wamukat.github.io/markvspec/ja/guide/#workshop)
- [Webサイト](https://wamukat.github.io/markvspec/)
- [5分で試す](https://wamukat.github.io/markvspec/ja/start/)
- [サンプル](https://wamukat.github.io/markvspec/examples/)
- [既存の仕様書を修正する（ガイド）](https://wamukat.github.io/markvspec/ja/guide/)
- [属性の値や制約を調べる（リファレンス）](https://wamukat.github.io/markvspec/ja/reference/)
- [以前の版で書いた仕様書を移行する](https://wamukat.github.io/markvspec/ja/guide/migration/)
- [レシピ](https://wamukat.github.io/markvspec/ja/recipes/)
