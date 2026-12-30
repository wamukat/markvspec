# Reference Coverage Audit

この文書は、MarkVSpec Reference が product-facing な全機能を網羅しているかを
maintainer が判定するための方針です。将来の checker 設計と review 観点を定義します。
既存の generated docs check や vocabulary audit を置き換えるものではありません。

説明をどこに置くかは[ガイドとリファレンスの掲載基準](./documentation-editorial-policy.md#学ぶ場所と仕様を引く場所をつなぐ)で判断する。

## 目的

user-visible feature は、少なくとも 1 つの Reference entry で canonical syntax、
semantic boundary、必要な diagnostic、確認できる example を説明します。Guide、Recipes、
Examples は使い方を教える場所ですが、Reference coverage の代替にはしません。

## feature inventory class

| Class | Examples | Required Coverage |
| --- | --- | --- |
| DSL section | `## Actions`, `## Error Codes`, `## History` | Reference 必須、generated grammar row 必須、example 推奨 |
| structured item / property | `#### P1: Process`, `request`, `label`, `required` | Reference 必須。structured item は grammar-definition coverage 必須 |
| element type | `Heading`, `Input`, `Tabs`, `ActionMenu` | Reference 必須。非自明な control は example 必須 |
| element property | `text`, `label`, `value`, `action event` | 出力に表れるものは Reference 必須。混同しやすいものは Guide 推奨 |
| validation / diagnostic behavior | duplicate ID、non-canonical item、required field | source author が起こせるものは Reference 必須 |
| renderer / preview output feature | Basic Info、History table、state views、marker chip | review semantics に影響するものは Reference 必須 |
| CLI command / option | `validate`, `export html`, `export document-list` | CLI Reference 必須、example 推奨 |
| VS Code command / UI feature | Open Preview、diagnostics、export command | user task に応じて Start/Guide または Reference 必須 |
| external input / configuration source | Front Matter `messages`、project `screens`、VS Code settings の有無 | users が与える、または探す入力なら Reference 必須 |
| example-supported pattern | partial update、loading/error state、history | Example 必須。使う syntax はすべて Reference 必須 |

## coverage level

| Level | 意味 | Minimum Evidence |
| --- | --- | --- |
| Reference required | 正確な syntax / behavior がないと authoring できない | 専用 Reference page または section、canonical example、diagnostics / renderer notes |
| Guide recommended | workflow や判断基準が必要 | Reference から到達できる Guide page または subsection |
| Recipe optional | 複数機能を組み合わせる task pattern | 繰り返し使う workflow なら Recipe |
| Example required | output を見た方が理解しやすい | catalog example または showcase link |
| Maintainer-only | internal または release/process-only | maintainer doc。public sidebar には出さない |

Guide や Examples に出ているのに Reference がない feature は
`Guide-only Reference gap` として扱います。#1386 前の History がこの状態でした。

## source inventory

| Source | Decision | Reason |
| --- | --- | --- |
| `packages/core/src/grammar-definition.ts` | 採用 | recognized sections、section order、structured item keys、generated grammar/reference table の source of truth。 |
| `packages/core/src/element-domain.ts` と element validators | 採用 | element type behavior と type-specific property の source。 |
| `packages/core/src/markdown-section-semantic.ts` | 採用 | まだ完全に table-driven ではない parser behavior の source。 |
| `packages/core/src/validator.ts` と focused validators | 採用 | author-visible diagnostics と severity の source。 |
| `packages/core/src/project-loader.ts` | 採用 | template/screen composition の visible docs への影響を確認する source。 |
| `packages/core/src/markdown-document.ts`、`parser.ts`、`project-parser.ts` | 採用 | Front Matter parsing、document references、screen fields、project entries の source。 |
| `packages/core/src/renderer-message-loader.ts` | 採用 | renderer message file lookup、supported file names、locale handling、warning behavior の source。 |
| renderer、document-renderer、exporter、VS Code preview | 採用 | Basic Info、History table、state views、export behavior など visible output semantics の source。 |
| `packages/cli/src/index.ts` | 採用 | CLI commands/options の source of truth。 |
| `packages/vscode-extension/package.json` と command handlers | 採用 | VS Code command と user-visible entry point の source。 |
| `examples/catalog.yml` と `examples/**/*.vspec.md` | 採用 | users が copy する pattern と、documented であるべき syntax の source。 |
| generated Reference docs | evidence として採用 | generated block の存在を示すが、source は grammar definition と implementation。 |
| `docs/*/maintainers/*audit*` | historical evidence として採用 | 過去の gap と check を記録する。現在の DSL syntax を単独では定義しない。 |
| この repository にまだ実装されていない future integrations | 保留 | product plan に入った後で future source として記録する。現時点の Reference coverage 判定には使わない。 |
| rendered `docs-site/src/content/docs/` | 非採用 | `docs/` からの生成物であり、documentation source of truth ではない。 |

`Hold` / 保留は、将来 relevant になる可能性はあるが、現時点では coverage を定義するには
不安定な source に使います。たとえば Online Editor の保存モデルや将来の外部連携です。
保留 source は、その product feature が implementation scope として受け入れられるまで、
release-blocking な Reference gap を作りません。

## coverage extraction

自動抽出できるもの:

- `grammar-definition.ts` から section と structured item。
- `markvspec-generated:*` marker 間の generated grammar/reference rows。
- element domain / validator から element type と type-specific property。
- `packages/cli/src/index.ts` から CLI commands/options。
- `packages/vscode-extension/package.json` から VS Code commands と settings の有無。
- parser、project parser、exporter、VS Code extension、renderer message loader から
  Front Matter fields、project file fields、renderer message resolution。
- `examples/catalog.yml` から example `docs.reference` target と source path。
- `examples/**/*.vspec.md` から recognized `##` section usage。
- `examples/catalog.yml` の example feature tags は、stable Reference feature ID を持つ
  までは report-only の educational label として扱う。
- docs link check から英日 Reference page presence と link graph。

人手 review が必要なもの:

- Reference prose が semantic boundary を十分に説明しているか。
- Guide-only topic に Reference page が必要か。
- renderer output behavior が user-visible で Reference 必須か。
- 英日が link だけでなく説明の深さまで揃っているか。
- example が incidental ではなく代表例になっているか。

## diff category

| Category | 意味 | Action |
| --- | --- | --- |
| Missing Reference | feature に Reference entry がない | Reference page/section を追加 |
| Thin Reference | 名前だけあり、syntax / behavior / diagnostics が薄い | Reference を拡充 |
| Implementation mismatch | docs が実装と違う挙動を説明している | docs または implementation を修正 |
| Guide-only Reference gap | Guide に説明があるが Reference に正確な syntax がない | Reference coverage を追加 |
| Example-only Reference gap | example が Reference 未記載 syntax を使う | Reference を追加、または example を修正 |
| English/Japanese depth gap | 片方の locale が明らかに薄い | 薄い locale を更新 |
| Generated-doc drift | generated block が grammar definition と違う | generator を実行、または source/generator を修正 |

## existing checks

| Check | Current Role | Gap |
| --- | --- | --- |
| `npm run check:generated-docs` | grammar と generated Reference blocks が `grammar-definition.ts` と一致することを確認 | 全 feature に手書き Reference coverage があるかは判定しない |
| `npm run audit:docs-code` | user docs の MarkVSpec fenced examples を検証 | product feature inventory は作らない |
| `npm run audit:docs-reference-vocabulary` | Reference fenced examples と generated tables を grammar vocabulary と照合 | prose や renderer/CLI/extension feature は見ない |
| `npm run check:docs-links` | docs links と catalog links を確認 | conceptual coverage の不足は検出しない |
| `npm run audit:examples` | examples を VS Code audit tests で確認 | example が使う syntax がすべて文書化されているかは確認しない |

`scripts/generate-grammar-docs.mjs` は `npm run docs:grammar` と
`npm run check:grammar-docs` が使う full grammar page を生成します。
`scripts/generate-reference-docs.mjs` は `npm run docs:reference` と
`npm run check:reference-docs` が使う generated Reference table を更新します。
`npm run check:generated-docs` は両方の check を実行します。

## minimal checker

`npm run audit:reference-coverage` は、grammar section、structured context、
element type/property、diagnostic code と機械的に検出できる diagnostic push site、
renderer/exporter/preview の visible output feature、CLI command/option、VS Code
command/settings の有無、Front Matter fields、project file fields、renderer message
resolution coverage targets、Reference page structure、generated Reference marker、
example catalog entry から deterministic な inventory/report を作る。

checker はまだ一部 report-first ですが、stable mapping family は必要な evidence が
欠けた時点で fail します。fail するのは audit の前提、または stable coverage anchor が
壊れている場合です。

- 必須 inventory category が空。
- English/Japanese の Reference page set が非対称。
- 必須 generated Reference marker が欠落。
- 必須 external input/configuration inventory category が空、または必須 Reference
  coverage target が欠落。
- 必須 stable Reference coverage marker が欠落。
- recognized grammar section の English/Japanese Sections page marker、Grammar
  page marker、generated Sections row、または Grammar production が欠落。
- element type が Elements Reference の type catalog にない、または element
  property/context row が `reference-elements` generated block にない。
- diagnostic code が Diagnostic Coverage Matrix にない、または diagnostic matrix row に
  user-facing coverage target がない。
- `Stable covered` の diagnostic push site classification に code matrix row、source
  file entry、または user-facing coverage target がない。
- stable renderer/export output cluster が Renderer / Export Output Coverage Matrix に
  ない、user-facing coverage target がない、または期待する implementation signal を
  失っている。
- example catalog の `docs.reference` target、または example が使う recognized section
  を、coverage marker 付きの English/Japanese Reference page へ対応付けられない。
- 既存 Reference page structure が report を信頼できないほど壊れている。

feature family が report-only、prose depth が薄い可能性、Guide-only / Example-only
coverage の疑い、diagnostic/renderer/export coverage をまだ機械判定できない場合は
warn に留め、release は fail させません。external input/configuration の
category-to-prose mapping は marker で確認しますが、item-level prose depth は
item-level marker を導入するまで reviewer 判断として残します。

`npm run audit:reference-coverage` はまだ `npm run check:release` には含めない。
missing Reference page/section は、初回 report の triage と stable feature ID /
coverage marker 整備が終わってから、warning から release-blocking failure へ昇格する。

## coverage marker

Reference coverage marker は次の HTML comment 形式で書きます。

```html
<!-- markvspec-coverage:reference.page.actions -->
```

marker ID は stable な lowercase feature ID とし、区切りには `.` と `-` を使います。
`markvspec-generated:*` marker は coverage marker として再利用しません。generated
marker は generated table の存在証明、coverage marker は product feature と説明 prose
の対応付けです。

最初に対応する marker family は `reference.page.<basename>` です。`index.md` 以外の
Reference page ごとに、English と Japanese の両方へ 1 つずつ marker を置きます。
たとえば `reference.page.actions` は `docs/en/reference/actions.md` と
`docs/ja/reference/actions.md` の両方に必要です。

`npm run audit:reference-coverage` は feature ID と Reference marker の対応を report
し、stable な必須 locale marker が欠けている場合は fail します。現在 stable な marker
family は `reference.page.*` です。期待 set は既存の non-index Reference page から
決まるため、marker 欠落は release-blocking として扱います。

## feature-to-Reference mapping status

`npm run audit:reference-coverage` は feature-to-Reference mapping family を stable と
report-only に分類します。stable family は deterministic な source inventory、必須
evidence marker、release-blocking failure mode を持ちます。report-only family は count
と reason を report に出し、stable coverage へ昇格する前に maintainer が triage します。

stable family:

- Reference page family: English / Japanese の Reference page 両方に置く
  `markvspec-coverage:reference.page.*` marker。
- Generated Reference table family: 必須 `markvspec-generated:*` block。
- Grammar section coverage family: `grammarSectionDefinitions` の各 recognized
  section に対し、English/Japanese の `reference.page.sections` と
  `reference.page.grammar` marker、generated `reference-sections` row、Grammar page
  production を必須にする。
- Element generated table coverage family: registered element type は
  English/Japanese の Elements Reference に出現し、generated element property/context
  row は `reference-elements` generated block に出現する必要がある。
- External input/configuration category family: required coverage target page に置く
  `markvspec-coverage:external-input.*` marker。
- Diagnostic push site classification family: `Stable covered` の diagnostic
  push site source は Diagnostic Coverage Matrix row と Diagnostic Push Site
  Classification Matrix の source entry を持つ。
- Example-supported Reference mapping family: `examples/catalog.yml` の
  `docs.reference` target は English/Japanese の Reference page と
  `reference.page.*` marker へ解決できる必要があり、`examples/**/*.vspec.md` が使う
  recognized section は section-level Reference coverage target に対応する必要がある。

report-only family:

- structured item prose coverage。
- element prose-depth coverage。
- diagnostic prose-depth coverage。
- renderer/export output feature。
- example tag と nested pattern の prose-depth coverage。

recognized grammar section は section level では stable です。個別 structured item の
prose depth は、item-level marker ID と期待 coverage target を triage するまで
report-only として残します。

element generated coverage は、element type の出現と generated element property/context
row では stable です。type-specific property の説明 depth や property ごとの prose quality
は、item-level coverage marker を導入するまで report-only として残します。

example-supported coverage は、catalog の Reference link と recognized section heading の
2つを stable boundary とします。checker は `examples/catalog.yml` の `docs.reference`
を読み、各 slug が English/Japanese の Reference page と coverage marker を持つことを
要求します。また、すべての example `.vspec.md` file から recognized `##` heading を読み、
`Sections`、`Grammar`、および `Actions`、`Elements`、`Validations`、`Rules`、`History`
などの section-specific Reference page に対応付けます。catalog の `teaches` tag と
example 内の nested/item-level syntax は、まだ stable Reference feature ID ではないため
report-only に残します。

report-only family は semantic depth の manual review が必要です。stable marker ID、
期待 target page、failure mode を triage するまでは release-blocking に昇格しません。

## external input / configuration coverage

external input coverage は、通常の Markdown section body の外から user が与える設定や
入力を追跡します。現在の report は次の category を含みます。

| Category | Source | Required Coverage Target |
| --- | --- | --- |
| CLI commands | `packages/cli/src/index.ts` の usage と command branches | [CLI](../reference/cli.md) |
| CLI options | `packages/cli/src/index.ts` の flags | [CLI](../reference/cli.md)、[外部入力と設定](../reference/configuration.md) |
| Front Matter fields | `markdown-document.ts`、`parser.ts`、`project-parser.ts`、exporter、VS Code extension | [ファイル形式](../reference/file-format.md)、[外部入力と設定](../reference/configuration.md) |
| Project file fields | `project-parser.ts` の project `screens:` / `templates:` entries | [ファイル形式](../reference/file-format.md) |
| VS Code commands | `packages/vscode-extension/package.json` の contributes.commands | Start/Preview docs と [外部入力と設定](../reference/configuration.md) |
| VS Code settings absence/presence | `packages/vscode-extension/package.json` の contributes.configuration | [外部入力と設定](../reference/configuration.md) |
| Renderer message resolution | `renderer-message-loader.ts`、exporter、VS Code extension | [CLI](../reference/cli.md)、[ファイル形式](../reference/file-format.md)、[外部入力と設定](../reference/configuration.md) |

`npm run audit:reference-coverage` は、必須 source category が空になった場合、または
この matrix の Reference coverage target が欠落した場合に fail します。検出した item は
report に出し、各 target page に category の stable `external-input.*` coverage marker が
あることも確認します。marker 欠落は、page は存在していても category が具体的な prose
位置に固定されていないことを意味するため failure です。

対応する marker family は次の形式です。

```html
<!-- markvspec-coverage:external-input.front-matter-fields -->
```

現在の category marker は `external-input.cli-commands`、
`external-input.cli-options`、`external-input.front-matter-fields`、
`external-input.project-file-fields`、`external-input.vscode-commands`、
`external-input.vscode-settings`、`external-input.renderer-message-resolution` です。

個々の Front Matter field それぞれに十分な example や diagnostic 説明があるか、などの
item-level semantic depth は、後続 task で item-level marker を導入するまでは reviewer
判断として残します。

#1425 の report では、CLI options `4`、Front Matter fields `13`、project file fields
`4`、VS Code settings entries `1` かつ status `absent`、renderer message resolution
entries `3`、external input/configuration categories `7` を検出しています。

## diagnostic coverage matrix

diagnostic coverage は `supportedDiagnosticMessageCodes()` を起点にします。この matrix
は diagnostic prose 自体を canonical source にするものではなく、author が各 diagnostic
を理解し修正するための参照先を記録します。

| Diagnostic Code | Severity | Trigger Category | User-Facing Coverage | Status |
| --- | --- | --- | --- | --- |
| `frontMatter.missingYaml` | warning | YAML Front Matter block がない。 | [ファイル形式](../reference/file-format.md)、[はじめる](../start/index.md) | Covered |
| `frontMatter.missingRequired` | error | 必須 Front Matter field `id`、`type`、`title` がない。 | [ファイル形式](../reference/file-format.md)、[はじめる](../start/index.md) | Covered |
| `section.recommendedOrder` | warning | recognized section が推奨順より後にある。 | [Sections](../reference/sections.md)、[Grammar](../reference/grammar.md) | Covered |
| `condition.commaSeparatedStates` | warning | 条件に宣言済みの状態名をカンマで並べた。 | [Layout](../reference/layout.md) | Covered |
| `layout.missingViewport` | warning | `## Layout` section に viewport suffix がない。 | [Sections](../reference/sections.md)、[Grammar](../reference/grammar.md) | Covered |
| `layout.groupIgnoredWithoutViewport` | warning | viewport のない Layout section 配下に layout group がある。 | [Sections](../reference/sections.md) | Covered |
| `layout.unsupportedItemsEntry` | warning | `#### Items` に `L-*` / `E-*` 以外の entry がある。 | [Sections](../reference/sections.md)、[ID](../reference/ids.md) | Covered |
| `layout.invalidWrap` | warning | `wrap` の値が不正。 | [Layout](../reference/layout.md) | Covered |
| `layout.wrapRequiresMetadata` | warning | `wrap` が Items 内にある。 | [Layout](../reference/layout.md) | Covered |
| `layout.wrapRequiresRow` | warning | `row` 以外に `wrap` がある。 | [Layout](../reference/layout.md) | Covered |
| `repeat.missingSource` | error | repeat の直下に src を指定する。 | [Layout](../reference/layout.md#repeat-layout) | Covered |
| `repeat.nestedLayout` | error | レイアウトの反復を1段にする。 | [Layout](../reference/layout.md#repeat-layout) | Covered |
| `repeat.invalidProperty` | error | repeat の子には仕様にある属性を書く。 | [Layout](../reference/layout.md#repeat-layout) | Covered |
| `choiceGroup.missingMode` | error | multiple when で選択方式を指定する。 | [ChoiceGroup](../reference/elements.md#choice-group) | Covered |
| `choiceGroup.invalidOptions` | error | 候補一覧の参照と候補の属性名を確認する。 | [ChoiceGroup](../reference/elements.md#choice-group) | Covered |
| `choiceGroup.duplicateOptionId` | error | 同じ質問では候補 ID を重複させない。 | [ChoiceGroup](../reference/elements.md#choice-group) | Covered |
| `choiceGroup.multipleSelected` | error | 単一選択の質問のサンプルで、選択済みを1件以下にする。 | [ChoiceGroup](../reference/elements.md#choice-group) | Covered |
| `previewScenario.samplesMissingLayout` | error | この文書に定義したレイアウト ID を使う。 | [Preview Scenarios](../reference/sections.md#repeat-scenario-rows) | Covered |
| `previewScenario.samplesNonRepeatingLayout` | error | 反復を指定したレイアウトを使う。 | [Preview Scenarios](../reference/sections.md#repeat-scenario-rows) | Covered |
| `previewScenario.invalidRepeatRows` | error | レイアウトのサンプルの rows と子の row を確認する。 | [Preview Scenarios](../reference/sections.md#repeat-scenario-rows) | Covered |
| `element.unknownType` | warning | Element heading が unsupported element type を使っている。 | [Elements](../reference/elements.md)、[Grammar](../reference/grammar.md) | Covered |
| `action.missingTrigger` | warning | Action に element action、event、response receive trigger がない。 | [Actions](../reference/actions.md)、[Elements](../reference/elements.md)、[Sections](../reference/sections.md) | Covered |
| `action.invalidTrigger` | warning | Action trigger が unsupported trigger shape。 | [Actions](../reference/actions.md)、[Grammar](../reference/grammar.md) | Covered |
| `action.process.inlineDisplay` | warning | display 行の後ろの文字を除き、直下に表示先と表示内容を一つずつ箇条書きする。 | [Actions](../reference/actions.md) | Covered |
| `action.process.missingElementBullet` | warning | element に箇条書き記号を付けて target と同じ深さにする。内容が指定済みなら余分な行を削除する。 | [Actions](../reference/actions.md) | Covered |
| `action.process.updateElement` | warning | 要素を表示するには update を display に変え、target と element を別の箇条書きにする。 | [Actions](../reference/actions.md) | Covered |
| `action.process.multipleExecutionDetails` | warning | 1つの Process step に複数の execution detail block がある。 | [Actions](../reference/actions.md)、[Grammar](../reference/grammar.md) | Covered |
| `action.process.mixesExecutionDetailAndImmediateEffects` | warning | 1つの Process step で execution detail と direct immediate effect が混在。 | [Actions](../reference/actions.md)、[Grammar](../reference/grammar.md) | Covered |
| `action.process.mixesResultClassificationAndImmediateEffects` | warning | 1つの Process step で result classification と direct immediate effect が混在。 | [Actions](../reference/actions.md)、[Grammar](../reference/grammar.md) | Covered |
| `action.parallelProcess.caseShouldNotSetStateOrNavigate` | warning | parallel Process case が Resolve ではなく final state / navigation を設定している。 | [Actions](../reference/actions.md)、[Grammar](../reference/grammar.md) | Covered |
| `action.process.caseResponseWithoutReceive` | warning | `receive: response` なしで Process case が `response` を使っている。 | [Actions](../reference/actions.md)、[Grammar](../reference/grammar.md) | Covered |
| `action.request.supersedePlacement` | error | 指定が request の直下にないか、子の箇条書きがある。 | [Grammar](../reference/grammar.md#action-grammar) | Covered |
| `action.request.supersedeDuplicate` | error | 同じ request に複数の指定がある。 | [Grammar](../reference/grammar.md#action-grammar) | Covered |
| `action.request.supersedeMultipleRequests` | error | 競合指定のある Process に複数の `request:` ブロックがある。 | [Actions](../reference/actions.md#request-supersession) | Covered |
| `action.request.supersedeLayoutId` | error | 値が空欄か、単一の Layout ID ではない。 | [Grammar](../reference/grammar.md#action-grammar) | Covered |
| `action.request.supersedeMissingLayout` | error | 指定した Layout が文書内に定義されていない。 | [Grammar](../reference/grammar.md#action-grammar) | Covered |
| `action.rowFrom.placement` | error | Actions 節の箇条書きで、`row from:` が工程外（`From` など）や工程内の `case:` などの配下にあると、宣言行でエラーになる。宣言の子項目も各行でエラーになる。`#### Data` と節末の注記はこの検査の対象外。パラメーターのマップや工程の `result:` 内の同名キーは宣言として扱わない。 | [アクションの文法](../reference/grammar.md#action-grammar) | Covered |
| `action.rowFrom.duplicate` | error | 同じ工程の直下に `row from:` が複数あると、2件目以降の宣言行それぞれでエラーになる。 | [アクションの文法](../reference/grammar.md#action-grammar) | Covered |
| `action.rowFrom.elementId` | error | 工程直下の最初の宣言に値がないか、値が要素 ID（`E-*`）1件の形式に合わないと、その宣言行でエラーになる。 | [アクションの文法](../reference/grammar.md#action-grammar) | Covered |
| `action.rowFrom.receive` | error | 同じ工程に解析済みの `row from:` 宣言と受信の詳細があると、`row from:` の行でエラーになる。 | [押した行から遷移の引数を取る](../reference/actions.md#row-from) | Covered |
| `action.rowFrom.undefinedElement` | error | 受信しない工程が、検証対象の文書（共通枠を使う場合は合成後の画面）に存在しない要素 ID を参照すると、宣言行でエラーになる。 | [押した行から遷移の引数を取る](../reference/actions.md#row-from) | Covered |
| `action.rowFrom.wrongAction` | error | 受信しない工程で、指定した要素は存在するが、要素の `action` 属性にも Tabs、Accordion、ActionMenu の項目にも宣言元の Action の指定がないと、宣言行でエラーになる。 | [押した行から遷移の引数を取る](../reference/actions.md#row-from) | Covered |
| `action.rowFrom.outsideRepeat` | error | 発火元が、ある表示幅では反復外にしか配置されていないか、どの表示幅にも配置されていないと、宣言行でエラーになる。一部の表示幅で未配置というだけでは、このエラーは出ない。 | [要素が所属する反復 Layout をたどる](../reference/layout.md#row-placement) | Covered |
| `action.rowFrom.ambiguous` | error | 同じ表示幅で、発火元が別々に現れる反復 Layout にあるか、反復内と反復外の両方にあると、宣言行でエラーになる。同じ箇所に現れる反復 Layout 内で発火元を複数回配置しても、行の起点は1つになる。 | [要素が所属する反復 Layout をたどる](../reference/layout.md#row-placement) | Covered |
| `action.rowFrom.scope` | error | Action 直下や工程外のケースの遷移引数の値に `${row.messageNo}` のような行参照を書くとエラーになる。解析済みの `row from:` がない工程では、ケースの遷移引数、工程のパラメーター、行を参照する条件（`when`、`skip when`、要求パラメーターの `send when`）も検査する。エラーは引数、パラメーター、条件の該当行に出る。 | [押した行から遷移の引数を取る](../reference/actions.md#row-from) | Covered |
| `validation.invalidRun` | error | 値には client または server を1つ書く。場所が未指定なら行を省く。 | [Validations](../reference/validations.md#validation-run) | Covered |
| `validation.duplicateRun` | error | 検証定義ごとに run は1行にする。 | [Validations](../reference/validations.md#validation-run) | Covered |
| `fieldValidation.placement` | error | validations for field を工程の直下に置く。 | [Actions](../reference/actions.md#field-validation-order) | Covered |
| `fieldValidation.fieldId` | error | validations for field に入力要素 ID を1件書く。 | [Actions](../reference/actions.md#field-validation-order) | Covered |
| `fieldValidation.firstViolationPlacement` | error | first violation を欄の検査指定の直下に置く。 | [Actions](../reference/actions.md#field-validation-order) | Covered |
| `fieldValidation.duplicateFirstViolation` | error | 欄の検査指定に first violation を1つだけ書く。 | [Actions](../reference/actions.md#field-validation-order) | Covered |
| `fieldValidation.firstViolationValue` | error | first violation の行に値を書かない。 | [Actions](../reference/actions.md#field-validation-order) | Covered |
| `fieldValidation.missingFirstViolation` | error | 欄の検査指定の下に first violation を追加する。 | [Actions](../reference/actions.md#field-validation-order) | Covered |
| `fieldValidation.emptyFirstViolation` | error | 列に検証 ID を1件以上書く。 | [Actions](../reference/actions.md#field-validation-order) | Covered |
| `fieldValidation.validationId` | error | 1行につき V-* の検証 ID を1件書く。 | [Actions](../reference/actions.md#field-validation-order) | Covered |
| `fieldValidation.duplicateField` | error | 入力欄を同じ工程で1回だけ指定する。 | [Actions](../reference/actions.md#field-validation-order) | Covered |
| `fieldValidation.undefinedField` | error | このファイルで定義した入力要素 ID を使う。 | [Actions](../reference/actions.md#field-validation-order) | Covered |
| `fieldValidation.nonInputField` | error | 入力できる要素を指定する。 | [Actions](../reference/actions.md#field-validation-order) | Covered |
| `fieldValidation.duplicateValidation` | error | 欄の検査列で同じ検証は1回だけ参照する。 | [Actions](../reference/actions.md#field-validation-order) | Covered |
| `fieldValidation.undefinedValidation` | error | このファイルで定義した検証 ID を使う。 | [Actions](../reference/actions.md#field-validation-order) | Covered |
| `ruleCheck.emptyFirstViolation` | error | 個別ルールが1件もない。 | [Business Rules](../reference/rules.md) | Covered |
| `ruleCheck.duplicateFirstViolation` | error | 同じルールを判定列に複数回指定した。 | [Business Rules](../reference/rules.md) | Covered |
| `ruleCheck.selfFirstViolation` | error | 判定列にルール自身を指定した。 | [Business Rules](../reference/rules.md) | Covered |
| `ruleCheck.missingFirstViolation` | error | 判定列が未定義のルールを参照した。 | [Business Rules](../reference/rules.md) | Covered |
| `ruleCheck.nestedFirstViolation` | error | 判定列を持つルールを別の判定列に指定した。 | [Business Rules](../reference/rules.md) | Covered |
| `ruleCheck.missingCheckRule` | error | 判定が未定義のルールを参照した。 | [Actions](../reference/actions.md) | Covered |
| `ruleCheck.missingIncludedRule` | error | 受信側の分岐が未定義のルールを参照した。 | [Actions](../reference/actions.md) | Covered |
| `ruleCheck.includesWithoutReceive` | error | receive.response のない工程の分岐に違反を指定した。 | [Actions](../reference/actions.md) | Covered |
| `ruleCheck.ambiguousIncludedCheck` | warning | 受信側の分岐に対応する判定を一意に特定できない。 | [Actions](../reference/actions.md) | Covered |
| `ruleCheck.missingIncludedCheck` | warning | 参照先の工程に同じルール ID の判定がない。 | [Actions](../reference/actions.md) | Covered |
| `unrepresented-source-text` | warning | source prose / list item が保持されるが MarkVSpec output に表現されない。 | [Grammar](../reference/grammar.md)、[制限事項](../reference/limitations.md) | Covered |
| `partial.referenceMissing` | error | partial reference が Front Matter `references.partials` に宣言されていない。 | [ファイル形式](../reference/file-format.md)、[Sections](../reference/sections.md) | Covered |
| `validation.ruleMissingElement` | error | validation rule が存在しない `E-*` element を target にしている。 | [Validations](../reference/validations.md)、[Elements](../reference/elements.md)、[ID](../reference/ids.md) | Covered |
| `previewScenario.missingState` | error | Preview Scenario に `state` がない。 | [Sections](../reference/sections.md) | Covered |
| `previewScenario.samplesMissingElement` | error | Preview Scenario sample row が存在しない `E-*` element を target にしている。 | [Sections](../reference/sections.md)、[Elements](../reference/elements.md)、[ID](../reference/ids.md) | Covered |

将来の machine-readable mapping は source に近い形で次を持つようにします。

- `code`: `supportedDiagnosticMessageCodes()` の値。
- `severity`: source push site で期待する severity。
- `category`: front matter、section order、layout、element、action process、
  partial、validation、preview scenario、output representation など。
- `coverageMarkers`: 修正方法を説明する Reference coverage feature ID。
- `followUp`: Reference 説明が薄い場合の Kanbalone ticket。

`npm run audit:reference-coverage` は、この matrix を English / Japanese 両方で
diagnostic code inventory と照合します。row 欠落、user-facing coverage target 欠落、
`Covered` 以外の status は failure です。diagnostic push site の semantic depth は、
同じ diagnostic code を共有する場合や prose review が必要な場合があるため、まだ reviewer
判断として残します。

## diagnostic push site classification matrix

この matrix は、検出した diagnostic push site を diagnostic code ごとに分類します。
`Stable covered` は、listed source file が Diagnostic Coverage Matrix row で説明される
同じ user-facing fix を出すことを意味します。同じ code を出す source file が増えた場合、
classification row にその source を追加しないと audit は fail します。

`action.rowFrom.*` のうち、audit が発行箇所を自動検出するのは、診断コードを
直接記述した `action-section-semantic.ts` の3件と `row-from.ts` の2件です。
残りの4件は `row-from.ts` が `placementCodes` からコードを引いて発行します。
発行箇所の自動検出はコードの直接記述を探すため、この4件は実装と照合します。

| Diagnostic Code | Source Files | Classification | User-Facing Coverage | Notes |
| --- | --- | --- | --- | --- |
| `frontMatter.missingYaml` | `packages/core/src/markdown-document.ts` | Stable covered | [ファイル形式](../reference/file-format.md)、[はじめる](../start/index.md) | 同じ fix: YAML Front Matter を追加する。 |
| `frontMatter.missingRequired` | `packages/core/src/parser.ts` | Stable covered | [ファイル形式](../reference/file-format.md)、[はじめる](../start/index.md) | 同じ fix: 必須 Front Matter field を追加する。 |
| `section.recommendedOrder` | `packages/core/src/markdown-section-semantic.ts` | Stable covered | [Sections](../reference/sections.md)、[Grammar](../reference/grammar.md) | 同じ fix: recognized section を推奨順に並べる。 |
| `condition.commaSeparatedStates` | `packages/core/src/validator.ts` | Stable covered | [Layout](../reference/layout.md) | 状態ごとに条件を別の行に書く。 |
| `layout.missingViewport` | `packages/core/src/layout-section-semantic.ts` | Stable covered | [Sections](../reference/sections.md)、[Grammar](../reference/grammar.md) | 同じ fix: viewport suffix を追加する。 |
| `layout.groupIgnoredWithoutViewport` | `packages/core/src/layout-section-semantic.ts` | Stable covered | [Sections](../reference/sections.md) | 同じ fix: viewport 付き Layout section 配下に group を置く。 |
| `layout.unsupportedItemsEntry` | `packages/core/src/validator.ts` | Stable covered | [Sections](../reference/sections.md)、[ID](../reference/ids.md) | 同じ fix: `L-*` または `E-*` entry を使う。 |
| `layout.invalidWrap` | `packages/core/src/layout-domain.ts` | Stable covered | [Layout](../reference/layout.md) | `true` か `false` を指定する。 |
| `layout.wrapRequiresMetadata` | `packages/core/src/layout-domain.ts` | Stable covered | [Layout](../reference/layout.md) | `#### Items` の前に移す。 |
| `layout.wrapRequiresRow` | `packages/core/src/layout-domain.ts` | Stable covered | [Layout](../reference/layout.md) | 削除するか、対象の `row` に移す。 |
| `repeat.missingSource` | `packages/core/src/repeat-validator.ts` | Stable covered | [Layout](../reference/layout.md#repeat-layout) | repeat の直下に src を指定する。 |
| `repeat.nestedLayout` | `packages/core/src/repeat-validator.ts` | Stable covered | [Layout](../reference/layout.md#repeat-layout) | レイアウトの反復を1段にする。 |
| `repeat.invalidProperty` | `packages/core/src/layout-section-semantic.ts` | Stable covered | [Layout](../reference/layout.md#repeat-layout) | repeat の子には仕様にある属性を書く。 |
| `choiceGroup.missingMode` | `packages/core/src/repeat-validator.ts` | Stable covered | [ChoiceGroup](../reference/elements.md#choice-group) | multiple when で選択方式を指定する。 |
| `choiceGroup.invalidOptions` | `packages/core/src/markdown-section-semantic.ts`, `packages/core/src/repeat-validator.ts` | Stable covered | [ChoiceGroup](../reference/elements.md#choice-group) | 候補一覧の参照と候補の属性名を確認する。 |
| `choiceGroup.duplicateOptionId` | `packages/core/src/repeat-validator.ts` | Stable covered | [ChoiceGroup](../reference/elements.md#choice-group) | 同じ質問では候補 ID を重複させない。 |
| `choiceGroup.multipleSelected` | `packages/core/src/repeat-validator.ts` | Stable covered | [ChoiceGroup](../reference/elements.md#choice-group) | 単一選択の質問のサンプルで、選択済みを1件以下にする。 |
| `previewScenario.invalidRepeatRows` | `packages/core/src/preview-scenario-section-semantic.ts` | Stable covered | [Preview Scenarios](../reference/sections.md#repeat-scenario-rows) | レイアウトのサンプルの rows と子の row を確認する。 |
| `element.unknownType` | `packages/core/src/validator.ts` | Stable covered | [Elements](../reference/elements.md)、[Grammar](../reference/grammar.md) | 同じ fix: supported element type を使う。 |
| `action.missingTrigger` | `packages/core/src/validator.ts` | Stable covered | [Actions](../reference/actions.md)、[Elements](../reference/elements.md)、[Sections](../reference/sections.md) | 同じ fix: canonical trigger source を追加する。 |
| `action.invalidTrigger` | `packages/core/src/validator.ts` | Stable covered | [Actions](../reference/actions.md)、[Grammar](../reference/grammar.md) | 同じ fix: supported trigger shape を使う。 |
| `action.process.inlineDisplay` | `packages/core/src/action-parser.ts` | Stable covered | [Actions](../reference/actions.md) | display 行の後ろの文字を除き、直下に表示先と表示内容を一つずつ箇条書きする。 |
| `action.process.missingElementBullet` | `packages/core/src/action-parser.ts` | Stable covered | [Actions](../reference/actions.md) | element に箇条書き記号を付けて target と同じ深さにする。内容が指定済みなら余分な行を削除する。 |
| `action.process.updateElement` | `packages/core/src/action-parser.ts` | Stable covered | [Actions](../reference/actions.md) | 要素を表示するには update を display に変え、target と element を別の箇条書きにする。 |
| `action.process.multipleExecutionDetails` | `packages/core/src/action-process-validator.ts` | Stable covered | [Actions](../reference/actions.md)、[Grammar](../reference/grammar.md) | 同じ fix: execution detail を別々の Process step に分ける。 |
| `action.process.mixesExecutionDetailAndImmediateEffects` | `packages/core/src/action-process-validator.ts` | Stable covered | [Actions](../reference/actions.md)、[Grammar](../reference/grammar.md) | 同じ fix: immediate effect を case 配下へ移すか Process を分ける。 |
| `action.process.mixesResultClassificationAndImmediateEffects` | `packages/core/src/action-process-validator.ts` | Stable covered | [Actions](../reference/actions.md)、[Grammar](../reference/grammar.md) | 同じ fix: effect を分類された case 配下へ置く。 |
| `action.parallelProcess.caseShouldNotSetStateOrNavigate` | `packages/core/src/validator.ts` | Stable covered | [Actions](../reference/actions.md)、[Grammar](../reference/grammar.md) | 同じ fix: final transition を Resolve に任せる。 |
| `action.process.caseResponseWithoutReceive` | `packages/core/src/action-process-validator.ts` | Stable covered | [Actions](../reference/actions.md)、[Grammar](../reference/grammar.md) | 同じ fix: response-based case の前に response を receive する。 |
| `action.request.supersedePlacement` | `packages/core/src/action-section-semantic.ts`, `packages/core/src/layout-section-semantic.ts`, `packages/core/src/markdown-section-semantic.ts` | Stable covered | [Grammar](../reference/grammar.md#action-grammar) | request の直下に1行で書く。 |
| `action.request.supersedeDuplicate` | `packages/core/src/action-section-semantic.ts` | Stable covered | [Grammar](../reference/grammar.md#action-grammar) | 同じ request 内の指定を1件までにする。 |
| `action.request.supersedeMultipleRequests` | `packages/core/src/action-section-semantic.ts` | Stable covered | [Actions](../reference/actions.md#request-supersession) | 要求ごとに Process を分ける。 |
| `action.request.supersedeLayoutId` | `packages/core/src/action-section-semantic.ts` | Stable covered | [Grammar](../reference/grammar.md#action-grammar) | L-ListRegion などの Layout ID を1件書く。 |
| `action.request.supersedeMissingLayout` | `packages/core/src/validator.ts` | Stable covered | [Grammar](../reference/grammar.md#action-grammar) | 画面または部分画面で定義した Layout ID を使う。 |
| `action.rowFrom.placement` | `packages/core/src/action-section-semantic.ts` | Stable covered | [アクションの文法](../reference/grammar.md#action-grammar) | `row from: E-DetailLink` をケースの外、工程見出しの直下に1行で置き、宣言の子項目を除く。 |
| `action.rowFrom.duplicate` | `packages/core/src/action-section-semantic.ts` | Stable covered | [アクションの文法](../reference/grammar.md#action-grammar) | 行を選ぶ要素が `E-DetailLink` なら、その工程には `row from: E-DetailLink` の1行だけを残す。 |
| `action.rowFrom.elementId` | `packages/core/src/action-section-semantic.ts` | Stable covered | [アクションの文法](../reference/grammar.md#action-grammar) | 空欄や複数 ID の指定を、`row from: E-DetailLink` のように要素 ID 1件の指定に直す。 |
| `action.rowFrom.receive` | `packages/core/src/row-from.ts` | Stable covered | [押した行から遷移の引数を取る](../reference/actions.md#row-from) | 受信工程から `row from:` を外し、応答で受け取ったデータを使う。押した行の値はリンクから始まる工程で読む。 |
| `action.rowFrom.undefinedElement` | `packages/core/src/row-from.ts` | Stable covered | [押した行から遷移の引数を取る](../reference/actions.md#row-from) | 宣言の ID を、`E-DetailLink` など、定義済みの発火元の要素 ID に直す。 |
| `action.rowFrom.wrongAction` | `packages/core/src/row-from.ts` | Stable covered | [押した行から遷移の引数を取る](../reference/actions.md#row-from) | 実際の発火元の ID を使うか、工程が `A-ReadThreadItem` に属するなら、発火元の要素か該当項目に `action: A-ReadThreadItem` を設定する。 |
| `action.rowFrom.outsideRepeat` | `packages/core/src/row-from.ts` | Stable covered | [要素が所属する反復 Layout をたどる](../reference/layout.md#row-placement) | `E-DetailLink` を反復する `L-MobileMessage` の `Items` に置き、反復外にあった配置は移すか削除する。 |
| `action.rowFrom.ambiguous` | `packages/core/src/row-from.ts` | Stable covered | [要素が所属する反復 Layout をたどる](../reference/layout.md#row-placement) | `E-DetailLink` を含む `L-MobileMessage` を同じ表示幅に2回置いた場合は、`L-MobileMessage` の配置を1箇所にする。 |
| `action.rowFrom.scope` | `packages/core/src/row-from.ts` | Stable covered | [押した行から遷移の引数を取る](../reference/actions.md#row-from) | `messageNo: ${row.messageNo}` を使うケースを `row from: E-DetailLink` のある工程へ移す。後工程で使う場合は、値の受け渡しを明記する。 |
| `validation.invalidRun` | `packages/core/src/validation-diagnostics-validator.ts` | Stable covered | [Validations](../reference/validations.md#validation-run) | 値には client または server を1つ書く。場所が未指定なら行を省く。 |
| `validation.duplicateRun` | `packages/core/src/validation-diagnostics-validator.ts` | Stable covered | [Validations](../reference/validations.md#validation-run) | 検証定義ごとに run は1行にする。 |
| `fieldValidation.fieldId` | `packages/core/src/action-field-validation-parser.ts` | Stable covered | [Actions](../reference/actions.md#field-validation-order) | validations for field に入力要素 ID を1件書く。 |
| `fieldValidation.duplicateField` | `packages/core/src/field-validation-trace.ts` | Stable covered | [Actions](../reference/actions.md#field-validation-order) | 入力欄を同じ工程で1回だけ指定する。 |
| `fieldValidation.undefinedField` | `packages/core/src/field-validation-trace.ts` | Stable covered | [Actions](../reference/actions.md#field-validation-order) | このファイルで定義した入力要素 ID を使う。 |
| `fieldValidation.nonInputField` | `packages/core/src/field-validation-trace.ts` | Stable covered | [Actions](../reference/actions.md#field-validation-order) | 入力できる要素を指定する。 |
| `fieldValidation.duplicateValidation` | `packages/core/src/field-validation-trace.ts` | Stable covered | [Actions](../reference/actions.md#field-validation-order) | 欄の検査列で同じ検証は1回だけ参照する。 |
| `fieldValidation.undefinedValidation` | `packages/core/src/field-validation-trace.ts` | Stable covered | [Actions](../reference/actions.md#field-validation-order) | このファイルで定義した検証 ID を使う。 |
| `ruleCheck.emptyFirstViolation` | `packages/core/src/business-rule-trace.ts` | Stable covered | [Business Rules](../reference/rules.md) | 個別ルールを1件以上並べる。 |
| `ruleCheck.duplicateFirstViolation` | `packages/core/src/business-rule-trace.ts` | Stable covered | [Business Rules](../reference/rules.md) | 同じルールの記載を1件にする。 |
| `ruleCheck.selfFirstViolation` | `packages/core/src/business-rule-trace.ts` | Stable covered | [Business Rules](../reference/rules.md) | 親とは別の個別ルールを指定する。 |
| `ruleCheck.missingFirstViolation` | `packages/core/src/business-rule-trace.ts` | Stable covered | [Business Rules](../reference/rules.md) | 同じ文書に定義したルールの ID を使う。 |
| `ruleCheck.nestedFirstViolation` | `packages/core/src/business-rule-trace.ts` | Stable covered | [Business Rules](../reference/rules.md) | 判定列を持たない個別ルールを指定する。 |
| `ruleCheck.missingCheckRule` | `packages/core/src/business-rule-trace.ts` | Stable covered | [Actions](../reference/actions.md) | 同じ文書の業務ルールの ID を判定に指定する。 |
| `ruleCheck.missingIncludedRule` | `packages/core/src/business-rule-trace.ts` | Stable covered | [Actions](../reference/actions.md) | 同じ文書の業務ルールの ID を includes violation に指定する。 |
| `ruleCheck.includesWithoutReceive` | `packages/core/src/business-rule-trace.ts` | Stable covered | [Actions](../reference/actions.md) | 応答を受信する工程の分岐に指定する。 |
| `ruleCheck.ambiguousIncludedCheck` | `packages/core/src/business-rule-trace.ts` | Stable covered | [Actions](../reference/actions.md) | 参照先の工程と、その中の判定を一意にする。 |
| `ruleCheck.missingIncludedCheck` | `packages/core/src/business-rule-trace.ts` | Stable covered | [Actions](../reference/actions.md) | ルール ID と応答の参照先を確認する。 |
| `unrepresented-source-text` | `packages/core/src/source-text-diagnostics.ts` | Stable covered | [Grammar](../reference/grammar.md)、[制限事項](../reference/limitations.md) | 同じ fix: unsupported text を supported syntax または Notes に移す。 |
| `partial.referenceMissing` | `packages/core/src/validator.ts` | Stable covered | [ファイル形式](../reference/file-format.md)、[Sections](../reference/sections.md) | 同じ fix: partial を Front Matter に定義する。 |
| `validation.ruleMissingElement` | `packages/core/src/validation-diagnostics-validator.ts` | Stable covered | [Validations](../reference/validations.md)、[Elements](../reference/elements.md)、[ID](../reference/ids.md) | 同じ fix: validation rule を既存 element に向ける。 |
| `previewScenario.missingState` | `packages/core/src/preview-scenario-validator.ts` | Stable covered | [Sections](../reference/sections.md) | 同じ fix: Preview Scenario に `state` を追加する。 |
| `previewScenario.samplesMissingElement` | `packages/core/src/preview-scenario-validator.ts` | Stable covered | [Sections](../reference/sections.md)、[Elements](../reference/elements.md)、[ID](../reference/ids.md) | 同じ fix: sample row の対象を既存 element にする。 |

## renderer / export output coverage matrix

renderer / export coverage は、個別 CSS selector や implementation helper ではなく、
user-visible output から始めます。reviewer がその output を見て product 判断をするなら、
その cluster には Reference または Start の coverage が必要です。

この matrix は、VS Code live preview だけでは見つからず、static HTML、PDF、project
`document-list` export でだけ見える mismatch の checklist でもあります。各 row では
同じ source file を該当 artifact で確認し、ID、marker、label、順序、diagnostic、
省略/compact 表示が documented semantics を保っているかを確認します。

| Output Cluster | Source Of Truth | User-Facing Coverage | Representative Example | Artifact To Verify |
| --- | --- | --- | --- | --- |
| Screen Basic Info | Front Matter と、source order の `## History` entries に対する `latestHistoryBasicInfo()` | [ファイル形式](../reference/file-format.md)、[History](../reference/history.md)、[はじめる](../start/index.md) | `examples/06-structured-sections/history-and-errors.vspec.md` | VS Code preview、`export html`、`export pdf` |
| static document section order と table of contents | `renderStaticDesignDocumentHtml()` の section list と generated grammar section order | [Sections](../reference/sections.md)、[Grammar](../reference/grammar.md) | `examples/01-basics/hello-screen.vspec.md` | `export html`、`export pdf` |
| States、state flow、action transition tables | `## States`、action `From`、process result case、Mermaid state graph generation | [Sections](../reference/sections.md)、[Actions](../reference/actions.md)、[Grammar](../reference/grammar.md) | `examples/03-actions/form-submit-flow.vspec.md` | VS Code preview、`export html`、`export pdf` |
| State Views と Preview Scenarios | `## Layout`、`## Elements`、`## View Context`、`## View Context Samples`、`## Preview Scenarios` | [Sections](../reference/sections.md)、[Elements](../reference/elements.md)、[Grammar](../reference/grammar.md) | `examples/02-states/source-kind-metadata.vspec.md`、`examples/02-states/responsive-profile.vspec.md` | VS Code preview state views、`export html`、`export pdf` |
| Marker/ID cells と entity reference chips | canonical IDs と optional `marker` property を entity reference presenter が解決したもの | [ファイル形式](../reference/file-format.md)、[ID](../reference/ids.md)、[Elements](../reference/elements.md)、[Actions](../reference/actions.md) | `examples/01-basics/hello-screen.vspec.md`、`examples/02-states/presentation-panel.vspec.md` | VS Code preview、static HTML tables、PDF tables |
| Element display source metadata と Display Content Spec | element-level `source` fallback と、nested `kind`、`source`、`format` display value metadata | [Elements](../reference/elements.md)、[Grammar](../reference/grammar.md)、[制限事項](../reference/limitations.md) | `examples/02-states/source-kind-metadata.vspec.md`、`examples/04-real-world-screens/notice-detail.vspec.md` | VS Code preview element details、static HTML Display Content Spec、PDF tables |
| Form Groups と input specification tables | `## Form Groups`、element type/property、required/value/source/spec columns | [Elements](../reference/elements.md)、[Sections](../reference/sections.md)、[Validations](../reference/validations.md) | `examples/03-actions/form-submit-flow.vspec.md` | VS Code preview、static HTML、PDF |
| Business Rules、Validations、Error Codes sections | Rule / validation / error-code structured sections と validation renderer helpers | [Rules](../reference/rules.md)、[Validations](../reference/validations.md)、[Sections](../reference/sections.md) | `examples/06-structured-sections/history-and-errors.vspec.md` | VS Code preview、static HTML、PDF |
| History table | `## History Fields`、standard field、custom entry metadata、`## History` entries | [History](../reference/history.md)、[Sections](../reference/sections.md)、[Grammar](../reference/grammar.md) | `examples/06-structured-sections/history-and-errors.vspec.md` | VS Code preview、static HTML、PDF |
| Export diagnostics section | parser/project diagnostics と `renderDiagnostics()` の message localization | [CLI](../reference/cli.md)、[Validations](../reference/validations.md)、この文書の diagnostic coverage matrix | `examples/06-structured-sections/history-and-errors.vspec.md` | warning/error fixture に対する `validate`、`export html`、`export pdf` |
| Project preview overview、notes、templates、screens、transitions | `.vspec.project.md` Front Matter/body、project loader、project transition graph | [ファイル形式](../reference/file-format.md)、[Preview](../start/preview.md)、[Export](../start/export.md) | `packages/core/test-fixtures/parse-output-coverage/project/markvspec.project.md` | VS Code project preview、project `export html`、project `export pdf` |
| Project `document-list` export | project screens/templates/partials と per-document diagnostics に対する `exportDocumentList()` | [CLI](../reference/cli.md)、[ファイル形式](../reference/file-format.md)、[History](../reference/history.md) | `packages/core/test-fixtures/parse-output-coverage/project/markvspec.project.md` | `export document-list` の Markdown output |
| Renderer messages と localized labels | built-in locale messages、Front Matter `messages`、CLI `--messages`、message-file diagnostics | [CLI](../reference/cli.md)、[ファイル形式](../reference/file-format.md) | `markvspec.messages.yml` 付きで export する任意 source | VS Code preview labels、`export html`、`export pdf` |

static HTML または PDF を含む row は、source や unit test だけでなく、生成 artifact を
実際に確認します。Marker/ID と Display Content Spec の row は特に注意します。live
preview では readable chip に見えていても、static table 側で canonical ID や source
metadata の代わりに label、marker、sample value を出してしまう mismatch が起きやすい
ためです。

`npm run audit:reference-coverage` は、この matrix の stable renderer/export cluster を
English / Japanese 両方の row と、検出可能な implementation signal に照合します。
現在の stable cluster は次の通りです。

- Screen Basic Info。
- static document section order と table of contents。
- States、state flow、action transition tables。
- Marker/ID cells と entity reference chips。
- Element display source metadata と Display Content Spec。
- Form Groups と input specification tables。
- Business Rules、Validations、Error Codes sections。
- Export diagnostics section。
- History table。
- State Views と Preview Scenarios。
- Project preview overview、notes、templates、screens、transitions。
- Project `document-list` export。
- Renderer messages と localized labels。

stable row 欠落、user-facing coverage target 欠落、representative example 欠落、artifact
check 欠落、implementation signal 欠落は failure です。これらの stable row 外の
renderer/export output signal は、artifact review scope と failure mode を triage するまで
理由付きの report-only cluster にまとめます。

## first generated report

#1412 で最初の checked report として `npm run audit:reference-coverage` を実行した。
結果は `Failures: 0`。

| Inventory | Count |
| --- | ---: |
| Grammar sections | 18 |
| Structured item contexts | 22 |
| Structured items | 158 |
| Element types | 35 |
| Element properties | 95 |
| Diagnostic codes | 19 |
| Diagnostic push sites | 17 |
| Renderer output features | 189 |
| Generated Reference marker files | 24 |
| English Reference pages | 12 |
| Japanese Reference pages | 12 |
| VS Code commands | 5 |
| CLI commands | 11 |
| Example catalog entries | 28 |
| Example files | 28 |

初回 report の warning:

| Warning | Classification | Next Action |
| --- | --- | --- |
| `rules.md` の English/Japanese key heading count が異なる (`9` vs `8`) | English/Japanese depth gap candidate | #1413 で triage する。実際の content asymmetry なら focused docs ticket を作成する。 |
| Reference coverage marker がまだない | Follow-up infrastructure gap | #1413 で triage する。missing coverage を release-blocking にする前に stable feature ID または coverage marker の ticket 化を検討する。 |
| Feature-to-Reference mapping が report-only | Expected skeleton limitation | missing Reference page/section を failure に昇格する前に #1413 で triage する。 |
| Diagnostic と renderer/export output coverage は manual review が必要 | Expected skeleton limitation | #1413 で diagnostics、renderer/export output、CLI、VS Code、examples の cluster ごとに triage する。 |

これらの warning は初回 report では release-blocking にしない。#1413 の triage input
として扱い、#1412 では広範な Reference prose 修正を行わない。

## initial gaps to track

| Gap | Why It Matters | Suggested Follow-up |
| --- | --- | --- |
| machine-readable feature inventory がない | coverage を一貫して判定できない | grammar、element、CLI、VS Code、examples の inventory extractor を追加 |
| Reference coverage の明示 marker がない | checker が feature ID と prose を安定して対応付けにくい | optional coverage marker または generated inventory table を追加 |
| renderer output semantics が散在している | Basic Info、History、state views、chips、document tables が docs とずれやすい | renderer-output coverage table を Reference または maintainer inventory に追加 |
| 英日 depth が手動確認のみ | link check では同じ深さで説明しているか分からない | locale heading / coverage comparison report を追加 |

History の Guide / Reference coverage は #1386 で完了しました。今後の Guide-only gap の
モデルとして扱います。

## follow-up ticket ideas

- 最初の generated coverage report を triage し、missing / thin area ごとの docs ticket を
  作成する。
- feature ID 用 Reference coverage marker と generated inventory table を追加する。
- Basic Info、State Views、History、marker/chip display、export-only fields の
  renderer-output coverage inventory を追加する。
- 英日 Reference の page presence と key headings を比較する coverage report を追加する。

## maintenance rule

user-visible feature を追加するときは、merge 前に次のいずれかを更新します。

- exact syntax / behavior を説明する Reference page/section。
- workflow context が必要なら Guide または Recipe。
- output inspection が重要なら Example。
- user-facing でない場合だけ maintainer-only doc。

feature が `grammar-definition.ts` に表現される場合は、release 前に generated grammar /
reference docs を regenerate または check します。
