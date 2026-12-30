# Changelog

## 0.10.0

### Added

- Declare where validations run and in what order a field is checked. Follow validation messages from their definitions to failure displays in preview and exported documents.
- Document ordered business rule checks and trace them to possible response failures. Describe when a new request supersedes a pending request for the same layout.
- Share display values between a screen and its template, and preview a screen with specific scenarios for its template and embedded partials.
- Build repeated layouts and choice groups from sample data. Use `row from` to pass values from the clicked row and `match by` to restore errors on matching rows. Try the new bilingual examples for these workflows.

### Upgrading from 0.9.6

- Field and cross-field validations with no `run` now have an unspecified location. In 0.9.6 they defaulted to `client`. Add `run: client` to preserve a browser check or `run: server` for a server check. Leave it omitted if the location is undecided. See the [migration guide](https://wamukat.github.io/markvspec/en/guide/migration/#validation-run-migration) or the [Japanese migration guide](https://wamukat.github.io/markvspec/ja/manual/upgrade/#validation-run-migration).

### Fixed

- State transition diagrams keep labels associated with their own arrows and clear of nearby labels and nodes.
- Printed wireframes reserve space for element IDs so they stay clear of heading text.
- The Display Content Spec shows link parameter names and value sources next to the destination in preview and exports.

## 0.9.6

### Added

- Review how a screen specification expresses its intended behavior with the [`markvspec-review` skill](https://github.com/wamukat/markvspec/tree/v0.9.6/skills/markvspec-review). Set it up separately by registering the skill folder from the v0.9.6 source archive with your AI tool.

## 0.9.5

### Added

- Set `wrap: false` before `#### Items` in a `row` to keep its direct children on one line in preview and HTML or PDF exports. Rows still wrap by default. Text and nested rows can wrap independently.
- Validation warns when `wrap` is placed under `#### Items`, used outside a `row`, or given a value other than `true` or `false`.

### Fixed

- Long text can wrap inside its column without forcing adjacent columns onto a new line when they fit. Annotations in stacked columns take up space alongside their labels, reducing overlap with neighboring columns.

## 0.9.4

### Added

- In VS Code, use **Preview in Current Editor Group** to read a specification without splitting the editor. **Edit Source** returns to your editing position. **Open Preview** still opens the preview beside the source.

### Changed

- Screens, templates and partials now start with the title, ID and description in preview and standalone classic documents.
- Updated the English and Japanese guides to cover both preview modes.

### Fixed

- Items in nested rows can wrap before a wide footer pushes the main content below the sidebar.

## 0.9.3

### Added

- Export a handoff document as HTML or PDF with `--format handoff` in the CLI or `markvspec.exportFormat` in VS Code. Include related screens with `--related` or the dedicated VS Code commands. Classic remains the default.
- State transition diagrams in VS Code preview fit the available width and offer zoom controls.

### Changed

- In classic documents, compare wireframes for the same viewport in State Views. The separate State Comparison section has been removed.
- Action Details show the response source and received values alongside the cases that handle the response. Updated table borders, headings and wireframe backgrounds make the document easier to scan.
- Updated the Japanese and English manuals to match the preview and exported documents.

## 0.9.2

### Fixed

- Action details now show the type and wording of referenced display elements, including banners, dialogs and toasts, even without a preview scenario.
- The login example clarifies initial values, retry behavior and recovery from server errors and timeouts. The submission example connects Enter and the submit button to the same action.
- The Japanese library tutorial now uses a consistent book title label across instructions, examples, illustrations and the downloadable PDF.

## 0.9.1

### Fixed

- State comparisons now show when a parent disables controls in nested layouts, including the desktop login button.
- Static HTML from the CLI shows scenario messages in their target regions.
- Login and submission examples now agree with their required fields. The submission example handles a duplicate email separately from other HTTP errors.

### Validation

- A comma-separated list of declared state names now triggers a warning. Repeat the condition on a separate line for each state. Check these warnings before running validation with `--fail-on-warnings`.

## 0.9.0

### Added

- Compare regions that change across states for each viewport. Follow a comparison to its State View and use markers to find definitions.
- Trace each action outcome in a Mermaid flowchart alongside the transition table. Dashed arrows distinguish failure paths.

### Changed

- VS Code and the CLI now share PDF rendering. Continued tables repeat state and viewport context. Printed rules retain their messages and codes.
- Updated the icon, preview controls, wireframe colors and documentation screenshots.

### Upgrading from 0.8.0

- Validate nested request keys such as `questions[].options[].id` again. Validation now checks the full collection path. CLI evaluation still expands only one level and reports active nested parameters as `blocked`.

## 0.8.0

### Added

- Define typed Screen Data, Entry Points and named Business Rule results. Reuse decisions in visibility and validation conditions.
- Describe missing and blank inputs, corrections, conditional parameters and work after the initial response. Inspect unresolved values in preview and export.

### Migration from 0.7.1

- Review initial GET requests mixed with server processing, nested request checks, multi-level repeated keys and partial state mappings. See the [migration guide](https://wamukat.github.io/markvspec/en/guide/migration/).
- Check the purpose of each `src` before moving display references to `value`, `text` or `label`.

### Fixed

- Improved template and partial rendering, validation tables, state diagram labels and final pages in printed output.
- Included the Mermaid runtime dependency in standalone CLI installations.

## 0.7.1 - 2026-05-24

### Added

- Added source text diagnostics coverage for YAML Front Matter extension fields:
  scalar unknown fields are reported as represented extensions, while non-scalar
  unknown fields are reported as unsupported.
- Added release coverage documentation for source text diagnostics across Front
  Matter, layout metadata, raw HTML prose blocks, and thematic breaks.

### Changed

- Render thematic breaks in generated/static design document prose as
  `<hr class="note-break">`, matching VS Code preview behavior.
- Clarified that raw HTML prose blocks are represented as escaped Markdown
  prose text, while standalone HTML comments remain intentionally ignored.

### Fixed

- Fixed unrepresented Layout and Slot metadata text diagnostics so value-less
  unsupported author text no longer disappears silently.

## 0.7.0 - 2026-05-24

### Added

- Added section-based Action authoring syntax, including parser/model support,
  migration diagnostics, renderer/export output, and updated guide/reference
  examples.
- Added VS Code preview editing support with source anchors, preview-to-source
  jump, source-to-preview highlight/scroll, diagnostics summary and affected
  block indicators, parse-error placeholders, last-known-good error overlays,
  and refresh retention.
- Added project preview and document-list examples and documentation for the
  docs site.
- Added Reference coverage for external inputs, Front Matter, source metadata,
  file format fields, comments, diagnostics, renderer/export output, and
  example-to-reference mappings.

### Changed

- Clarified partial update documentation so MarkVSpec remains
  framework-neutral across server-rendered, HTMX-style, React, Vue, and other
  SPA workflows.
- Documented the responsibility boundary between shared renderer/runtime,
  VS Code extension preview behavior, and docs-site dynamic preview behavior.
- Updated generated docs-site and Pages build flow so example artifact
  generation uses the current CLI bundle and works from a clean checkout.

### Fixed

- Fixed stale CLI bundle usage in Pages/example artifact generation.
- Fixed clean checkout Pages builds by syncing generated docs-site content
  before example catalog validation.
- Fixed VS Code preview recovery behavior around parse/validation errors and
  refresh state retention.

## 0.6.2 - 2026-05-22

### Added

- Added a canonical grammar definition as the source of truth for recognized
  sections and structured item keys.
- Added generated grammar/reference documentation checks and release gates so
  parser, diagnostics, docs, and docs-site output stay aligned.
- Added diagnostics for unknown or non-canonical structured items, including
  deprecated Action blocks and invalid HTTP request placement.
- Added documentation audits for reference pages, links, code snippets, and
  implementation vocabulary.

### Changed

- Moved structured item parser decisions to grammar definition queries across
  Actions, Elements, Validations, Business Rules, View Context, Preview
  Scenarios, History, and related sections.
- Generated the grammar reference and major reference tables from the grammar
  definition instead of maintaining duplicate hand-written tables.
- Clarified the documentation source-of-truth policy and synced root docs with
  docs-site content generation.
- Limited composed template display to wireframe / State Views rendering paths.

### Fixed

- Warned when authored source text would otherwise be ignored by structured
  sections.
- Removed stale legacy syntax guidance from current docs and examples.
- Tightened docs-site build generation so Starlight content is synchronized
  during build.

## 0.6.1 - 2026-05-21

### Added

- Added `unrepresented-source-text` diagnostics so meaningful author text that
  is parsed but not represented by the semantic model, preview/export output,
  another diagnostic, or an explicit ignore rule is reported instead of being
  silently dropped.
- Added source text diagnostic coverage for `Actions > Process` prose and
  `Preview Scenarios` nested bullets under scalar scenario entries.
- Added `markvspec --version` / `markvspec -v` for CLI version checks.
- Added the Starlight documentation site and example showcase pages with English
  and Japanese guide, recipe, reference, and start content.
- Added presentation panel documentation and a focused example.

### Changed

- Updated user documentation for preview scenarios, project preview/export
  paths, CLI document-list export, Starlight navigation, examples, and canonical
  section/reference pages.
- Improved documentation validation for documented `.vspec.md` snippets and
  example catalog links.
- Restored the visual document structure guide in the docs site.

### Removed

- Removed legacy action process compatibility, legacy sample/repeat syntax
  remnants, legacy metadata/property compatibility, and stale syntax trace
  references so only the current DSL remains documented and accepted.

## 0.5.0 - 2026-05-19

### Added

- Added controlled UI behavior for Tabs, Accordion, Disclosure, and ActionMenu
  panels in State Views, including active/inactive panel handling and focused
  examples.
- Added `route.hash` support for Preview Scenario samples and preview-evaluable
  conditions.
- Added generated document sections for View Context and View Context Samples,
  including section lead/notes, entity lead/notes, values, default values,
  properties, and sample values.
- Added Preview Scenarios section/scenario lead and notes rendering in VS Code
  preview and static HTML export.
- Added parse-output coverage sentinel fixtures and regression tests for
  preview/export output gaps.

### Changed

- Improved Preview Scenario State View diffing so scenario variants compare
  against the relevant base state and show scenario sample data as authored
  display data.
- Improved controlled panel State View tables by limiting rows to visible panel
  content and shortening controlled-content explanations.
- Refined process card icon placement and focused component example marker
  expectations.
- Updated authoring docs and coverage docs for View Context, Preview Scenarios,
  route hash samples, and structured prose output.

### Fixed

- Fixed closed ActionMenu example coverage and controlled panel conditions.
- Fixed initial-load response examples so response transitions are modeled from
  the initializing state.
- Fixed prose output gaps for Preview Scenarios and View Context sections in
  generated preview/static export documents.

### Migration Guide

- If a Preview Scenario previously used `hash` as ordinary element sample data,
  move it under `route:` when it represents the URL fragment. Conditions should
  reference it as `${route.hash}`.
- Review generated documents that contain `## View Context`,
  `## View Context Samples`, or `## Preview Scenarios`: their lead/notes prose is
  now visible in preview/export, so remove duplicated explanatory notes from
  nearby free-form sections if they were only compensating for missing output.
- For Tabs, Accordion, Disclosure, and ActionMenu specs, prefer authored
  controlled panel relationships and state/view conditions over extra duplicate
  states used only to force panel visibility in previews.

## 0.4.1 - 2026-05-19

### Added

- Added generated GitHub Pages example showcase pages that display each
  `.vspec.md` source beside the generated HTML preview.
- Added formal support and focused examples for Tabs, Popover, Tooltip,
  Accordion, Disclosure, and ActionMenu elements.
- Added route sample support for Preview Scenarios and generated project
  document-list export.
- Added auxiliary preview icons for diagnostics, source kind chips, sample-row
  references, and unplaced state-view rows.

### Changed

- Updated UI coverage documentation and Pages navigation so user-facing docs
  distinguish implemented elements from future candidates.
- Improved Display Content Spec aggregation for table columns, selection
  options, input value/source columns, conditions, sample rows, and metadata.
- Improved GitHub Pages validation to check generated UI coverage pages,
  example showcase links, and duplicate example output names.

### Fixed

- Fixed sample-row anchors, route samples across display properties, page-load
  transitions, lifecycle origins, layout condition display, and representative
  localized diagnostics.

## 0.4.0 - 2026-05-18

### Added

- Architecture-neutral Action DSL with explicit process steps, process cases,
  parallel process groups, Resolve steps, and view/context effects.
- View Context, Preview Scenarios, and Scenario Samples for state-driven
  previews without relying on legacy model samples.
- Partial update authoring through `display.partial`, template slot contracts,
  slot defaults, and richer template/partial examples.
- Validation display modeling for field errors, business rule display messages,
  split validation sections, and validation preview tables.
- Example preview audit, VSIX smoke coverage, print regression checks, and
  release-quality documentation.

### Changed

- Reworked shipped examples and user documentation around focused learning
  paths, source samples, scenario samples, templates, partials, and structured
  sections.
- Improved generated design documents with compact display content tables,
  marker/ID reference chips, clearer state/action transition summaries, and
  localized labels.
- Refreshed README paths, release screenshot generation, and release checklist
  artifacts for the 0.4.0 package.

### Removed

- Removed legacy canonical model sample authoring, direct model update preview
  semantics, legacy `bind` support, and old Front Matter `owner` / `status` /
  `viewport` metadata from the release path.

### Fixed

- Fixed marker layout, printed spec table columns, scenario/static export
  rendering, partial preview dependency handling, and VSIX smoke default paths.

## 0.2.0 - 2026-05-14

Initial MarkVSpec release for the VS Code Marketplace.

### Release Contents

- VS Code Marketplace publisher metadata for `wamukat`.
- VS Code extension icon assets derived from the MarkVSpec SVG source.
- CLI package entry point for local conversion and export workflows.
- English Application Form example covering `DateInput`, `TimeInput`,
  `NumberInput`, `Textarea`, `FileInput`, readonly values, model binding, and
  form submission.
- MIT license.
- `ServerCall` action process terminology for server-side service calls.
- Opaque `${...}` expression syntax for external data sources.
- `PresentationPanel` / `P-*` support for visual-only layout panels that stay
  out of semantic layout controls.
- English and Japanese DSL, design specification, UI coverage, example gallery,
  and brand asset documentation for the release package.
- Mobile-safe marker placement and readable inline-code styling in generated
  documents.
- Parser compatibility, validation, preview rendering, and generated input form
  specs for the supported input primitives.
