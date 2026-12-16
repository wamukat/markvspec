# Print Regression Check

Use this check to keep the practical examples printable after DSL, renderer, or
sample changes. It complements the PDF export implementation notes by defining a
repeatable regression flow for the current example set.

## Command

```sh
npm run check:print-regression
```

`check:print-regression` allows optional PDF output during development. `check:release` sets `MARKVSPEC_REQUIRE_PDF=1` and requires a Chrome-compatible browser and Poppler `pdfinfo` and `pdftoppm` to verify every newly generated document and rasterize its last page to detect blank output. Missing output, timeouts and unsuccessful exits fail the gate. It validates and exports
HTML for every bundled example, then exports PDF for a representative subset.
Use the full gate when a change directly affects print CSS, PDF export,
document pagination, table layout, Mermaid print rendering, or cross-example
visual structure:

```sh
MARKVSPEC_REQUIRE_PDF=1 npm run check:print-regression:full
```

The command writes artifacts to `.markvspec-regression/`:

- `html/`: standalone HTML exports for every `examples/**/*.vspec.md` file.
- `pdf/`: smoke-scope or full-scope PDF exports when a compatible Chrome, Edge,
  Brave, or Chromium browser is available.
- `html-files.txt` and `pdf-files.txt`: generated artifact manifests.
- `pdf-scope.txt`: `smoke` or `full`, matching the PDF export scope.
- `print-regression.log`: validation and export output.

PDF export is browser-dependent. By default, the command keeps the HTML
artifacts and logs a clear message when PDF export is unavailable. Set
`MARKVSPEC_REQUIRE_PDF=1` when PDF generation must fail the command.

```sh
MARKVSPEC_REQUIRE_PDF=1 npm run check:print-regression
```

## Target Examples

HTML validation and export always cover every bundled MarkVSpec document. The
release smoke PDF scope covers representative examples across simple screens,
responsive states, actions, richer real-world tables, template composition, and
project-document screens:

- `examples/01-basics/hello-screen.vspec.md`
- `examples/02-states/responsive-profile.vspec.md`
- `examples/03-actions/form-submit-flow.vspec.md`
- `examples/04-real-world-screens/profile-edit-rich.vspec.md`
- `examples/05-reuse/profile-page-with-template.vspec.md`
- `examples/07-project-documents/screens/account-dashboard.vspec.md`

`npm run check:print-regression:full` uses the same HTML checks and exports PDF
for every `examples/**/*.vspec.md` document.

## Visual Checklist

Check the generated HTML or PDF for these points:

- Every viewport/state section is visible in print order, including responsive
  login layouts and my page partial states.
- Wide tables wrap or scroll without hiding columns, especially field
  definitions, action details, API contracts, and message tables.
- Long cells wrap without overlapping adjacent content.
- Mermaid state and transition diagrams render as SVG, or fall back to readable
  source when Mermaid cannot run.
- Wireframes keep marker badges attached to the correct layout, element, and
  action targets.
- Element `sample rows:` and scenario samples show repeated structure without
  requiring unique markers for every sampled data row.
- Partial placeholders and embedded partial previews remain visually distinct.
- i18n label references, URL parameter transitions, and partial update process
  sections remain readable.
- Front Matter metadata is present.
- Page breaks do not cut headings away from their first content block in an
  unreadable way.
- The standard print policy starts a new page after the inline contents list and
  before History as chapter boundaries.
- States, Layouts, Elements, and Actions do not always start on a new page; the
  wireframe, state description, and related tables remain readable in one flow.
- Wireframe introductions, action details, process cards, and note blocks
  should avoid internal page breaks where the browser can honor the
  request.
- Tables are not kept as one large block; headers and rows should remain
  readable in print.

## When To Run

Run this check before completing changes that touch:

- `examples/**/*.vspec.md`
- `packages/core/src/renderer.ts`
- `packages/vscode-extension/src/extension.ts`
- `packages/exporter/src/index.ts`
- print CSS, marker badge CSS, Mermaid rendering, table rendering, or partial
  composition.
