# 外部入力と設定

<!-- markvspec-coverage:reference.page.configuration -->

HTML・PDF の形式は、[VS Code の設定](#vs-code-extension-settings)または [CLI のオプション](#cli-options)で選びます。既定は通常形式（`classic`）です。形式を選べない版でも通常形式で出力できます。

プレビューと通常形式の見出しを変えるには、辞書を使う範囲から指定場所を選びます。

- **今回の CLI 出力だけ**　[CLI オプション](#cli-options)の `--messages` で辞書を指定します。ファイルの `messages` や近くの既定ファイルより優先されます。
- **1つのファイル**　[Front Matter](#front-matter) で言語や辞書を指定します。複数画面の組み合わせは[プロジェクトファイル](#project-files)に記述します。
- **複数のファイル**　[既定の辞書を探す範囲](#既定の辞書を探す範囲)は、プレビューと HTML・PDF で異なります。

## 外部入力の種類と指定先を調べる

### 入力の一覧

| 入力 | 書く場所 | 使う機能 |
| --- | --- | --- |
| 画面の基本情報 | `.vspec.md` 冒頭の YAML（Front Matter） | 構文解析、プレビュー、出力 |
| プロジェクト定義 | `.vspec.project.md` | プロジェクトのプレビューと HTML・PDF 出力、`export document-list` |
| 表示ラベルの辞書 | CLI では `--messages`、共通で Front Matter の `messages`、近くの `markvspec.messages.*` ファイル | 通常形式の HTML・PDF と VS Code プレビューのラベル |
| CLI のオプション | `--out`、`--messages`、`--fail-on-warnings` など | CLI での検証と出力 |
| VS Code の設定 | [`markvspec.exportFormat`](#vs-code-extension-settings)（対応版） | 拡張機能から出力する HTML・PDF の形式 |

**URL から画面に渡す値**　URL の `?page=3` を受け取り、次の操作でもページ番号を使う場合は、[商品一覧の原文を保存](../manual/load.md)してから、[評価用の入力を作り](../manual/load.md#許可拒否不正値を試す)、[ページ番号が次の取得に渡るまで](../manual/load.md#page-request)を追います。

## 原稿とプロジェクトに設定を書く

### Front Matter

<!-- markvspec-coverage:external-input.front-matter-fields -->

`.vspec.md` の冒頭には、`id`、`type`、`title`、`route`、`locale` など文書全体の情報と、ほかのファイルへの参照を書きます。要素、配置、操作、検証、業務ルールは本文に書きます。別途 JSON の設定ファイルを作る必要はありません。詳しくは[ファイル形式](file-format.md)を参照してください。

<div id="project-files"></div>

<div id="プロジェクト定義"></div>

### プロジェクト索引に含める画面とテンプレート

<!-- markvspec-coverage:external-input.project-file-fields -->

`.vspec.project.md` に、対象の画面とテンプレートを列挙します。索引に含めたファイルがプレビューや出力の対象です。フォルダー内のファイルは自動で追加されません。

[ファイル形式](file-format.md#プロジェクトファイル)にファイルの例があります。[文書一覧の入力条件](cli.md#文書一覧出力)も確認できます。

<div id="renderer-message-files"></div>

<div id="表示ラベルの辞書"></div>

## プレビューや出力のラベルを辞書で変更する

<!-- markvspec-coverage:external-input.renderer-message-resolution -->

画面設計書形式（`handoff`）には、Front Matter の `messages` も近くの辞書も反映されません。CLI で `--format handoff` と `--messages` を併用するとエラーになります。

例えば、通常形式のワイヤーフレームの見出しを「Canvas」にするには、次の内容を `labels.yml` として `.vspec.md` と同じフォルダーに保存します。ボタンの文言は `.vspec.md` に残ります。Node.js 22 以上と npm を用意し、[申込フォームの原文](https://github.com/wamukat/markvspec/blob/main/examples/03-actions/form-submit-flow.vspec.md) のあるフォルダーで試します。

```yaml
messages:
  wireframe: Canvas
```

```bash
npx @markvspec/cli@latest export html form-submit-flow.vspec.md --out out --messages labels.yml
```

`out/form-submit-flow.html` で「Canvas」を確認します。反映されない場合は、次の優先順で辞書の場所を確認してください。

1. CLI の `--messages <path>`。相対パスの起点はコマンドの実行ディレクトリです。
2. [Front Matter](file-format.md#front-matter) の `messages: ./file.yml`。ファイルのディレクトリ内を相対パスで指定します。CLI は絶対パスや範囲外の指定を警告して除外し、既定ファイルを探せます。
3. ファイルのあるフォルダーから[出力別の探索範囲](#既定の辞書を探す範囲)内で、最初に見つけた1ファイルを使います。各階層で `markvspec.messages.<locale>.yml`、同じ名前の `.yaml`、`.json`、次に `markvspec.messages.yml`、`.yaml`、`.json` の順です。親まで探す場合は、近くの共通辞書が親の言語別辞書に優先します。CLI の PDF とプロジェクト HTML は親を探しません。

### 見出しからキーを引く

`messages:` の一段下に、変更したい見出しのキーと文字列を書きます。キーの大文字と小文字を区別します。

| 英語 | 日本語 | キー |
| --- | --- | --- |
| Basic Info | 基本情報 | `basicInfo` |
| State Views | 状態ビュー | `stateViews` |
| Wireframe | ワイヤーフレーム | `wireframe` |
| Action Details | アクション詳細 | `actionDetails` |
| Field Validations | 単項目検査 | `fieldValidations` |
| Cross-field Validations | 複合項目検査 | `crossFieldValidations` |
| Business Rules | 業務ルール | `businessRules` |
| Diagnostics | 診断 | `diagnostics` |

旧辞書の `clientFieldValidations` と `clientCrossFieldValidations` は読み込めます。単項目検査と複合項目検査の見出しを上書きするには、それぞれ `fieldValidations` と `crossFieldValidations` に書き替えてください。

各検査の場所は `validationRunClient`、`validationRunServer`、`validationRunUnspecified` で変更できます。工程の入力検査は `fieldValidationSequence`（見出し）、`fieldValidationSequenceNote`（欄ごとの打ち切りの説明）、`fieldValidationCandidateCodes`（エラーコード候補）を使います。検査の詳細では `fieldValidationReferences` が参照元の見出し、`fieldValidationReferenceOrder` が欄内の順番を表示します。順番のラベルを変更するときも `{order}` を残してください。

画面上のボタンや入力エラーの文言は原文で変更します。見出しごとの違いは[辞書を差し替える実習](../manual/labels.md)で確認できます。

### 既定の辞書を探す範囲

| プレビューまたは通常形式の出力 | 検索範囲 |
| --- | --- |
| CLI の単体 HTML | 仕様書のフォルダーからコマンドの実行フォルダーまで。仕様書がその外にあれば仕様書のフォルダーだけ |
| CLI のプロジェクト HTML、CLI の PDF | 入力した画面または索引のフォルダーだけ |
| VS Code のプレビュー、Static HTML、PDF（ワークスペース内） | 仕様書または索引のフォルダーからワークスペースのルートまで |

例えば `locale: ja` の原文 `screens/hello.vspec.md` の一つ上にだけ `markvspec.messages.ja.yml` があるとします。`screens` の親フォルダーを VS Code で開いた場合、プレビューと拡張の Static HTML、PDF には辞書が反映されます。同じ場所で CLI を実行すると、単体 HTML には反映されても PDF には反映されません。両方に使うには、仕様書と同じフォルダーに辞書を置くか、CLI の `--messages` で明示します。

<div id="辞書が一部しか反映されないとき"></div>

### 辞書の全部または一部が反映されないとき

| [CLI の出力](cli.md#表示メッセージ)で確認すること | ラベルの結果 |
| --- | --- |
| 既定ファイルなし | 警告なしで組み込みのラベルを使用 |
| 選んだファイルが読めない、構文が不正、または `messages` がオブジェクトでない | 警告して組み込みに戻る。次の辞書は読まない |
| 辞書の `locale` がファイルと異なる | 警告するが有効な項目を適用 |
| 未知のキーや文字列以外の値 | 該当項目だけを警告して無視。例えば `action: 42` があっても `wireframe: Canvas` は有効 |

`actionStartState` はアクション詳細の「開始状態」、`from` は状態遷移の「遷移元」に使います。`stateComparison`、`comparisonGuide`、`comparisonOpen`、`comparisonSelected` は辞書に指定できますが、通常形式では状態比較の節は表示されません。

<details>
<summary>対応キー一覧（アルファベット順）</summary>

- **A**　`action`, `actionDetails`, `actionStartState`, `actionTransitions`, `actionable`, `actions`, `all`, `always`, `any`, `author`, `autoUpdate`, `autoUpdatePreview`, `availability`
- **B**　`basicInfo`, `branchCases`, `branchDispatch`, `branchName`, `branchResponse`, `branchValidation`, `businessRule`, `businessRules`
- **C**　`case`, `check`, `clientCrossFieldValidations`, `clientFieldValidations`, `columns`, `comparisonGuide`, `comparisonOpen`, `comparisonSelected`, `condition`, `conditionAnd`, `conditionDisabledShort`, `conditionEnabledShort`, `conditionHiddenShort`, `conditionNot`, `conditionNotEvaluated`, `conditionOr`, `conditionVisibleShort`, `conditionWhenShort`, `conditions`, `constraints`, `content`, `contents`, `contentsEmpty`, `contentsError`, `contentsLoading`, `controlledActiveInThisState`, `controlledBy`, `controlledContent`, `controlledInactiveInThisState`, `crossFieldValidations`
- **D**　`date`, `default`, `defaultValue`, `definitionContent`, `definitionDefinitions`, `description`, `diagnostics`, `diagramFitWidth`, `diagramZoomIn`, `diagramZoomOut`, `disabledWhen`, `display`, `displayCondition`, `displayContentSpec`, `displayLayoutOnlyChanged`, `displayLocation`, `displayReceives`, `displaySource`, `displayUpdates`, `displayValue`, `displayedAt`, `displayedMessages`
- **E**　`element`, `elementLabel`, `elementSummary`, `elements`, `embeddedPreview`, `enabledWhen`, `error`, `errorCode`, `errorCodes`
- **F**　`feedback`, `field`, `fields`, `fieldValidationCandidateCodes`, `fieldValidationReferenceOrder`, `fieldValidationReferences`, `fieldValidations`, `fieldValidationSequence`, `fieldValidationSequenceNote`, `formControls`, `formGroups`, `formName`, `formSubmission`, `format`, `fragmentContent`, `freeFormSections`, `from`
- **H**　`hideContents`, `history`
- **I**　`id`, `initial`, `initialValueSource`, `input`, `inputFormSpec`, `inputRequired`, `inputSpec`, `inputs`, `items`
- **K**　`kind`
- **L**　`label`, `labelSrc`, `layout`, `layouts`, `level`, `line`, `loaded`, `locale`
- **M**　`marker`, `markerVisibility`, `markers`, `mermaidHideSource`, `mermaidRenderFailed`, `mermaidRendering`, `mermaidShowSource`, `mermaidUnavailable`, `message`, `missing`, `model`
- **N**　`name`, `navigation`, `noVisibleElements`, `none`, `notPlacedInCurrentLayout`, `notes`
- **O**　`object`, `options`, `other`, `otherMetadata`, `outcome`, `overview`, `owner`
- **P**　`parameters`, `params`, `partial`, `partialReferences`, `partialUpdates`, `path`, `preview`, `previewUpdate`, `process`, `processContent`, `processContinue`, `processDescription`, `processDisplay`, `processEffect`, `processElement`, `processFragment`, `processGroup`, `processMessage`, `processModalOverlay`, `processMode`, `processNavigateTo`, `processOverlay`, `processParallelGroup`, `processReceive`, `processRequest`, `processResponse`, `processServer`, `processSetState`, `processSkipWhen`, `processStop`, `processToastOverlay`, `processUpdate`, `processWhen`, `project`, `projectNotes`, `projectOverview`, `projectTransitionDiagram`, `projectTransitions`, `properties`, `purpose`
- **R**　`readonly`, `references`, `refresh`, `refreshPreview`, `repeated`, `repeatedGuide`, `request`, `required`, `requiredNo`, `requiredYes`, `responseCondition`, `responseSource`, `responses`, `result`, `rootLayouts`, `route`, `routeParameters`, `rows`, `rule`, `ruleText`, `rules`, `run`
- **S**　`sample`, `scenarioSampleRowsUnit`, `scenarioSamples`, `scope`, `screen`, `screenTransitions`, `screens`, `setting`, `settingItems`, `settings`, `severity`, `showContents`, `showRepeatedContent`, `sideEffects`, `slot`, `slots`, `sourceJumpHint`, `sourceJumpUnavailable`, `src`, `state`, `stateChanges`, `stateComparison`, `stateFlow`, `stateTransitionAxisDescription`, `stateTransitionNotes`, `stateTransitionTableReference`, `stateViews`, `states`, `status`, `statusIdMismatch`, `statusWrongType`, `submit`, `systemEvents`
- **T**　`target`, `targetType`, `template`, `templateReference`, `templates`, `textValue`, `title`, `to`, `toggleContents`, `toggleMarker`, `tone`, `transitions`, `trigger`, `triggeredActions`, `triggeredBy`, `type`
- **U**　`update`, `url`
- **V**　`validation`, `validationRules`, `validationRunClient`, `validationRunServer`, `validationRunUnspecified`, `value`, `valueModel`, `version`, `view`, `viewContext`, `viewContexts`, `viewContextSamples`, `viewport`, `visibleWhen`
- **W**　`when`, `wireframe`

</details>

廃止済みの次のキーは警告なしで無視されます。`pdfExportNotes`, `printNoteBrowser`, `printNoteMermaid`, `printNoteTables`.

## 検証と出力に使うツールを設定する

<div id="cli-options"></div>

<div id="cli-のオプション"></div>

### CLI で出力形式・保存先・警告の扱いを指定する

<!-- markvspec-coverage:external-input.cli-options -->

入力の展開方法は[CLI の入出力](cli.md#入力と出力)を参照してください。

| オプション | 意味 |
| --- | --- |
| `--out <dir>` / `-o <dir>` | `export` の全4形式で必須の出力先フォルダー。`evaluate` と `diagnose input` は標準出力に JSON を返すため不要。 |
| `--format classic` / `--format handoff` | HTML・PDF の形式を今回だけ指定する。引数なしの `markvspec` で使い方に `--format` がなければ省略する。 |
| `--messages <path>` | 通常形式の HTML・PDF に使う表示ラベルの辞書を指定する。[優先順と相対パスの起点](#renderer-message-files) |
| `--fail-on-warnings` | `validate` と `export project-summary` で警告も失敗扱いにする。 |
| `--version` / `-v` | [そのコマンドで起動した CLI の版](cli.md#バージョン)を表示する。 |

コマンドの書き方と入力は [CLI](cli.md) を参照してください。

<div id="vs-code-extension-settings"></div>

<div id="vs-code-拡張機能の設定"></div>

<div id="vs-code-拡張機能に専用設定はありません"></div>

### VS Code から出力する HTML・PDF の形式

<!-- markvspec-coverage:external-input.vscode-settings -->

VS Code の設定で `markvspec.exportFormat` を検索します。拡張機能を導入済みでこの項目が見つからない場合は、設定を追加せずに[通常形式で出力](../manual/editor.md#読みやすく整えて渡す)します。

項目があれば、**Export Static HTML** と **Export PDF** に使う形式を選べます。ユーザー設定よりもワークスペースの指定が優先されます。[画面設計書形式で出力](../manual/share.md#画面設計書を作る)するときは `handoff`、通常形式に戻すときは同じ場所で `classic` を選びます。プレビューと CLI の出力形式には影響しません。

[VS Code の操作](./vscode.md)で変更を反映する方法を確認できます。

<div id="pdf-出力環境"></div>

<div id="pdf-export-environment"></div>

<div id="pdf-出力に必要な環境"></div>

<div id="pdf-の作成に必要なもの"></div>

### PDF 出力に使うブラウザーの指定

PDF 出力では Chrome などの対応ブラウザーを自動で探します。見つからない場合は、環境変数 `MARKVSPEC_PDF_BROWSER` に実行ファイルの絶対パスを指定します。[指定例と解除方法](../manual/share.md#pdf-を作れないとき)を確認してください。

<div id="注意点"></div>

## 関連ページ

- [PDF に画像を含めるための準備](../manual/share.md#pdf-で図がファイル名に変わったら)
- [ファイル形式](file-format.md)
- [CLI](cli.md)
- [プレビュー](../manual/editor.md)
- [制限事項](limitations.md)
