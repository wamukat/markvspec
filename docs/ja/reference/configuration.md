# 外部入力と設定

<!-- markvspec-coverage:reference.page.configuration -->

出力に使う言語や辞書は、設定を反映させたい範囲から指定場所を選びます。

- **1つのファイル**　[Front Matter](#front-matter) で言語や辞書を指定します。複数画面の組み合わせは[プロジェクトファイル](#project-files)に記述します。
- **今回の出力だけ**　[CLI オプション](#cli-options)の `--messages` で辞書を指定します。ファイルの `messages` や近くの既定ファイルより優先されます。
- **環境ごとの違い**　[VS Code](#vs-code-extension-settings) と [PDF 出力環境](#pdf-export-environment)を確認します。

**URL から画面に渡す値**　URL の `?page=3` を受け取り、次の操作でもページ番号を使う場合は、[画面データ](../guide/screen-data.md)で値の保存先と有効範囲を確認してください。

## 入力の一覧

| 入力 | 書く場所 | 使う機能 |
| --- | --- | --- |
| 画面の基本情報 | `.vspec.md` 冒頭の YAML（Front Matter） | 構文解析、プレビュー、出力 |
| プロジェクト定義 | `.vspec.project.md` | プロジェクトのプレビューと HTML・PDF 出力、`export document-list` |
| 表示ラベルの辞書 | CLI の `--messages`、Front Matter の `messages`、近くの `markvspec.messages.*` ファイル | HTML・PDF 出力と VS Code プレビューのラベル |
| CLI のオプション | `--out`、`--messages`、`--fail-on-warnings` など | CLI での検証と出力 |
| VS Code のコマンド | コマンドパレットで拡張機能のコマンドを選択 | プレビュー、整形、出力、再読み込み |
| PDF 作成用ブラウザー | インストール済みの Chrome 互換ブラウザー | PDF 出力 |

## Front Matter

<!-- markvspec-coverage:external-input.front-matter-fields -->

`.vspec.md` の冒頭には、`id`、`type`、`title`、`route`、`locale` など文書全体の情報と、ほかのファイルへの参照を書きます。要素、配置、操作、検証、業務ルールは本文に書きます。詳しくは[ファイル形式](file-format.md)を参照してください。

<div id="project-files"></div>

## プロジェクト定義

<!-- markvspec-coverage:external-input.project-file-fields -->

`.vspec.project.md` に、対象の画面とテンプレートを列挙します。フォルダー内のファイルは自動で追加されません。プレビューでは概要、注記、画面とテンプレートの一覧、遷移、診断を確認できます。

[ファイル形式](file-format.md#プロジェクトファイル)にファイルの例があります。[CLI](cli.md#文書一覧出力) の `export document-list` にはプロジェクトファイルを1つ指定します。

<div id="renderer-message-files"></div>

## 表示ラベルの辞書

<!-- markvspec-coverage:external-input.renderer-message-resolution -->

例えば、設計書のワイヤーフレームの見出しを「Canvas」にするには、次の内容を `labels.yml` として `.vspec.md` と同じフォルダーに保存します。ボタンの文言は `.vspec.md` に残ります。

```yaml
messages:
  wireframe: Canvas
```

```bash
npx @markvspec/cli@latest export html hello.vspec.md --out out --messages labels.yml
```

`out/hello.html` で「Canvas」を確認します。反映されない場合は、次の優先順で辞書の場所を確認してください。

1. CLI の `--messages <path>`。相対パスの起点はコマンドの実行ディレクトリです。
2. [Front Matter](file-format.md#front-matter) の `messages: ./file.yml`。ファイルのディレクトリ内を相対パスで指定します。CLI は絶対パスや範囲外の指定を警告して除外し、既定ファイルを探せます。
3. ファイルのあるディレクトリから親へ進み、最初に見つけた1ファイルを使います。各階層で `markvspec.messages.<locale>.yml`、同じ名前の `.yaml`、`.json`、次に `markvspec.messages.yml`、`.yaml`、`.json` の順です。近くの共通辞書が親の言語別辞書に優先します。

CLI の単体 HTML 出力では実行ディレクトリまで探します。ファイルがその外にある場合はファイルのディレクトリだけです。CLI のプロジェクト HTML と PDF では入力ファイルのディレクトリだけを探し、ワークスペース内でのプレビューではそのルートまで探します。

### 辞書が一部しか反映されないとき

| [CLI の出力](cli.md#表示メッセージ)で確認すること | ラベルの結果 |
| --- | --- |
| 既定ファイルなし | 警告なしで組み込みのラベルを使用 |
| 選んだファイルが読めない、構文が不正、または `messages` がオブジェクトでない | 警告して組み込みに戻る。次の辞書は読まない |
| 辞書の `locale` がファイルと異なる | 警告するが有効な項目を適用 |
| 未知のキーや文字列以外の値 | 該当項目だけを警告して無視。例えば `action: 42` があっても `wireframe: Canvas` は有効 |

<details>
<summary>対応キー一覧（アルファベット順）</summary>

- **A**　`action`, `actionDetails`, `actionTransitions`, `actionable`, `actions`, `all`, `always`, `any`, `author`, `autoUpdate`, `autoUpdatePreview`, `availability`
- **B**　`basicInfo`, `businessRule`, `businessRules`
- **C**　`case`, `check`, `clientCrossFieldValidations`, `clientFieldValidations`, `columns`, `comparisonGuide`, `comparisonOpen`, `comparisonSelected`, `condition`, `conditionAnd`, `conditionDisabledShort`, `conditionEnabledShort`, `conditionHiddenShort`, `conditionNot`, `conditionNotEvaluated`, `conditionOr`, `conditionVisibleShort`, `conditionWhenShort`, `conditions`, `constraints`, `content`, `contents`, `contentsEmpty`, `contentsError`, `contentsLoading`, `controlledActiveInThisState`, `controlledBy`, `controlledContent`, `controlledInactiveInThisState`
- **D**　`date`, `default`, `defaultValue`, `definitionContent`, `definitionDefinitions`, `description`, `diagnostics`, `disabledWhen`, `display`, `displayCondition`, `displayContentSpec`, `displayLayoutOnlyChanged`, `displayLocation`, `displayReceives`, `displaySource`, `displayUpdates`, `displayValue`, `displayedAt`, `displayedMessages`
- **E**　`element`, `elementSummary`, `elements`, `embeddedPreview`, `enabledWhen`, `error`, `errorCode`, `errorCodes`
- **F**　`feedback`, `field`, `fields`, `formControls`, `formGroups`, `format`, `fragmentContent`, `freeFormSections`, `from`
- **H**　`hideContents`, `history`
- **I**　`id`, `initial`, `initialValueSource`, `input`, `inputFormSpec`, `inputRequired`, `inputSpec`, `inputs`, `items`
- **K**　`kind`
- **L**　`label`, `labelSrc`, `layout`, `layouts`, `level`, `line`, `loaded`, `locale`
- **M**　`marker`, `markerVisibility`, `markers`, `mermaidHideSource`, `mermaidRenderFailed`, `mermaidRendering`, `mermaidShowSource`, `mermaidUnavailable`, `message`, `missing`, `model`
- **N**　`name`, `navigation`, `noVisibleElements`, `none`, `notPlacedInCurrentLayout`, `notes`
- **O**　`object`, `options`, `other`, `otherMetadata`, `outcome`, `overview`, `owner`
- **P**　`parameters`, `params`, `partial`, `partialReferences`, `partialUpdates`, `path`, `preview`, `previewUpdate`, `process`, `processContent`, `processContinue`, `processDescription`, `processDisplay`, `processEffect`, `processElement`, `processFragment`, `processGroup`, `processMessage`, `processModalOverlay`, `processMode`, `processNavigateTo`, `processOverlay`, `processParallelGroup`, `processReceive`, `processRequest`, `processResponse`, `processServer`, `processSetState`, `processSkipWhen`, `processStop`, `processToastOverlay`, `processUpdate`, `processWhen`, `project`, `projectNotes`, `projectOverview`, `projectTransitionDiagram`, `projectTransitions`, `properties`, `purpose`
- **R**　`readonly`, `references`, `refresh`, `refreshPreview`, `repeated`, `repeatedGuide`, `request`, `required`, `requiredNo`, `requiredYes`, `responses`, `result`, `rootLayouts`, `route`, `routeParameters`, `rows`, `rule`, `ruleText`, `rules`, `run`
- **S**　`sample`, `scenarioSampleRowsUnit`, `scenarioSamples`, `scope`, `screen`, `screenTransitions`, `screens`, `setting`, `settingItems`, `settings`, `severity`, `showContents`, `showRepeatedContent`, `sideEffects`, `slot`, `slots`, `sourceJumpHint`, `sourceJumpUnavailable`, `src`, `state`, `stateChanges`, `stateComparison`, `stateFlow`, `stateTransitionAxisDescription`, `stateTransitionNotes`, `stateTransitionTableReference`, `stateViews`, `states`, `status`, `statusIdMismatch`, `statusWrongType`, `submit`, `systemEvents`
- **T**　`target`, `targetType`, `template`, `templateReference`, `templates`, `textValue`, `title`, `to`, `toggleContents`, `toggleMarker`, `tone`, `transitions`, `trigger`, `triggeredActions`, `triggeredBy`, `type`
- **U**　`update`, `url`
- **V**　`validation`, `validationRules`, `value`, `valueModel`, `version`, `view`, `viewContext`, `viewContextSamples`, `viewContexts`, `viewport`, `visibleWhen`
- **W**　`when`, `wireframe`

</details>

廃止済みの次のキーは警告なしで無視されます。`pdfExportNotes`, `printNoteBrowser`, `printNoteMermaid`, `printNoteTables`.

<div id="cli-options"></div>

## CLI のオプション

<!-- markvspec-coverage:external-input.cli-options -->

入力の展開方法は[CLI の入出力](cli.md#入力と出力)を参照してください。`export document-list` はプロジェクト索引1件だけを受け取ります。

| オプション | 意味 |
| --- | --- |
| `--out <dir>` / `-o <dir>` | すべての出力形式で必須の出力先。 |
| `--messages <path>` | HTML・PDF 出力に使う表示ラベルの辞書を指定する。 |
| `--fail-on-warnings` | `validate` と `export project-summary` で警告も失敗扱いにする。 |
| `--version` / `-v` | [そのコマンドで起動した CLI の版](cli.md#バージョン)を表示する。 |

コマンドの書き方と入力は [CLI](cli.md) を参照してください。

<div id="vs-code-extension-settings"></div>

## VS Code 拡張機能の設定

<!-- markvspec-coverage:external-input.vscode-commands -->
<!-- markvspec-coverage:external-input.vscode-settings -->

拡張機能には MarkVSpec 専用のユーザー設定はありません。開いている画面やプロジェクトと、参照先の辞書や部分画面を読み取ります。`MarkVSpec: Open Preview`、`MarkVSpec: Format Structure`、`MarkVSpec: Export Static HTML`、`MarkVSpec: Export PDF`、`MarkVSpec: Refresh Preview` の使い分けは[VS Code コマンドの一覧](../start/preview.md#vs-code-コマンド)を参照してください。

<div id="pdf-出力環境"></div>

<div id="pdf-export-environment"></div>

## PDF 出力に必要な環境

CLI と VS Code 拡張は、OS に応じて Chrome、Edge、Brave、Chromium を探します。PDF 出力に失敗した場合は、まず HTML を出力してファイルを確認します。HTML が正しく表示される場合は、ブラウザの有無やフォント、印刷時の改ページを調べてください。

## 注意点

- 仕様書を書くために JSON 形式の設定ファイルを用意する必要はありません。
- 画面の構造、操作時の動作、入力の検証規則は、仕様書の Markdown 本文に書きます。外部設定で置き換えないでください。
- 実装に使うフレームワークの設定は、仕様書とは別に管理します。仕様と実装の対応を説明するときだけ、必要な設定を仕様書に記載します。

## 関連ページ

- [ファイル形式](file-format.md)
- [CLI](cli.md)
- [Preview](../start/preview.md)
- [制限事項](limitations.md)
