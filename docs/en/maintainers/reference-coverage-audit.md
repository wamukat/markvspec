# Reference Coverage Audit

This document defines how maintainers decide whether MarkVSpec Reference covers
all product-facing functionality. It is a planning and review guide for future
checkers; it does not replace the existing generated-docs and vocabulary audits.

Use the [guide and reference placement criteria](./documentation-editorial-policy.md#connect-the-guide-and-reference) to decide where each explanation belongs.

## Goal

Every user-visible feature must have at least one Reference entry that states the
canonical syntax, semantic boundary, diagnostics when relevant, and where users
can see an example. Guide, Recipes, and Examples can teach usage, but they do not
substitute for Reference coverage.

## Feature Inventory Classes

| Class | Examples | Required Coverage |
| --- | --- | --- |
| DSL section | `## Actions`, `## Error Codes`, `## History` | Reference required, generated grammar row required, example recommended |
| Structured item / property | `#### P1: Process`, `request`, `label`, `required` | Reference required, grammar-definition coverage required when structured |
| Element type | `Heading`, `Input`, `Tabs`, `ActionMenu` | Reference required, example required for non-trivial controls |
| Element property | `text`, `label`, `value`, `action event` | Reference required when rendered, Guide recommended when confusing |
| Validation / diagnostic behavior | duplicate IDs, non-canonical items, required fields | Reference required when source authors can trigger it |
| Renderer / preview output feature | Basic Info, History table, state views, marker chips | Reference required when output affects review semantics |
| CLI command / option | `validate`, `export html`, `export document-list` | CLI Reference required, example recommended |
| VS Code command / UI feature | Open Preview, diagnostics, export commands | Start/Guide required, Reference or Start page required depending on user task |
| External input / configuration source | Front Matter `messages`, project `screens`, VS Code settings absence/presence | Reference required when users can provide or search for that input |
| Example-supported pattern | partial update, loading/error states, history | Example required; Reference required for every syntax used |

## Coverage Levels

| Level | Meaning | Minimum Evidence |
| --- | --- | --- |
| Reference required | Users need exact syntax or behavior to author correctly | Dedicated Reference page or section, canonical example, diagnostics/renderer notes |
| Guide recommended | Users need workflow or decision guidance | Guide page or subsection linked from Reference |
| Recipe optional | Pattern combines multiple features into a task | Recipe page if repeated user workflow exists |
| Example required | Feature is easier to understand by inspecting output | Catalog example or showcase link |
| Maintainer-only | Feature is internal or release/process-only | Maintainer doc, no public sidebar link |

When a feature appears in Guide or Examples but not Reference, classify it as
`Guide-only Reference gap`. History before #1386 was in that state.

## Source Inventory

| Source | Decision | Why |
| --- | --- | --- |
| `packages/core/src/grammar-definition.ts` | Adopt | Source of truth for recognized sections, section order, structured item keys, and generated grammar/reference tables. |
| `packages/core/src/element-domain.ts` and element validators | Adopt | Source of truth for element type behavior and element-specific properties. |
| `packages/core/src/markdown-section-semantic.ts` | Adopt | Source of truth for parser behavior that is not fully table-driven yet. |
| `packages/core/src/validator.ts` and focused validators | Adopt | Source of truth for author-visible diagnostics and severity. |
| `packages/core/src/project-loader.ts` | Adopt | Source for template/screen composition behavior that can affect visible docs. |
| `packages/core/src/markdown-document.ts`, `parser.ts`, and `project-parser.ts` | Adopt | Source of truth for Front Matter parsing, document references, screen fields, and project entries. |
| `packages/core/src/renderer-message-loader.ts` | Adopt | Source of truth for renderer message file lookup, supported file names, locale handling, and warning behavior. |
| Renderer, document-renderer, exporter, VS Code preview | Adopt | Source for visible output semantics such as Basic Info, History table, state views, and export behavior. |
| `packages/cli/src/index.ts` | Adopt | Source of truth for CLI commands and options. |
| `packages/vscode-extension/package.json` and command handlers | Adopt | Source of truth for contributed commands and user-visible VS Code entry points. |
| `examples/catalog.yml` and `examples/**/*.vspec.md` | Adopt | Source for patterns that users can copy and for syntax that must be documented. |
| Generated Reference docs | Adopt as evidence, not source | They prove generated blocks exist, but the source remains grammar definition and implementation. |
| `docs/*/maintainers/*audit*` | Adopt as historical evidence | They record prior gaps and checks, but do not define current DSL syntax by themselves. |
| Future integrations not implemented in this repository | Hold | Record as a possible future source only after the feature enters the product plan; do not count it for current Reference coverage. |
| Rendered `docs-site/src/content/docs/` | Do not adopt | Generated copy from `docs/`; never the documentation source of truth. |

Use `Hold` for a source that may become relevant but is not currently stable
enough to define coverage, such as a planned online editor persistence model or
a future external integration. A held source must not create a release-blocking
Reference gap until the product feature is accepted into implementation scope.

## Coverage Extraction

Automatable extraction:

- Sections and structured items from `grammar-definition.ts`.
- Generated grammar/reference rows between `markvspec-generated:*` markers.
- Element type names and type-specific properties from element domain and validators.
- CLI commands/options from `packages/cli/src/index.ts`.
- VS Code commands and settings presence/absence from `packages/vscode-extension/package.json`.
- Front Matter fields, project file fields, and renderer message resolution from
  the parser, project parser, exporter, VS Code extension, and renderer message
  loader.
- Example `docs.reference` targets and source paths from `examples/catalog.yml`.
- Recognized `##` section usage from `examples/**/*.vspec.md`.
- Example feature tags from `examples/catalog.yml` as report-only educational
  labels until they have stable Reference feature IDs.
- English/Japanese Reference page presence and link graph from docs link checks.

Human review remains required for:

- Whether a Reference paragraph explains the semantic boundary clearly enough.
- Whether a Guide-only topic needs a Reference page.
- Whether renderer output behavior is user-visible enough to require Reference.
- Whether English and Japanese have equivalent depth, not just matching links.
- Whether an example is representative rather than incidental.

## Diff Categories

| Category | Meaning | Action |
| --- | --- | --- |
| Missing Reference | Feature has no Reference entry | Add Reference page/section |
| Thin Reference | Feature is named but lacks syntax, behavior, or diagnostics | Expand Reference |
| Implementation mismatch | Docs claim behavior that code does not implement | Fix docs or implementation |
| Guide-only Reference gap | Guide explains a feature, Reference lacks exact syntax | Add Reference coverage |
| Example-only Reference gap | Example uses syntax not covered in Reference | Add Reference coverage or change example |
| English/Japanese depth gap | One locale has materially less information | Update the thinner locale |
| Generated-doc drift | Generated block differs from grammar definition | Run generator or fix generator/source |

## Existing Checks

| Check | Current Role | Gap |
| --- | --- | --- |
| `npm run check:generated-docs` | Confirms grammar and generated Reference blocks match `grammar-definition.ts` | Does not decide whether every feature has hand-written Reference coverage |
| `npm run audit:docs-code` | Validates MarkVSpec fenced examples in user docs | Does not inventory all product features |
| `npm run audit:docs-reference-vocabulary` | Checks Reference fenced examples and generated tables against grammar vocabulary | Does not scan prose or renderer/CLI/extension features |
| `npm run check:docs-links` | Validates docs links and catalog links | Does not detect missing conceptual coverage |
| `npm run audit:examples` | Validates examples through VS Code audit tests | Does not prove every example syntax is documented |

`scripts/generate-grammar-docs.mjs` generates the full grammar pages used by
`npm run docs:grammar` and `npm run check:grammar-docs`. `scripts/generate-reference-docs.mjs`
updates the generated Reference tables used by `npm run docs:reference` and
`npm run check:reference-docs`. `npm run check:generated-docs` runs both checks.

## Minimal Checker

`npm run audit:reference-coverage` builds a deterministic inventory/report from
grammar sections, structured contexts, element types and properties, diagnostic
codes and detectable diagnostic push sites, renderer/exporter/preview output
features, CLI commands/options, VS Code commands/settings presence, Front Matter
fields, project file fields, renderer message resolution coverage targets,
Reference page structure, generated Reference markers, and example catalog
entries.

The checker is still partly report-first, but stable mapping families now fail
when their required evidence is missing. It fails when the audit preconditions or
stable coverage anchors are broken:

- A required inventory category is empty.
- English and Japanese Reference page sets are asymmetric.
- Required generated Reference markers are missing.
- A required external input/configuration inventory category is empty, or a
  required Reference coverage target is missing.
- A required stable Reference coverage marker is missing.
- A recognized grammar section is missing its English/Japanese Sections page
  marker, Grammar page marker, generated Sections row, or Grammar production.
- An element type is missing from the Elements Reference type catalog, or an
  element property/context row is missing from the `reference-elements`
  generated block.
- A diagnostic code is missing from the Diagnostic Coverage Matrix, or a
  diagnostic matrix row has no user-facing coverage target.
- A `Stable covered` diagnostic push site classification is missing its code
  matrix row, source file entry, or user-facing coverage target.
- A stable renderer/export output cluster is missing from the Renderer / Export
  Output Coverage Matrix, has no user-facing coverage target, or loses its
  expected implementation signal.
- An example catalog `docs.reference` target or a recognized section used by an
  example cannot be mapped to English/Japanese Reference pages with coverage
  markers.
- Existing Reference page structure is unreadable enough that the report cannot
  be trusted.

It warns, without failing release, when a feature family is still report-only,
prose depth may be thin, Guide-only or Example-only coverage may exist, or
diagnostic/renderer/export coverage cannot yet be judged mechanically. External
input/configuration category-to-prose mapping is marker-checked, but item-level
prose depth remains reviewer judgment until item-level markers are introduced.

`npm run audit:reference-coverage` is not included in `npm run check:release`
yet. Missing Reference page/section findings should be promoted from warning to
release-blocking failure only after the first generated report has been triaged
and stable feature IDs or coverage markers exist.

## Coverage Markers

Reference coverage markers use this HTML comment form:

```html
<!-- markvspec-coverage:reference.page.actions -->
```

Marker IDs must be stable, lowercase feature IDs using `.` and `-` as
separators. Do not reuse `markvspec-generated:*` markers for coverage; generated
markers prove that generated tables exist, while coverage markers map a product
feature to explanatory prose.

The first supported marker family is `reference.page.<basename>`, one marker per
non-index Reference page in both English and Japanese. For example,
`reference.page.actions` must appear in both `docs/en/reference/actions.md` and
`docs/ja/reference/actions.md`.

`npm run audit:reference-coverage` reports the feature ID to Reference marker
mapping and fails when a stable required locale marker is missing. The current
stable marker family is `reference.page.*`; missing markers are release-blocking
because the expected set is derived from the existing non-index Reference pages.

## Feature-to-Reference Mapping Status

`npm run audit:reference-coverage` classifies feature-to-Reference mapping
families as either stable or report-only. Stable families have deterministic
source inventory, required evidence markers, and release-blocking failure modes.
Report-only families are listed with counts and reasons so maintainers can
triage them before promoting them to stable coverage.

Stable families:

- Reference page family: `markvspec-coverage:reference.page.*` markers in both
  English and Japanese Reference pages.
- Generated Reference table family: required `markvspec-generated:*` blocks.
- Grammar section coverage family: every `grammarSectionDefinitions` recognized
  section must have English/Japanese `reference.page.sections` and
  `reference.page.grammar` markers, a generated `reference-sections` row, and a
  Grammar page production.
- Element generated table coverage family: every registered element type must
  appear in the English/Japanese Elements Reference, and every generated element
  property/context row must appear inside the `reference-elements` generated
  block.
- External input/configuration category family:
  `markvspec-coverage:external-input.*` markers in the required coverage target
  pages.
- Diagnostic push site classification family: every `Stable covered` diagnostic
  push site source must have a Diagnostic Coverage Matrix row and a Diagnostic
  Push Site Classification Matrix source entry.
- Example-supported Reference mapping family: each `examples/catalog.yml`
  `docs.reference` target must resolve to English/Japanese Reference pages with
  `reference.page.*` markers, and each recognized section used by
  `examples/**/*.vspec.md` must map to section-level Reference coverage targets.

Report-only families:

- Structured item prose coverage.
- Element prose-depth coverage.
- Diagnostic prose-depth coverage.
- Renderer/export output features.
- Example tag and nested pattern prose-depth coverage.

Recognized grammar sections are stable at section level. Individual structured
item prose depth remains report-only until item-level marker IDs and expected
coverage targets are triaged.

Element generated coverage is stable for element type presence and generated
element property/context rows. Type-specific property explanation depth and
property-by-property prose quality remain report-only until item-level coverage
markers are introduced.

Example-supported coverage is stable at two boundaries: catalog Reference links
and recognized section headings. The checker reads `docs.reference` from
`examples/catalog.yml` and requires those slugs to exist as English/Japanese
Reference pages with coverage markers. It also reads recognized `##` headings
from every example `.vspec.md` file and maps them to `Sections`, `Grammar`, and
section-specific Reference pages such as `Actions`, `Elements`, `Validations`,
`Rules`, or `History`. Catalog `teaches` tags and nested/item-level syntax inside
examples remain report-only because they are educational labels, not stable
Reference feature IDs yet.

Report-only families still require manual review for semantic depth. They should
not become release-blocking until their stable marker IDs, expected target pages,
and failure modes have been triaged.

## External Input / Configuration Coverage

External input coverage tracks settings and inputs that users provide outside the
ordinary Markdown section body. The report currently includes these categories:

| Category | Source | Required Coverage Target |
| --- | --- | --- |
| CLI commands | `packages/cli/src/index.ts` usage and command branches | [CLI](../reference/cli.md) |
| CLI options | `packages/cli/src/index.ts` flags | [CLI](../reference/cli.md), [External Inputs And Configuration](../reference/configuration.md) |
| Front Matter fields | `markdown-document.ts`, `parser.ts`, `project-parser.ts`, exporter, VS Code extension | [File Format](../reference/file-format.md), [External Inputs And Configuration](../reference/configuration.md) |
| Project file fields | `project-parser.ts` project `screens:` / `templates:` entries | [File Format](../reference/file-format.md) |
| VS Code commands | `packages/vscode-extension/package.json` contributes.commands | Start/Preview docs and [External Inputs And Configuration](../reference/configuration.md) |
| VS Code settings absence/presence | `packages/vscode-extension/package.json` contributes.configuration | [External Inputs And Configuration](../reference/configuration.md) |
| Renderer message resolution | `renderer-message-loader.ts`, exporter, VS Code extension | [CLI](../reference/cli.md), [File Format](../reference/file-format.md), [External Inputs And Configuration](../reference/configuration.md) |

`npm run audit:reference-coverage` fails when a required source category becomes
empty or when a Reference coverage target for this matrix is missing. It reports
the discovered items and checks that every target page contains the category's
stable `external-input.*` coverage marker. Missing markers are failures because
they mean the page exists but the category is not anchored to a specific prose
location.

The supported marker family is:

```html
<!-- markvspec-coverage:external-input.front-matter-fields -->
```

Current category markers are `external-input.cli-commands`,
`external-input.cli-options`, `external-input.front-matter-fields`,
`external-input.project-file-fields`, `external-input.vscode-commands`,
`external-input.vscode-settings`, and
`external-input.renderer-message-resolution`.

Item-level semantic depth, such as whether each individual Front Matter field is
explained with enough examples and diagnostics, remains a reviewer judgment
until a later task introduces item-level markers.

The #1425 report found these current counts: CLI options `4`, Front Matter
fields `13`, project file fields `4`, VS Code settings entries `1` with status
`absent`, renderer message resolution entries `3`, and external
input/configuration categories `7`.

## Diagnostic Coverage Matrix

Diagnostic coverage starts from `supportedDiagnosticMessageCodes()`. The matrix
does not make diagnostic prose itself canonical; it records where authors should
go to understand and fix each diagnostic.

| Diagnostic Code | Severity | Trigger Category | User-Facing Coverage | Status |
| --- | --- | --- | --- | --- |
| `frontMatter.missingYaml` | warning | File has no YAML Front Matter block. | [File Format](../reference/file-format.md), [Start](../start/index.md) | Covered |
| `frontMatter.missingRequired` | error | Required Front Matter field `id`, `type`, or `title` is missing. | [File Format](../reference/file-format.md), [Start](../start/index.md) | Covered |
| `section.recommendedOrder` | warning | Recognized section appears after a later recommended section. | [Sections](../reference/sections.md), [Grammar](../reference/grammar.md) | Covered |
| `condition.commaSeparatedStates` | warning | A condition lists declared state names separated by commas. | [Layout](../reference/layout.md) | Covered |
| `layout.missingViewport` | warning | `## Layout` section lacks a viewport suffix. | [Sections](../reference/sections.md), [Grammar](../reference/grammar.md) | Covered |
| `layout.groupIgnoredWithoutViewport` | warning | Layout group appears under a Layout section that has no viewport. | [Sections](../reference/sections.md) | Covered |
| `layout.unsupportedItemsEntry` | warning | `#### Items` contains an entry that is not an `L-*` or `E-*` item. | [Sections](../reference/sections.md), [IDs](../reference/ids.md) | Covered |
| `layout.invalidWrap` | warning | Invalid `wrap` value. | [Layout](../reference/layout.md) | Covered |
| `layout.wrapRequiresMetadata` | warning | `wrap` is inside Items. | [Layout](../reference/layout.md) | Covered |
| `layout.wrapRequiresRow` | warning | `wrap` is on a non-row layout. | [Layout](../reference/layout.md) | Covered |
| `repeat.missingSource` | error | Supply src directly under repeat. | [Layout](../reference/layout.md#repeat-layout) | Covered |
| `repeat.nestedLayout` | error | Keep one level of layout repetition. | [Layout](../reference/layout.md#repeat-layout) | Covered |
| `repeat.invalidProperty` | error | Use only the documented repeat property. | [Layout](../reference/layout.md#repeat-layout) | Covered |
| `choiceGroup.missingMode` | error | Set the selection mode with multiple when. | [ChoiceGroup](../reference/elements.md#choice-group) | Covered |
| `choiceGroup.invalidOptions` | error | Check the options source and candidate property names. | [ChoiceGroup](../reference/elements.md#choice-group) | Covered |
| `choiceGroup.duplicateOptionId` | error | Use distinct option IDs within a question. | [ChoiceGroup](../reference/elements.md#choice-group) | Covered |
| `choiceGroup.multipleSelected` | error | In the sample for a single-select question, select at most one option. | [ChoiceGroup](../reference/elements.md#choice-group) | Covered |
| `previewScenario.samplesMissingLayout` | error | Use a layout ID defined in the document. | [Preview Scenarios](../reference/sections.md#repeat-scenario-rows) | Covered |
| `previewScenario.samplesNonRepeatingLayout` | error | Use a layout with a repeat declaration. | [Preview Scenarios](../reference/sections.md#repeat-scenario-rows) | Covered |
| `previewScenario.invalidRepeatRows` | error | Check rows and nested row entries for the layout sample. | [Preview Scenarios](../reference/sections.md#repeat-scenario-rows) | Covered |
| `element.unknownType` | warning | Element heading uses an unsupported element type. | [Elements](../reference/elements.md), [Grammar](../reference/grammar.md) | Covered |
| `action.missingTrigger` | warning | Action has no element action, event, or response receive trigger. | [Actions](../reference/actions.md), [Elements](../reference/elements.md), [Sections](../reference/sections.md) | Covered |
| `action.invalidTrigger` | warning | Action trigger uses an unsupported trigger shape. | [Actions](../reference/actions.md), [Grammar](../reference/grammar.md) | Covered |
| `action.process.inlineDisplay` | warning | Move text off the display line. Indent a target and one content bullet below it. | [Actions](../reference/actions.md) | Covered |
| `action.process.missingElementBullet` | warning | Align the element bullet with target. Remove the extra line if content is already present. | [Actions](../reference/actions.md) | Covered |
| `action.process.updateElement` | warning | Move the element and target to separate bullets under display instead of update. | [Actions](../reference/actions.md) | Covered |
| `action.process.multipleExecutionDetails` | warning | One Process step contains more than one execution detail block. | [Actions](../reference/actions.md), [Grammar](../reference/grammar.md) | Covered |
| `action.process.mixesExecutionDetailAndImmediateEffects` | warning | One Process step mixes execution detail with direct immediate effects. | [Actions](../reference/actions.md), [Grammar](../reference/grammar.md) | Covered |
| `action.process.mixesResultClassificationAndImmediateEffects` | warning | One Process step mixes result classification with direct immediate effects. | [Actions](../reference/actions.md), [Grammar](../reference/grammar.md) | Covered |
| `action.parallelProcess.caseShouldNotSetStateOrNavigate` | warning | Parallel Process case sets final state or navigation instead of deferring to Resolve. | [Actions](../reference/actions.md), [Grammar](../reference/grammar.md) | Covered |
| `action.process.caseResponseWithoutReceive` | warning | Process case uses `response` without a `receive: response` detail. | [Actions](../reference/actions.md), [Grammar](../reference/grammar.md) | Covered |
| `action.request.supersedePlacement` | error | Declaration is outside the request or has nested bullets. | [Grammar](../reference/grammar.md#action-grammar) | Covered |
| `action.request.supersedeDuplicate` | error | One request has more than one declaration. | [Grammar](../reference/grammar.md#action-grammar) | Covered |
| `action.request.supersedeMultipleRequests` | error | A Process with a supersession declaration contains multiple `request:` blocks. | [Actions](../reference/actions.md#request-supersession) | Covered |
| `action.request.supersedeLayoutId` | error | Declaration has no value or its value is not a single Layout ID. | [Grammar](../reference/grammar.md#action-grammar) | Covered |
| `action.request.supersedeMissingLayout` | error | The named Layout is undefined in the document. | [Grammar](../reference/grammar.md#action-grammar) | Covered |
| `action.rowFrom.placement` | error | In Actions lists, a `row from:` declaration outside a Process (for example, under `From`) or nested under a Process item such as `case:` is flagged on its own line. Each nested child of the declaration is also flagged on its own line. This check skips `#### Data` and section notes. Matching keys in parameter maps or Process `result:` content are not declarations. | [Action Grammar](../reference/grammar.md#action-grammar) | Covered |
| `action.rowFrom.duplicate` | error | A Process has more than one direct `row from:` declaration. The error points to the second and each later declaration line. | [Action Grammar](../reference/grammar.md#action-grammar) | Covered |
| `action.rowFrom.elementId` | error | The first direct declaration in the Process has no value or its value is not exactly one Element ID (`E-*`). The error points to the declaration line. | [Action Grammar](../reference/grammar.md#action-grammar) | Covered |
| `action.rowFrom.receive` | error | The same Process has a parsed `row from:` declaration and a receive detail. The error points to the `row from:` line. | [Use the row that started the action](../reference/actions.md#row-from) | Covered |
| `action.rowFrom.undefinedElement` | error | A non-receiving Process refers to an Element ID absent from the validated document (the composed screen when a template is used). The error points to the declaration line. | [Use the row that started the action](../reference/actions.md#row-from) | Covered |
| `action.rowFrom.wrongAction` | error | In a non-receiving Process, the named element exists but neither its `action` property nor any of its Tabs, Accordion, or ActionMenu items triggers the declaring Action. The error points to the declaration line. | [Use the row that started the action](../reference/actions.md#row-from) | Covered |
| `action.rowFrom.outsideRepeat` | error | The trigger is placed only outside repeats in at least one viewport, or is unplaced in every viewport. The error points to the declaration line. A viewport with no placement alone does not trigger this error. | [Find the repeated Layout that owns a control](../reference/layout.md#row-placement) | Covered |
| `action.rowFrom.ambiguous` | error | In one viewport, the trigger is placed in distinct repeat occurrences or both inside and outside a repeat. The error points to the declaration line. Multiple placements within one repeat occurrence share a single row origin. | [Find the repeated Layout that owns a control](../reference/layout.md#row-placement) | Covered |
| `action.rowFrom.scope` | error | A row reference such as `${row.messageNo}` appears as the value of an Action or Action-level case route argument. In a Process with no parsed `row from:`, the check also covers case route arguments, Process parameters, and supported row conditions (`when`, `skip when`, and a request parameter's `send when`). The error points to the argument, parameter, or condition line. | [Use the row that started the action](../reference/actions.md#row-from) | Covered |
| `validation.invalidRun` | error | Use one value, client or server. Omit the property when unspecified. | [Validations](../reference/validations.md#validation-run) | Covered |
| `validation.duplicateRun` | error | Keep one run property per validation. | [Validations](../reference/validations.md#validation-run) | Covered |
| `fieldValidation.placement` | error | Put validations for field directly under the Process heading. | [Actions](../reference/actions.md#field-validation-order) | Covered |
| `fieldValidation.fieldId` | error | Write one input element ID after validations for field. | [Actions](../reference/actions.md#field-validation-order) | Covered |
| `fieldValidation.firstViolationPlacement` | error | Put first violation directly inside the field check. | [Actions](../reference/actions.md#field-validation-order) | Covered |
| `fieldValidation.duplicateFirstViolation` | error | Keep one first violation list per field declaration. | [Actions](../reference/actions.md#field-validation-order) | Covered |
| `fieldValidation.firstViolationValue` | error | Leave the first violation line without a value. | [Actions](../reference/actions.md#field-validation-order) | Covered |
| `fieldValidation.missingFirstViolation` | error | Add a first violation list under the field declaration. | [Actions](../reference/actions.md#field-validation-order) | Covered |
| `fieldValidation.emptyFirstViolation` | error | Add at least one validation ID to the list. | [Actions](../reference/actions.md#field-validation-order) | Covered |
| `fieldValidation.validationId` | error | Use one V-* validation ID per bullet. | [Actions](../reference/actions.md#field-validation-order) | Covered |
| `fieldValidation.duplicateField` | error | Declare the input once per Process. | [Actions](../reference/actions.md#field-validation-order) | Covered |
| `fieldValidation.undefinedField` | error | Use an input ID defined in this document. | [Actions](../reference/actions.md#field-validation-order) | Covered |
| `fieldValidation.nonInputField` | error | Use an element that accepts input. | [Actions](../reference/actions.md#field-validation-order) | Covered |
| `fieldValidation.duplicateValidation` | error | List the validation once in the field's list. | [Actions](../reference/actions.md#field-validation-order) | Covered |
| `fieldValidation.undefinedValidation` | error | Use a validation ID defined in this document. | [Actions](../reference/actions.md#field-validation-order) | Covered |
| `ruleCheck.emptyFirstViolation` | error | The ordered list is empty. | [Business Rules](../reference/rules.md) | Covered |
| `ruleCheck.duplicateFirstViolation` | error | The same rule appears twice in the ordered list. | [Business Rules](../reference/rules.md) | Covered |
| `ruleCheck.selfFirstViolation` | error | The ordered list includes its own rule. | [Business Rules](../reference/rules.md) | Covered |
| `ruleCheck.missingFirstViolation` | error | The ordered list names an undefined rule. | [Business Rules](../reference/rules.md) | Covered |
| `ruleCheck.nestedFirstViolation` | error | The ordered list names another rule with an ordered list. | [Business Rules](../reference/rules.md) | Covered |
| `ruleCheck.missingCheckRule` | error | A check names an undefined rule. | [Actions](../reference/actions.md) | Covered |
| `ruleCheck.missingIncludedRule` | error | A receiving case names an undefined rule. | [Actions](../reference/actions.md) | Covered |
| `ruleCheck.includesWithoutReceive` | error | A case lists an included violation without receive.response. | [Actions](../reference/actions.md) | Covered |
| `ruleCheck.ambiguousIncludedCheck` | warning | The receiving case cannot identify a unique matching check. | [Actions](../reference/actions.md) | Covered |
| `ruleCheck.missingIncludedCheck` | warning | The referenced Process has no check with the exact rule ID. | [Actions](../reference/actions.md) | Covered |
| `unrepresented-source-text` | warning | Source prose or list item is preserved but not represented in MarkVSpec output. | [Grammar](../reference/grammar.md), [Limitations](../reference/limitations.md) | Covered |
| `partial.referenceMissing` | error | Partial reference is not declared in Front Matter `references.partials`. | [File Format](../reference/file-format.md), [Sections](../reference/sections.md) | Covered |
| `validation.ruleMissingElement` | error | Validation rule targets a missing `E-*` element. | [Validations](../reference/validations.md), [Elements](../reference/elements.md), [IDs](../reference/ids.md) | Covered |
| `previewScenario.missingState` | error | Preview Scenario omits `state`. | [Sections](../reference/sections.md) | Covered |
| `previewScenario.samplesMissingElement` | error | Preview Scenario sample row targets a missing `E-*` element. | [Sections](../reference/sections.md), [Elements](../reference/elements.md), [IDs](../reference/ids.md) | Covered |

Future machine-readable mapping should keep this shape close to the source:

- `code`: one value from `supportedDiagnosticMessageCodes()`.
- `severity`: expected severity at the source push site.
- `category`: front matter, section order, layout, element, action process,
  partial, validation, preview scenario, or output representation.
- `coverageMarkers`: Reference coverage feature IDs that explain the fix.
- `followUp`: optional Kanbalone ticket when the Reference explanation is thin.

`npm run audit:reference-coverage` compares this matrix with the diagnostic code
inventory in both English and Japanese. Missing rows, missing user-facing
coverage targets, and non-`Covered` status values are failures. Diagnostic push
site semantic depth still requires reviewer judgment because a push site can
share a diagnostic code or require broader prose review.

## Diagnostic Push Site Classification Matrix

This matrix classifies detected diagnostic push sites by diagnostic code. A
`Stable covered` entry means the listed source files emit the same user-facing
fix described by the Diagnostic Coverage Matrix row. If a new source file starts
emitting the same code, the classification row must include that source or the
audit fails.

For `action.rowFrom.*`, the audit automatically detects the literal diagnostic
codes in `action-section-semantic.ts` (three codes) and `row-from.ts` (two
codes). The other four are emitted by `row-from.ts` using a lookup in
`placementCodes`. Verify those four against the implementation, since the
audit's push-site scan looks for literal diagnostic codes.

| Diagnostic Code | Source Files | Classification | User-Facing Coverage | Notes |
| --- | --- | --- | --- | --- |
| `frontMatter.missingYaml` | `packages/core/src/markdown-document.ts` | Stable covered | [File Format](../reference/file-format.md), [Start](../start/index.md) | Same fix: add YAML Front Matter. |
| `frontMatter.missingRequired` | `packages/core/src/parser.ts` | Stable covered | [File Format](../reference/file-format.md), [Start](../start/index.md) | Same fix: add required Front Matter fields. |
| `section.recommendedOrder` | `packages/core/src/markdown-section-semantic.ts` | Stable covered | [Sections](../reference/sections.md), [Grammar](../reference/grammar.md) | Same fix: reorder recognized sections. |
| `condition.commaSeparatedStates` | `packages/core/src/validator.ts` | Stable covered | [Layout](../reference/layout.md) | Repeat the condition on a separate line for each state. |
| `layout.missingViewport` | `packages/core/src/layout-section-semantic.ts` | Stable covered | [Sections](../reference/sections.md), [Grammar](../reference/grammar.md) | Same fix: add a viewport suffix. |
| `layout.groupIgnoredWithoutViewport` | `packages/core/src/layout-section-semantic.ts` | Stable covered | [Sections](../reference/sections.md) | Same fix: place the group under a viewported Layout section. |
| `layout.unsupportedItemsEntry` | `packages/core/src/validator.ts` | Stable covered | [Sections](../reference/sections.md), [IDs](../reference/ids.md) | Same fix: use `L-*` or `E-*` entries. |
| `layout.invalidWrap` | `packages/core/src/layout-domain.ts` | Stable covered | [Layout](../reference/layout.md) | Use `true` or `false`. |
| `layout.wrapRequiresMetadata` | `packages/core/src/layout-domain.ts` | Stable covered | [Layout](../reference/layout.md) | Move it before `#### Items`. |
| `layout.wrapRequiresRow` | `packages/core/src/layout-domain.ts` | Stable covered | [Layout](../reference/layout.md) | Remove it or apply it to a row. |
| `repeat.missingSource` | `packages/core/src/repeat-validator.ts` | Stable covered | [Layout](../reference/layout.md#repeat-layout) | Supply src directly under repeat. |
| `repeat.nestedLayout` | `packages/core/src/repeat-validator.ts` | Stable covered | [Layout](../reference/layout.md#repeat-layout) | Keep one level of layout repetition. |
| `repeat.invalidProperty` | `packages/core/src/layout-section-semantic.ts` | Stable covered | [Layout](../reference/layout.md#repeat-layout) | Use only the documented repeat property. |
| `choiceGroup.missingMode` | `packages/core/src/repeat-validator.ts` | Stable covered | [ChoiceGroup](../reference/elements.md#choice-group) | Set the selection mode with multiple when. |
| `choiceGroup.invalidOptions` | `packages/core/src/markdown-section-semantic.ts`, `packages/core/src/repeat-validator.ts` | Stable covered | [ChoiceGroup](../reference/elements.md#choice-group) | Check the options source and candidate property names. |
| `choiceGroup.duplicateOptionId` | `packages/core/src/repeat-validator.ts` | Stable covered | [ChoiceGroup](../reference/elements.md#choice-group) | Use distinct option IDs within a question. |
| `choiceGroup.multipleSelected` | `packages/core/src/repeat-validator.ts` | Stable covered | [ChoiceGroup](../reference/elements.md#choice-group) | In the sample for a single-select question, select at most one option. |
| `previewScenario.invalidRepeatRows` | `packages/core/src/preview-scenario-section-semantic.ts` | Stable covered | [Preview Scenarios](../reference/sections.md#repeat-scenario-rows) | Check rows and nested row entries for the layout sample. |
| `element.unknownType` | `packages/core/src/validator.ts` | Stable covered | [Elements](../reference/elements.md), [Grammar](../reference/grammar.md) | Same fix: use a supported element type. |
| `action.missingTrigger` | `packages/core/src/validator.ts` | Stable covered | [Actions](../reference/actions.md), [Elements](../reference/elements.md), [Sections](../reference/sections.md) | Same fix: add one canonical trigger source. |
| `action.invalidTrigger` | `packages/core/src/validator.ts` | Stable covered | [Actions](../reference/actions.md), [Grammar](../reference/grammar.md) | Same fix: use a supported trigger shape. |
| `action.process.inlineDisplay` | `packages/core/src/action-parser.ts` | Stable covered | [Actions](../reference/actions.md) | Move text off the display line. Indent a target and one content bullet below it. |
| `action.process.missingElementBullet` | `packages/core/src/action-parser.ts` | Stable covered | [Actions](../reference/actions.md) | Align the element bullet with target. Remove the extra line if content is already present. |
| `action.process.updateElement` | `packages/core/src/action-parser.ts` | Stable covered | [Actions](../reference/actions.md) | Move the element and target to separate bullets under display instead of update. |
| `action.process.multipleExecutionDetails` | `packages/core/src/action-process-validator.ts` | Stable covered | [Actions](../reference/actions.md), [Grammar](../reference/grammar.md) | Same fix: split execution details into separate Process steps. |
| `action.process.mixesExecutionDetailAndImmediateEffects` | `packages/core/src/action-process-validator.ts` | Stable covered | [Actions](../reference/actions.md), [Grammar](../reference/grammar.md) | Same fix: move immediate effects under a case or split the Process. |
| `action.process.mixesResultClassificationAndImmediateEffects` | `packages/core/src/action-process-validator.ts` | Stable covered | [Actions](../reference/actions.md), [Grammar](../reference/grammar.md) | Same fix: put effects under the classified case. |
| `action.parallelProcess.caseShouldNotSetStateOrNavigate` | `packages/core/src/validator.ts` | Stable covered | [Actions](../reference/actions.md), [Grammar](../reference/grammar.md) | Same fix: defer final transitions to Resolve. |
| `action.process.caseResponseWithoutReceive` | `packages/core/src/action-process-validator.ts` | Stable covered | [Actions](../reference/actions.md), [Grammar](../reference/grammar.md) | Same fix: receive a response before response-based cases. |
| `action.request.supersedePlacement` | `packages/core/src/action-section-semantic.ts`, `packages/core/src/layout-section-semantic.ts`, `packages/core/src/markdown-section-semantic.ts` | Stable covered | [Grammar](../reference/grammar.md#action-grammar) | Place the declaration directly under the request as one bullet. |
| `action.request.supersedeDuplicate` | `packages/core/src/action-section-semantic.ts` | Stable covered | [Grammar](../reference/grammar.md#action-grammar) | Keep at most one declaration for the request. |
| `action.request.supersedeMultipleRequests` | `packages/core/src/action-section-semantic.ts` | Stable covered | [Actions](../reference/actions.md#request-supersession) | Put each request in a separate Process. |
| `action.request.supersedeLayoutId` | `packages/core/src/action-section-semantic.ts` | Stable covered | [Grammar](../reference/grammar.md#action-grammar) | Supply one Layout ID, such as L-ListRegion. |
| `action.request.supersedeMissingLayout` | `packages/core/src/validator.ts` | Stable covered | [Grammar](../reference/grammar.md#action-grammar) | Use a Layout ID defined in the screen or partial. |
| `action.rowFrom.placement` | `packages/core/src/action-section-semantic.ts` | Stable covered | [Action Grammar](../reference/grammar.md#action-grammar) | Move `row from: E-DetailLink` out of the case to a single bullet directly under the Process heading. Remove its nested bullets. |
| `action.rowFrom.duplicate` | `packages/core/src/action-section-semantic.ts` | Stable covered | [Action Grammar](../reference/grammar.md#action-grammar) | Keep just `row from: E-DetailLink` in the Process when that link supplies the row. |
| `action.rowFrom.elementId` | `packages/core/src/action-section-semantic.ts` | Stable covered | [Action Grammar](../reference/grammar.md#action-grammar) | Replace an empty value or a list of IDs with one Element ID, for example `row from: E-DetailLink`. |
| `action.rowFrom.receive` | `packages/core/src/row-from.ts` | Stable covered | [Use the row that started the action](../reference/actions.md#row-from) | Remove `row from:` from the receiving Process and use response data there. Read the clicked row in the Process started by the link. |
| `action.rowFrom.undefinedElement` | `packages/core/src/row-from.ts` | Stable covered | [Use the row that started the action](../reference/actions.md#row-from) | Correct the ID in the declaration to the ID of the defined triggering element, such as `E-DetailLink`. |
| `action.rowFrom.wrongAction` | `packages/core/src/row-from.ts` | Stable covered | [Use the row that started the action](../reference/actions.md#row-from) | Use the actual trigger's ID, or set `action: A-ReadThreadItem` on the intended trigger (or the relevant item) for the Process under `A-ReadThreadItem`. |
| `action.rowFrom.outsideRepeat` | `packages/core/src/row-from.ts` | Stable covered | [Find the repeated Layout that owns a control](../reference/layout.md#row-placement) | Place `E-DetailLink` in the `Items` of the repeated `L-MobileMessage`, and move or remove any placement outside a repeat. |
| `action.rowFrom.ambiguous` | `packages/core/src/row-from.ts` | Stable covered | [Find the repeated Layout that owns a control](../reference/layout.md#row-placement) | If `L-MobileMessage` is placed twice in one viewport and both occurrences contain `E-DetailLink`, keep just one placement of `L-MobileMessage`. |
| `action.rowFrom.scope` | `packages/core/src/row-from.ts` | Stable covered | [Use the row that started the action](../reference/actions.md#row-from) | Move the case using `messageNo: ${row.messageNo}` into the Process with `row from: E-DetailLink`, or pass the value explicitly to a later Process. |
| `validation.invalidRun` | `packages/core/src/validation-diagnostics-validator.ts` | Stable covered | [Validations](../reference/validations.md#validation-run) | Use one value, client or server. Omit the property when unspecified. |
| `validation.duplicateRun` | `packages/core/src/validation-diagnostics-validator.ts` | Stable covered | [Validations](../reference/validations.md#validation-run) | Keep one run property per validation. |
| `fieldValidation.fieldId` | `packages/core/src/action-field-validation-parser.ts` | Stable covered | [Actions](../reference/actions.md#field-validation-order) | Write one input element ID after validations for field. |
| `fieldValidation.duplicateField` | `packages/core/src/field-validation-trace.ts` | Stable covered | [Actions](../reference/actions.md#field-validation-order) | Declare the input once per Process. |
| `fieldValidation.undefinedField` | `packages/core/src/field-validation-trace.ts` | Stable covered | [Actions](../reference/actions.md#field-validation-order) | Use an input ID defined in this document. |
| `fieldValidation.nonInputField` | `packages/core/src/field-validation-trace.ts` | Stable covered | [Actions](../reference/actions.md#field-validation-order) | Use an element that accepts input. |
| `fieldValidation.duplicateValidation` | `packages/core/src/field-validation-trace.ts` | Stable covered | [Actions](../reference/actions.md#field-validation-order) | List the validation once in the field's list. |
| `fieldValidation.undefinedValidation` | `packages/core/src/field-validation-trace.ts` | Stable covered | [Actions](../reference/actions.md#field-validation-order) | Use a validation ID defined in this document. |
| `ruleCheck.emptyFirstViolation` | `packages/core/src/business-rule-trace.ts` | Stable covered | [Business Rules](../reference/rules.md) | List at least one individual rule. |
| `ruleCheck.duplicateFirstViolation` | `packages/core/src/business-rule-trace.ts` | Stable covered | [Business Rules](../reference/rules.md) | Keep one entry per rule. |
| `ruleCheck.selfFirstViolation` | `packages/core/src/business-rule-trace.ts` | Stable covered | [Business Rules](../reference/rules.md) | List individual rules other than the parent. |
| `ruleCheck.missingFirstViolation` | `packages/core/src/business-rule-trace.ts` | Stable covered | [Business Rules](../reference/rules.md) | Use a rule ID defined in the same document. |
| `ruleCheck.nestedFirstViolation` | `packages/core/src/business-rule-trace.ts` | Stable covered | [Business Rules](../reference/rules.md) | List individual rules without an ordered list. |
| `ruleCheck.missingCheckRule` | `packages/core/src/business-rule-trace.ts` | Stable covered | [Actions](../reference/actions.md) | Use a local Business Rule ID in the check. |
| `ruleCheck.missingIncludedRule` | `packages/core/src/business-rule-trace.ts` | Stable covered | [Actions](../reference/actions.md) | Use a local Business Rule ID in includes violation. |
| `ruleCheck.includesWithoutReceive` | `packages/core/src/business-rule-trace.ts` | Stable covered | [Actions](../reference/actions.md) | Place the entry in a case of a receiving Process. |
| `ruleCheck.ambiguousIncludedCheck` | `packages/core/src/business-rule-trace.ts` | Stable covered | [Actions](../reference/actions.md) | Specify one source and one matching check there. |
| `ruleCheck.missingIncludedCheck` | `packages/core/src/business-rule-trace.ts` | Stable covered | [Actions](../reference/actions.md) | Check the exact rule ID and the response source. |
| `unrepresented-source-text` | `packages/core/src/source-text-diagnostics.ts` | Stable covered | [Grammar](../reference/grammar.md), [Limitations](../reference/limitations.md) | Same fix: move unsupported text to supported syntax or Notes. |
| `partial.referenceMissing` | `packages/core/src/validator.ts` | Stable covered | [File Format](../reference/file-format.md), [Sections](../reference/sections.md) | Same fix: define the partial in Front Matter. |
| `validation.ruleMissingElement` | `packages/core/src/validation-diagnostics-validator.ts` | Stable covered | [Validations](../reference/validations.md), [Elements](../reference/elements.md), [IDs](../reference/ids.md) | Same fix: point the validation rule at an existing element. |
| `previewScenario.missingState` | `packages/core/src/preview-scenario-validator.ts` | Stable covered | [Sections](../reference/sections.md) | Same fix: add `state` to the Preview Scenario. |
| `previewScenario.samplesMissingElement` | `packages/core/src/preview-scenario-validator.ts` | Stable covered | [Sections](../reference/sections.md), [Elements](../reference/elements.md), [IDs](../reference/ids.md) | Same fix: target existing elements in sample rows. |

## Renderer / Export Output Coverage Matrix

Renderer and export coverage starts from user-visible output, not from individual
CSS selectors or implementation helpers. A cluster needs Reference or Start
coverage when a reviewer can make a product decision from that output.

This matrix is also the checklist for mismatches that are invisible in the VS
Code live preview but visible in static HTML, PDF, or project `document-list`
export. For each row, compare the same source file through the relevant
artifacts and verify that IDs, markers, labels, ordering, diagnostics, and
omitted/compact fields preserve the documented semantics.

| Output Cluster | Source Of Truth | User-Facing Coverage | Representative Example | Artifact To Verify |
| --- | --- | --- | --- | --- |
| Screen Basic Info | Front Matter plus `latestHistoryBasicInfo()` over `## History` entries in source order | [File Format](../reference/file-format.md), [History](../reference/history.md), [Start](../start/index.md) | `examples/06-structured-sections/history-and-errors.vspec.md` | VS Code preview, `export html`, `export pdf` |
| Static document section order and table of contents | `renderStaticDesignDocumentHtml()` section list and generated grammar section order | [Sections](../reference/sections.md), [Grammar](../reference/grammar.md) | `examples/01-basics/hello-screen.vspec.md` | `export html`, `export pdf` |
| States, state flow, and action transition tables | `## States`, action `From`, process result cases, and Mermaid state graph generation | [Sections](../reference/sections.md), [Actions](../reference/actions.md), [Grammar](../reference/grammar.md) | `examples/03-actions/form-submit-flow.vspec.md` | VS Code preview, `export html`, `export pdf` |
| State Views and Preview Scenarios | `## Layout`, `## Elements`, `## View Context`, `## View Context Samples`, and `## Preview Scenarios` | [Sections](../reference/sections.md), [Elements](../reference/elements.md), [Grammar](../reference/grammar.md) | `examples/02-states/source-kind-metadata.vspec.md`, `examples/02-states/responsive-profile.vspec.md` | VS Code preview state views, `export html`, `export pdf` |
| Marker/ID cells and entity reference chips | Canonical IDs plus optional `marker` properties resolved by entity reference presenters | [File Format](../reference/file-format.md), [IDs](../reference/ids.md), [Elements](../reference/elements.md), [Actions](../reference/actions.md) | `examples/01-basics/hello-screen.vspec.md`, `examples/02-states/presentation-panel.vspec.md` | VS Code preview, static HTML tables, PDF tables |
| Element display source metadata and Display Content Spec | Element-level `source` fallback plus nested `kind`, `source`, and `format` display value metadata | [Elements](../reference/elements.md), [Grammar](../reference/grammar.md), [Limitations](../reference/limitations.md) | `examples/02-states/source-kind-metadata.vspec.md`, `examples/04-real-world-screens/notice-detail.vspec.md` | VS Code preview element details, static HTML Display Content Spec, PDF tables |
| Form Groups and input specification tables | `## Form Groups`, element types/properties, required/value/source/spec columns | [Elements](../reference/elements.md), [Sections](../reference/sections.md), [Validations](../reference/validations.md) | `examples/03-actions/form-submit-flow.vspec.md` | VS Code preview, static HTML, PDF |
| Business Rules, Validations, and Error Codes sections | Rule/validation/error-code structured sections and validation renderer helpers | [Rules](../reference/rules.md), [Validations](../reference/validations.md), [Sections](../reference/sections.md) | `examples/06-structured-sections/history-and-errors.vspec.md` | VS Code preview, static HTML, PDF |
| History table | `## History Fields`, effective standard fields, custom entry metadata, and `## History` entries | [History](../reference/history.md), [Sections](../reference/sections.md), [Grammar](../reference/grammar.md) | `examples/06-structured-sections/history-and-errors.vspec.md` | VS Code preview, static HTML, PDF |
| Export diagnostics section | Parser/project diagnostics plus message localization in `renderDiagnostics()` | [CLI](../reference/cli.md), [Validations](../reference/validations.md), Diagnostic Coverage Matrix in this document | `examples/06-structured-sections/history-and-errors.vspec.md` | `validate`, `export html`, `export pdf` with warning/error fixtures |
| Project preview overview, notes, templates, screens, and transitions | `.vspec.project.md` Front Matter/body, project loader, project transition graph | [File Format](../reference/file-format.md), [Preview](../start/preview.md), [Export](../start/export.md) | `packages/core/test-fixtures/parse-output-coverage/project/markvspec.project.md` | VS Code project preview, project `export html`, project `export pdf` |
| Project `document-list` export | `exportDocumentList()` over project screens/templates/partials and per-document diagnostics | [CLI](../reference/cli.md), [File Format](../reference/file-format.md), [History](../reference/history.md) | `packages/core/test-fixtures/parse-output-coverage/project/markvspec.project.md` | `export document-list` output Markdown |
| Renderer messages and localized labels | Built-in locale messages, Front Matter `messages`, CLI `--messages`, and message-file diagnostics | [CLI](../reference/cli.md), [File Format](../reference/file-format.md) | Any source exported with `markvspec.messages.yml` | VS Code preview labels, `export html`, `export pdf` |

Review rows that include static HTML or PDF by inspecting the generated artifact,
not only the source or a unit test. Marker/ID and Display Content Spec rows are
especially sensitive because the live preview can show a readable chip while the
static table accidentally substitutes a label, marker, or sample value for the
canonical ID or source metadata.

`npm run audit:reference-coverage` compares the stable renderer/export clusters
in this matrix with both English and Japanese rows and with detectable
implementation signals. The current stable clusters are:

- Screen Basic Info.
- Static document section order and table of contents.
- States, state flow, and action transition tables.
- Marker/ID cells and entity reference chips.
- Element display source metadata and Display Content Spec.
- Form Groups and input specification tables.
- Business Rules, Validations, and Error Codes sections.
- Export diagnostics section.
- History table.
- State Views and Preview Scenarios.
- Project preview overview, notes, templates, screens, and transitions.
- Project `document-list` export.
- Renderer messages and localized labels.

Missing stable rows, missing user-facing coverage targets, missing
representative examples, missing artifact checks, and missing implementation
signals are failures. Renderer/export output signals outside these stable rows
are grouped into report-only clusters with reasons until their artifact review
scope and failure modes are triaged.

## First Generated Report

The first checked report was generated for #1412 with
`npm run audit:reference-coverage`. It completed with `Failures: 0`.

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

Warnings from the first report:

| Warning | Classification | Next Action |
| --- | --- | --- |
| `rules.md` English/Japanese key heading count differs (`9` vs `8`) | English/Japanese depth gap candidate | Triage in #1413. If the missing/thin heading reflects real content asymmetry, create a focused docs ticket. |
| Reference coverage markers are not present yet | Follow-up infrastructure gap | Triage in #1413. Likely create a focused ticket for stable feature IDs or coverage markers before making missing coverage release-blocking. |
| Feature-to-Reference mapping is report-only | Expected skeleton limitation | Triage in #1413 before promoting missing Reference page/section findings to failures. |
| Diagnostic and renderer/export output coverage still requires manual review | Expected skeleton limitation | Triage in #1413 by cluster: diagnostics, renderer/export output, CLI, VS Code, and examples. |

None of these warnings are release-blocking in the first report. They are triage
inputs for #1413; this #1412 update does not make broad Reference prose changes.

## Initial Gaps To Track

| Gap | Why It Matters | Suggested Follow-up |
| --- | --- | --- |
| No machine-readable feature inventory | Coverage cannot be checked consistently | Add inventory extractor for grammar, element, CLI, VS Code, and examples |
| Reference coverage has no explicit markers | A checker cannot reliably map feature IDs to prose | Add optional coverage markers or generated inventory tables |
| Renderer output semantics are scattered | Basic Info, History, state views, chips, and document tables can drift from docs | Add renderer-output coverage table to Reference or maintainer inventory |
| English/Japanese depth is manual | Link checks cannot tell whether both locales explain the same feature | Add locale heading/coverage comparison report |

History-specific Guide/Reference coverage was completed in #1386 and should be
used as a model for future Guide-only gaps.

## Follow-up Ticket Ideas

- Triage the first generated coverage report and create focused docs tickets for
  each missing or thin area.
- Add Reference coverage markers for feature IDs and generated inventory tables.
- Add renderer-output coverage inventory for Basic Info, State Views, History,
  marker/chip display, and export-only fields.
- Add English/Japanese Reference coverage comparison for page presence and key
  headings.

## Maintenance Rule

When adding a user-visible feature, update one of these before merging:

- Reference page/section for exact syntax and behavior.
- Guide or Recipe if users need workflow context.
- Example if output inspection is important.
- Maintainer-only doc only when the feature is not user-facing.

If the feature is represented in `grammar-definition.ts`, generated grammar and
reference docs must be regenerated or checked before release.
