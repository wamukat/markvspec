# 仕様書の見出しを変える

[申込フォームの原文](https://github.com/wamukat/MarkVSpec/blob/main/examples/03-actions/form-submit-flow.vspec.md) と [CLI](share.md) を使い、出力した仕様書の「状態」を「画面の状態一覧」に変えます。ボタンやエラーに書いた文言は原文どおり残ります。

## 一回だけ辞書を指定する

`form-submit-flow.vspec.md` の冒頭で `locale: en` を `locale: ja` に変更します。`ja` で始まる言語指定では日本語、それ以外や省略時は英語の標準ラベルを使います。

同じフォルダーに `labels.yml` を作ります。`messages` の下に、変えたいラベルだけを文字列で書きます。

```yaml
locale: ja
messages:
  states: 画面の状態一覧
  wireframe: 画面案
```

```bash
markvspec export html form-submit-flow.vspec.md --out ja --messages labels.yml
```

端末の `messages:` に採用した辞書のパスが出ます。`ja/form-submit-flow.html` の目次で「画面の状態一覧」、各状態の図で「画面案」を確認します。重複メールの説明は `This email address is already registered.` のままです。これを訳す場合は[業務ルールとメッセージの定義](checks.md)を確認します。

PDF でも `markvspec export pdf form-submit-flow.vspec.md --out ja --messages labels.yml` を使えます。ほかのキーは[標準ラベルの定義](https://github.com/wamukat/MarkVSpec/blob/main/packages/core/src/renderer-messages.ts)で元の文言を検索すると見つかります。

## 毎回同じ辞書を使う

一画面に固定するなら、冒頭の `locale: ja` の次の行に `messages: ./labels.yml` を追加して保存します。次のように `--messages` を外しても同じパスが出れば設定できています。

```bash
markvspec export html form-submit-flow.vspec.md --out fixed
```

複数画面で共有するには `markvspec.messages.ja.yml` という名前で共通のフォルダーに置き、個別の指定を外します。CLI では次の順で一つの辞書を選び、その値で標準ラベルを上書きします。

1. `--messages` のパス。相対パスならコマンドを実行した場所が基準です。
2. 文書冒頭の `messages`。文書と同じフォルダーかその配下への相対パスを使います。絶対パスやフォルダー外への指定は警告されます。
3. 自動探索。文書のフォルダーから親へ、コマンドを実行したフォルダーまで探します。文書が実行場所の外にあれば文書のフォルダーだけが対象です。プロジェクト索引を出力するときは索引の言語と設定を使い、自動探索も索引のフォルダー内に限られます。

各フォルダーでは `markvspec.messages.ja.yml`、`.ja.yaml`、`.ja.json` の順に探し、次に言語部分を省いた `markvspec.messages.yml`、`.yaml`、`.json` を探します。英語は `ja` を `en` に読み替えます。近いフォルダーの共通辞書が選ばれると、親にある言語別の辞書は使われません。

## 変更が出力に反映されないとき

`messages:` のパスと、出力時の `warning` を一緒に確認します。指定した辞書が読めなければ場所と拡張子、`Unknown renderer message key` ならキーの綴りを確認します。`must be a string` と出たら、数値や `true` のような値を引用符で囲みます。辞書の `locale` は文書の言語と合わせてください。

警告があっても出力ファイルは作られます。修正後はもう一度同じ形式で出力し、見出しを確認してから[受け手に渡します](share.md)。
