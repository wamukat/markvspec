# 出力する仕様書の見出しを辞書で変える

<div id="仕様書の見出しを変える"></div>

[申込フォームの原文](https://github.com/wamukat/MarkVSpec/blob/main/examples/03-actions/form-submit-flow.vspec.md) と [CLI](share.md#cli-を用意する) を使い、出力した仕様書の「状態」を「画面の状態一覧」に変えます。辞書が使えるのは通常形式（`classic`）です。画面設計書形式（`handoff`）と `--messages` は併用できません。ボタンやエラーに書いた文言は原文どおり残ります。

**自分の画面で試す場合**は、`## States` のある原文のフォルダーで以下のコマンドを実行し、`form-submit-flow.vspec.md` を自分のファイル名に置き換えます。言語の指定がなければ冒頭の区切り線（半角ハイフン3個）で囲まれた範囲に `locale: ja` を追加します。すでに `locale: ja` なら、[必要なキー](../reference/configuration.md#見出しからキーを引く)を選び、`labels.yml` の作成から始めます。

## 一回だけ辞書を指定する

空の作業フォルダーに申込フォームを「Download raw file」で `form-submit-flow.vspec.md` として保存します。以下のコマンドはすべてこのフォルダーで実行します。

`form-submit-flow.vspec.md` の冒頭で `locale: en` を `locale: ja` に変更します。`ja` で始まる言語指定では日本語、それ以外や省略時は英語の標準ラベルを使います。

今回の実行だけに効くのは辞書を選ぶ `--messages` です。原文の言語変更は保存後も残ります。次の実習に進む場合は `ja` のままにし、最後に元の言語で出力したい場合は元の `locale` に戻し、追加した辞書の指定も外します。言語指定がなかった場合は、追加した `locale: ja` の行を削除します。

同じフォルダーに `labels.yml` を作ります。`messages` の下に、変えたいラベルだけを文字列で書きます。

```yaml
locale: ja
messages:
  states: 画面の状態一覧
  wireframe: 画面案
```

出力先を `ja` にして、末尾に `--messages labels.yml` を付けます。

```bash
markvspec export html form-submit-flow.vspec.md --out ja --messages labels.yml
```

端末の `messages:` に採用した辞書のパスが出ます。`ja/form-submit-flow.html` の目次で「画面の状態一覧」、各状態の図で「画面案」を確認します。重複メールの説明は `This email address is already registered.` のままです。これを訳す場合は[業務ルールとメッセージの定義](checks.md)を確認します。

PDF でも `markvspec export pdf form-submit-flow.vspec.md --out ja --messages labels.yml` を使えます。[主要な見出しとキーの対応表](../reference/configuration.md#見出しからキーを引く)にないキーは[標準ラベルの定義](https://github.com/wamukat/MarkVSpec/blob/main/packages/core/src/renderer-messages.ts)で元の文言を検索すると見つかります。

## 毎回同じ辞書を使う

一画面に固定するなら、原文 `form-submit-flow.vspec.md` を開き、冒頭の `locale: ja` の次の行に `messages: ./labels.yml` を同じ字下げで追加して保存します。辞書 `labels.yml` は変更しません。出力先を `fixed` に変え、`--messages labels.yml` を外します。端末に同じ辞書のパスが出れば設定できています。

```bash
markvspec export html form-submit-flow.vspec.md --out fixed
```

同じフォルダーの複数画面で共有するには、`labels.yml` を `markvspec.messages.ja.yml` という名前で原文の隣にコピーします。各原文の冒頭から `messages: ./labels.yml` を削除し、コマンドにも `--messages` を付けません。出力先は `shared` です。

```bash
markvspec export html form-submit-flow.vspec.md --out shared
```

端末の `messages:` が `markvspec.messages.ja.yml` で終わり、`shared/form-submit-flow.html` に「画面の状態一覧」があれば成功です。原文が `locale: ja-JP` でも、辞書名は `markvspec.messages.ja.yml`、辞書内の指定は `locale: ja` です。

CLI では次の順で一つの辞書を選び、その値で標準ラベルを上書きします。

1. `--messages` のパス。相対パスならコマンドを実行した場所が基準です。
2. 文書冒頭の `messages`。文書と同じフォルダーかその配下への相対パスを使います。絶対パスやフォルダー外への指定は警告されます。
3. 自動探索。出力形式に応じて次の範囲を探します。

| 操作 | 辞書を探す場所 |
| --- | --- |
| CLI で一画面を HTML にする | 原文のフォルダーから親へ、コマンドを実行したフォルダーまで。原文が実行場所の外にあれば原文のフォルダーのみ |
| CLI で一画面を PDF にする | 原文のフォルダーのみ |
| CLI でプロジェクト索引を HTML・PDF にする | 索引のフォルダーのみ。言語と辞書の指定も索引のものを使用 |
| VS Code でフォルダーを開いてプレビューする | 原文のフォルダーから、その原文を含むワークスペースフォルダーまで |

VS Code のプレビューでは、原文の `messages` が自動探索より優先されます。

例えば原文だけを作業フォルダー内の `screens` に移し、辞書を作業フォルダーに残したとします。作業フォルダーから `screens/form-submit-flow.vspec.md` を指定すると、単体 HTML は親の辞書を使い、単体 PDF は標準ラベルになります。両方に同じ辞書を使うには、両方のコマンドに `--messages markvspec.messages.ja.yml` を付けます。この配置を試した場合は、次の実習の前に原文を作業フォルダーに戻します。

各フォルダーでは `markvspec.messages.ja.yml`、`.ja.yaml`、`.ja.json` の順に探し、次に言語部分を省いた `markvspec.messages.yml`、`.yaml`、`.json` を探します。英語は `ja` を `en` に読み替えます。近いフォルダーの共通辞書が選ばれると、親にある言語別の辞書は使われません。

## 変更が出力に反映されないとき

共有用の辞書がある状態で、存在しないファイルを優先して指定してみます。

```bash
markvspec export html form-submit-flow.vspec.md --out missing --messages missing.yml
```

- **辞書を読み込めない場合**　`warning:` に `missing.yml` が出ます。採用した辞書がないため `messages:` 行は出ません。下位の共有辞書は使われず、`missing/form-submit-flow.html` の目次には標準の「状態」が出ます。ファイルの場所と拡張子を確認します。
- **指定を解除した場合**　`--messages missing.yml` を外して再実行すると、共有辞書のパスが出て、目次は「画面の状態一覧」に戻ります。原文の指定も自動探索の候補もなければ、警告も `messages:` 行も出ず、標準の「状態」になります。
- **一部のキーだけが誤っている場合**　例えば `states` を `statez` と書くと、`Unknown renderer message key` の警告と採用パスが出ます。「状態」は標準のままでも、正しい `wireframe` の「画面案」は反映されます。

[辞書が一部しか反映されないとき](../reference/configuration.md#辞書が一部しか反映されないとき)も参照してください。`must be a string` と出たら、数値や `true` のような値を引用符で囲みます。辞書の `locale` は文書の言語と合わせてください。

警告があっても出力ファイルは作られます。修正後はもう一度同じ形式で出力し、見出しを確認してから[受け手に渡します](share.md)。
