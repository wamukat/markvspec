# 外部入力と設定

<!-- markvspec-coverage:reference.page.configuration -->

設定を変えるときは、変更を反映させたい範囲から指定場所を選びます。

- **1つのファイル**　[Front Matter](#front-matter) で言語や辞書を指定します。複数画面の組み合わせは[プロジェクトファイル](#project-files)に記述します。
- **今回の出力だけ**　[CLI オプション](#cli-options)の `--messages` で辞書を指定します。ファイルの `messages` や近くの既定ファイルより優先されます。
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

[ファイル形式](file-format.md#プロジェクトファイル)にファイルの例があります。[CLI](cli.md#文書一覧出力) の `export document-list` にはプロジェクトファイルを1つ指定します。

## Renderer Message Files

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

## CLI Options

<!-- markvspec-coverage:external-input.cli-options -->

入力の展開方法は[CLI の入出力](cli.md#入力と出力)を参照してください。`export document-list` はプロジェクト索引1件だけを受け取ります。

| Option | 意味 |
| --- | --- |
| `--out <dir>` / `-o <dir>` | 全 export で必須の出力先。 |
| `--messages <path>` | HTML/PDF export で明示的に使う renderer message file。 |
| `--fail-on-warnings` | `validate` と `export project-summary` で警告も失敗扱いにする。 |
| `--version` / `-v` | インストール済み CLI version を表示する。 |

command syntax と入力は [CLI](cli.md) を参照してください。

## VS Code Extension Settings

<!-- markvspec-coverage:external-input.vscode-commands -->
<!-- markvspec-coverage:external-input.vscode-settings -->

拡張機能には MarkVSpec 専用のユーザー設定はありません。開いている画面やプロジェクトと、参照先の辞書や部分画面を読み取ります。`MarkVSpec: Open Preview`、`MarkVSpec: Format Structure`、`MarkVSpec: Export Static HTML`、`MarkVSpec: Export PDF`、`MarkVSpec: Refresh Preview` の使い分けは[VS Code コマンドの一覧](../start/preview.md#vs-code-コマンド)を参照してください。

## PDF Export Environment

CLI と VS Code 拡張は、OS に応じて Chrome、Edge、Brave、Chromium を探します。PDF 出力に失敗した場合は、まず HTML を出力してファイルを確認します。HTML が正しく表示される場合は、ブラウザの有無やフォント、印刷時の改ページを調べてください。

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
