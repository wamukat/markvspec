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

## 0.7.1 - 2026-05-24

### Added

- Added shared diagnostics for unknown YAML Front Matter extension fields.
- Added source text diagnostics coverage documentation for Front Matter, Layout
  and Slot metadata, raw HTML prose blocks, and thematic breaks.

### Changed

- Aligned generated/static document thematic break rendering with VS Code
  preview output.
- Clarified raw HTML prose handling as escaped represented text.

### Fixed

- Fixed Layout and Slot metadata diagnostics so unsupported value-less author
  text is reported instead of being silently dropped.

## 0.7.0 - 2026-05-24

### Added

- Added section-based Action authoring syntax with parser support, migration
  diagnostics, renderer/export integration, and updated documentation/examples.
- Added source-aware VS Code preview editing support: source anchors,
  preview-to-source jump, source-to-preview highlight/scroll, diagnostics
  summary and affected block indicators.
- Added parse-error placeholders, last-known-good stale preview overlays, and
  scroll/focused-item retention across preview refreshes.
- Added project preview and document-list example documentation in the docs
  site.

### Changed

- Clarified framework-neutral partial update guidance and removed wording that
  implied HTMX-only authoring.
- Documented the responsibility boundary between shared preview runtime,
  VS Code extension preview UI, and docs-site dynamic preview.
- Updated Pages/example artifact generation so it bundles the current CLI
  before export and syncs docs-site content before catalog validation.

### Fixed

- Fixed clean checkout docs-site checks that failed before generated
  docs-site content existed.
- Fixed stale CLI bundle usage in Pages builds after Action syntax changes.

## 0.6.4 - 2026-05-23

### Fixed

- Fixed static/export generated design document references so Marker/ID cells,
  Layouts items, and Form Groups fields show stable MarkVSpec IDs instead of
  labels or sample text.
- Added cross-renderer parity coverage for VS Code preview and static/export
  reference rendering across shipped examples.

## 0.6.3 - 2026-05-22

### Added

- Added browser-rendered dynamic example previews and an experimental online
  live editor proof of concept.
- Added preview maximize controls for example preview panes.

### Changed

- Made example showcase pages dynamic-first and stopped publishing generated
  example HTML pages as normal site artifacts.
- Improved generated document preview ordering, table of contents display,
  history documentation, and source-link behavior.

### Fixed

- Fixed dynamic preview CSS, Mermaid rendering, table and wireframe surface
  backgrounds, and Pages parity checks.

## 0.6.2 - 2026-05-22

### Added

- Added grammar-backed diagnostics for unknown and non-canonical structured
  items in MarkVSpec documents.
- Added release gates that verify generated grammar docs, reference docs, and
  docs-site output before publishing.

### Changed

- Aligned parser and preview diagnostics with the canonical grammar definition
  used by the generated reference docs.
- Updated documentation and examples around current Action, validation,
  scenario, and template authoring syntax.

### Fixed

- Warned on deprecated Action blocks and HTTP requests written under `server:`.
- Reduced stale documentation paths that could suggest unsupported DSL forms.

## 0.4.1 - 2026-05-19

### Added

- Added formal preview and generated-document support for Tabs, Popover,
  Tooltip, Accordion, Disclosure, and ActionMenu elements.
- Added route sample support for Preview Scenarios and generated project
  document-list export.
- Added auxiliary icons for preview diagnostics, source kind chips, sample-row
  references, and unplaced state-view rows.

### Changed

- Improved generated Display Content Spec output for table columns, selection
  options, input value/source columns, conditions, sample rows, and metadata.
- Updated shipped documentation and Pages example navigation for source plus
  preview showcase pages.

### Fixed

- Fixed sample-row anchors, route samples across display properties, page-load
  transitions, lifecycle origins, layout condition display, and representative
  localized diagnostics.

## 0.4.0 - 2026-05-18

### Added

- Architecture-neutral Action DSL rendering and diagnostics, including process
  cases, direct process effects, parallel process groups, Resolve steps, and
  view/context effects.
- View Context, Preview Scenarios, Scenario Samples, display effects, field
  error messages, business rule messages, dialog overlays, and toast overlays in
  the generated preview.
- Template and partial composition support for slot contracts, slot defaults,
  nested partials, and `display.partial` updates.
- Example preview audit coverage and packaged VSIX smoke verification.

### Changed

- Reworked the shipped example set around focused learning paths and moved the
  login sample to the real-world screens examples.
- Improved State Views, display content tables, validation tables, marker/ID
  reference chips, localized labels, and print/export layout.
- Updated snippets and documentation away from legacy model authoring toward
  data/source samples and preview scenarios.

### Removed

- Removed legacy canonical model sample rendering paths, direct model update
  preview semantics, legacy `bind` support, and removed Front Matter metadata
  from the release authoring path.

### Fixed

- Fixed partial dependency detection, viewport fallback handling, marker
  placement, printed table ID columns, README screenshot generation, and VSIX
  smoke default paths.

## 0.3.0 - 2026-05-15

### Changed

- Renamed the VS Code extension package identifier to `markvspec` for the first
  public Marketplace listing.
- Prepared release artifacts for the `0.3.0` release.

## 0.2.0 - 2026-05-14

Initial MarkVSpec VS Code Marketplace release.

### Added

- Live preview and diagnostics for `.vspec.md` and `.vspec.project.md`.
- Generated design document view with wireframes, State Views, action
  details, Mermaid diagrams, and project transition diagrams.
- Static HTML and PDF export commands.
- Syntax highlighting, snippets, document symbols, formatter support, and
  quick fixes for common MarkVSpec structure issues.
- Bundled MarkVSpec icon and Marketplace metadata for publisher `wamukat`.

### Compatibility

- Uses `ServerCall` terminology for server-side service calls.
- Includes an English example gallery covering screens, templates, partials,
  and extended input primitives.

### Notes

- MarkVSpec is marked as a preview extension.
- PDF export requires an installed Chrome, Edge, Brave, or Chromium browser.
