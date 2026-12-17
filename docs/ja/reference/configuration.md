# 外部入力と設定

<!-- markvspec-coverage:reference.page.configuration -->

設定を変えるときは、変更を反映させたい範囲から指定場所を選びます。

- **1つの原稿**　[Front Matter](#front-matter) で言語や辞書を指定します。複数画面の組み合わせは[プロジェクトファイル](#project-files)に記述します。
- **今回の出力だけ**　[CLI オプション](#cli-options)の `--messages` で辞書を指定します。原稿の `messages` や近くの既定ファイルより優先されます。
- **環境ごとの違い**　[VS Code](#vs-code-extension-settings) と [PDF 出力環境](#pdf-export-environment)を確認します。

## 入力の一覧

| 入力 | 書く場所 | 使う機能 |
| --- | --- | --- |
| 画面文書メタデータ | `.vspec.md` の YAML Front Matter | parser、preview、export |
| project file | `.vspec.project.md` | project preview、project HTML/PDF export、`export document-list` |
| renderer messages | CLI `--messages`、Front Matter `messages`、近傍の `markvspec.messages.*` file | HTML/PDF export、VS Code preview label |
| CLI options | `--out`、`--messages`、`--fail-on-warnings` などの command line flag | CLI validation / export |
| VS Code commands | extension が提供する Command Palette command | VS Code preview、format、export、refresh |
| PDF browser | インストール済み Chrome-compatible browser | PDF export |

## Front Matter

<!-- markvspec-coverage:external-input.front-matter-fields -->

`.vspec.md` の冒頭には、`id`、`type`、`title`、`route`、`locale` など文書全体の情報と、ほかのファイルへの参照を書きます。要素、配置、操作、検証、業務ルールは本文に書きます。詳しくは[ファイル形式](file-format.md)を参照してください。

## Project Files

<!-- markvspec-coverage:external-input.project-file-fields -->

`.vspec.project.md` に、対象の画面とテンプレートを列挙します。フォルダー内のファイルは自動で追加されません。プレビューでは概要、注記、画面とテンプレートの一覧、遷移、診断を確認できます。

[ファイル形式](file-format.md)に原稿の例があります。[CLI](cli.md) の `export document-list` にはプロジェクトファイルを1つ指定します。

## Renderer Message Files

<!-- markvspec-coverage:external-input.renderer-message-resolution -->

例えば、設計書のワイヤーフレームの見出しを「Canvas」にするには、次の内容を `labels.yml` として原稿の横に保存します。ボタンの文言は原稿に残ります。

```yaml
messages:
  wireframe: Canvas
```

```bash
npx @markvspec/cli@latest export html hello.vspec.md --out out --messages labels.yml
```

`out/hello.html` で「Canvas」を確認します。反映されない場合は、次の優先順で辞書の場所を確認してください。

1. CLI `--messages <path>`。
2. Front Matter `messages: ./file.yml`。
3. source 近傍の default file: `markvspec.messages.<locale>.yml`、
   `markvspec.messages.<locale>.yaml`、`markvspec.messages.<locale>.json`、
   `markvspec.messages.yml`、`markvspec.messages.yaml`、`markvspec.messages.json`。

指定した辞書が見つからない、形式が不正、または許可された範囲外にある場合は、警告が出て組み込みのラベルが使われます。未対応のキーや文字列以外の値が含まれる場合は、警告が出て該当する項目だけが無視され、有効な指定は反映されます。詳しくは [CLI](cli.md#表示メッセージ) を参照してください。

## CLI Options

<!-- markvspec-coverage:external-input.cli-options -->

CLI の validation / export は source file、directory、glob を受け取ります。主な option は
次の通りです。

| Option | 意味 |
| --- | --- |
| `--out <dir>` | export command の出力 directory。 |
| `--messages <path>` | HTML/PDF export で明示的に使う renderer message file。 |
| `--fail-on-warnings` | `validate` で warning も失敗扱いにする。 |
| `--version` / `-v` | インストール済み CLI version を表示する。 |

command syntax と入力は [CLI](cli.md) を参照してください。

## VS Code Extension Settings

<!-- markvspec-coverage:external-input.vscode-commands -->
<!-- markvspec-coverage:external-input.vscode-settings -->

拡張機能には MarkVSpec 専用のユーザー設定はありません。開いている画面やプロジェクトと、参照先の辞書や部分画面を読み取ります。`MarkVSpec: Open Preview`、`MarkVSpec: Format Structure`、`MarkVSpec: Export Static HTML`、`MarkVSpec: Export PDF`、`MarkVSpec: Refresh Preview` の使い分けは[プレビュー](../start/preview.md)を参照してください。

## PDF Export Environment

CLI と VS Code 拡張は、OS に応じて Chrome、Edge、Brave、Chromium を探します。PDF 出力に失敗した場合は、まず HTML を出力して原稿を確認します。HTML が正しく表示される場合は、ブラウザの有無やフォント、印刷時の改ページを調べてください。

## 注意点

- MarkVSpec は JSON を authoring configuration format として要求しません。
- canonical input は source file です。外部入力で Markdown body の screen structure、
  action behavior、validation rule を置き換えないでください。
- implementation framework settings は、明示的に implementation mapping を説明する場合を
  除き、MarkVSpec source の外に置きます。

## 関連ページ

- [ファイル形式](file-format.md)
- [CLI](cli.md)
- [Preview](../start/preview.md)
- [制限事項](limitations.md)
