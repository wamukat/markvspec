# Release Checklist

This document defines the verification gate for the MarkVSpec `0.10.0` release.
Publish `wamukat.markvspec` to VS Code Marketplace and `@markvspec/cli` to npm.

## Release Scope

- Parse one `.vspec.md` screen file.
- Validate IDs, references, duplicate markers, layout viewport coverage, and
  action structure.
- Render a low-fidelity wireframe and generated design document.
- Render State Views and Mermaid state-flow diagrams.
- Provide VS Code live preview, syntax highlighting, diagnostics, and marker
  toggles.
- Support responsive layout sections through `## Layout: <viewport>`.
- Package the VS Code extension as a VSIX for Marketplace publishing and local
  installation.
- Package and publish the CLI as the npm package `@markvspec/cli`.
- Export the active MarkVSpec design document to standalone static HTML.
- Export the active MarkVSpec design document to PDF through an installed
  Chrome/Chromium-compatible browser.

## Phase 4 Representative Examples

Use these examples for pre-release visual checks in VS Code preview, standalone
HTML export, and PDF export:

- `examples/01-basics/hello-screen.vspec.md`: minimum metadata and one-screen basics.
- `examples/04-real-world-screens/login-basic.vspec.md`: form layout, Form Groups, validation feedback scenarios, and authentication progress.
- `examples/02-states/scenario-samples.vspec.md`: Element samples, scenario sample overrides, and explicit empty rows.
- `examples/02-states/responsive-profile.vspec.md`: mobile / desktop responsive layout and state-specific rendering.
- `examples/03-actions/event-triggers.vspec.md`: non-click element events and lifecycle triggers.
- `examples/03-actions/form-submit-flow.vspec.md`: action flow with validation, server call, display effects, and navigation.
- `examples/03-actions/parallel-initial-load.vspec.md`: parallel server call and Resolve action flow.
- `examples/03-actions/single-field-validation.vspec.md`: focused single-field validation behavior.
- `examples/03-actions/toast-feedback.vspec.md`: non-modal Toast display and background feedback.
- `examples/04-real-world-screens/notice-detail.vspec.md`: Display Content Spec wording, data sources, format, value, and params.
- `examples/04-real-world-screens/profile-edit-rich.vspec.md`: extended form, media, list, and dialog element types.
- `examples/04-real-world-screens/search-list.vspec.md`: practical search, filters, pagination, and table sample rows.
- `examples/05-reuse/template-shell.vspec.md`: template shell, slots, and reusable structure.
- `examples/05-reuse/profile-page-with-template.vspec.md`: template composition, route params, partial host metadata, and `display.partial` refresh.
- `examples/05-reuse/profile-summary.partial.vspec.md`: partial route and partial-local states.
- `examples/06-structured-sections/history-and-errors.vspec.md`: Error Codes, History Fields, and History.

## Pre-Acceptance Quality Gate

Before accepting a normal implementation ticket, run the checks that match the
change, in this order:

1. Worktree sanity: run `git status --short` and confirm there are no unexpected
   changes.
2. Whitespace check: run `git diff --check`.
3. Unit / integration tests: run `npm test`.
4. Example preview audit: run `npm run audit:examples`.
5. Generated grammar/reference docs: run `npm run check:generated-docs`.
6. Docs site: run `npm run check:docs-site`.
   This is also the static GitHub Pages deploy gate for dynamic-first showcase:
   it verifies `_site` dynamic runtime assets, public `.vspec.md` source assets,
   dependency manifests, absence of per-example generated HTML preview
   artifacts, security boundary checks, and dynamic generated-document smoke
   checks before Pages upload.
7. Examples HTML export: run `npm run build -w @markvspec/cli`, then
   `node packages/cli/dist/index.js export html "examples/**/*.vspec.md" --out .work/release-html`
   and open representative HTML files in a browser.
8. For routine releases, `npm run check:release` includes the smoke print
   regression: all examples are validated and exported to HTML, while PDF export
   covers the representative smoke set. For print or PDF-affecting changes, run
   `MARKVSPEC_REQUIRE_PDF=1 npm run check:print-regression:full`. Require a Chrome-compatible browser and Poppler pdfinfo and pdftoppm. Hold distribution if PDF generation or verification fails.
9. For README, DSL, example, or release metadata changes, also run
   `npm run check:readme-release`.
10. For browser-runtime showcase changes, run `npm run check:showcase-browser`
    in an environment with Chrome/Chromium. The Pages deploy workflow does not
    run this browser regression; it is a release or browser-runtime acceptance
    check for actual dynamic DOM rendering and forced runtime failure UI.

`npm run check:release` is the aggregate gate for the release environment. This
repository does not add `npm run verify` at this point because `check:release`
already groups the automatable release checks, while visual inspection of HTML and PDF
and Kanbalone review steps cannot be safely completed by a
single npm script.

For large changes, concurrent-agent work, or acceptance-lane review, verify in a
separate worktree instead of the main workspace:

```bash
git worktree add .work/release-check <branch-or-sha>
cd .work/release-check
npm install
git diff --check
npm test
npm run check:generated-docs
npm run audit:examples
npm run check:docs-site
MARKVSPEC_REQUIRE_PDF=1 npm run check:print-regression
# For print/PDF-affecting changes:
MARKVSPEC_REQUIRE_PDF=1 npm run check:print-regression:full
```

When using a worktree, record the target commit / branch, commands run, generated
HTML/PDF artifact paths, and visually inspected representative examples in the
Kanbalone comment.

Kanbalone tickets require independent sub-agent review after implementation.
Under the current ticket workflow, reviewed work moves to the `acceptance` lane
with `isResolved: false`; the user verifies the result before resolving it.

## Release Checklist

- [ ] In both languages, check correct and incorrect proposals, repeated exports and failed runs, and searches by goal and feature name. Record observations and probes.py results with the release evidence.

- [ ] Before tagging, follow the [editorial policy](./documentation-editorial-policy.md). Review changes since the previous release and versioned headings. Record reading order, language parity, contents and example link checks, and reasons for retained versions in the release verification record.
- [ ] Verify before-and-after scores and independent reviews for changed user documentation in both languages. Check that all required tasks pass and no essential content or review findings remain unaccounted for.

- [ ] `npm install` completes from a clean checkout.
- [ ] `git diff --check` passes.
- [ ] `npm run typecheck` passes.
- [ ] `npm test` passes.
- [ ] `npm run build` passes.
- [ ] `npm run check:generated-docs` passes.
- [ ] `npm run audit:examples` passes.
- [ ] `npm run check:docs-site` passes.
- [ ] The Pages deploy gate is covered by `npm run check:docs-site`: `_site`
  contains the dynamic runtime, public source assets, dependency manifests,
  dynamic-first showcase config, security boundary checks, dynamic
  generated-document smoke checks, and no per-example generated HTML preview
  artifacts.
- [ ] For browser-runtime showcase changes, `npm run check:showcase-browser`
  passes, or the release notes explain why browser regression was skipped.
- [ ] `node packages/cli/dist/index.js export html "examples/**/*.vspec.md" --out .work/release-html`
  exports examples HTML, and representative examples have been opened in a browser.
- [ ] `MARKVSPEC_REQUIRE_PDF=1 npm run check:print-regression` passes as the release smoke print gate.
- [ ] For print/PDF-affecting changes, `MARKVSPEC_REQUIRE_PDF=1 npm run check:print-regression:full`
  passes.
- [ ] `npm run check:readme-release` passes.
- [ ] `npm run check:release` passes in the release environment.
- [ ] GitHub Actions used by `release.yml` and `pages.yml` target Node.js 24
  action runtimes, or the release notes record why no update is needed.
- [ ] Root, core, document-renderer, exporter, CLI, and VS Code extension package
  versions match the intended release version.
- [ ] VS Code Marketplace extension ID is confirmed as `wamukat.markvspec`.
  If any previous ID has already been published, the release owner has a
  deprecation, unpublish, or migration plan before publishing this package.
- [ ] Package metadata and the VSIX packaging script produce a
  `dist/markvspec-0.10.0.vsix` artifact for this release.
- [ ] `npm run package:vsix -w packages/vscode-extension` creates the expected
  `dist/markvspec-<version>.vsix` artifact.
- [ ] `npm run smoke:vscode-vsix` installs the generated VSIX into a clean
  VS Code profile, activates the packaged extension, verifies command
  registration, opens preview, and confirms diagnostics are published.
- [ ] `@markvspec/cli` package metadata, `bin.markvspec`, `files`, repository,
  homepage, bugs, and `publishConfig.access=public` are suitable for publishing.
- [ ] After building, run `node scripts/check-cli-mermaid.mjs` for isolated fresh installation and upgrade from 0.8.0. Check the async-loading SVG and PDF.
- [ ] `npm pack --dry-run -w @markvspec/cli` limits published content to
  `dist/**` and package metadata.
- [ ] CLI package content does not include `.work`, test fixtures, unnecessary
  source files, or old `MarkMock` / `markmock` names.
- [ ] The packed CLI passes smoke tests for `markvspec validate`,
  `markvspec export html`, and `markvspec export pdf` against representative
  examples.
- [ ] Git tag name and package version are consistent before tagging.
- [ ] The npm registry `@markvspec` scope, 2FA, `access public`, and npm token or
  login state are ready.
- [ ] The generated VSIX installs into VS Code.
- [ ] `examples/04-real-world-screens/login-basic.vspec.md` opens as a MarkVSpec document.
- [ ] Preview opens from the editor title action.
- [ ] Preview opens from the Explorer context menu.
- [ ] Preview updates when switching between MarkVSpec files.
- [ ] Diagnostics appear in VS Code Problems for malformed MarkVSpec input.
- [ ] The login sample renders all viewport/state design-document sections.
- [ ] State Flow renders as a Mermaid diagram.
- [ ] `MarkVSpec: Export Static HTML` writes a standalone HTML file that opens
  outside the VS Code webview.
- [ ] `MarkVSpec: Export PDF` writes a PDF when a compatible browser is
  installed.
- [ ] README and docs links are current in both English and Japanese.
- [ ] Verify the login preview in `assets/MarkVSpec.gif` for both READMEs and the Hello Screen capture in `docs/assets/start/vscode-preview-clean.png` for Start.
- [ ] After npm publish, `npx @markvspec/cli@latest validate ...` and
  `npx @markvspec/cli@latest export html ...` work with the published package.
- [ ] Kanbalone ticket process is followed: implementation, verification,
  independent review, Kanbalone review/verification summary comment, then move to
  `acceptance` with `isResolved: false` for user verification.

## Manual CLI npm Package Smoke Steps

### npm Workspace Package Dependency Policy

Only `@markvspec/cli` goes to npm for 0.10.0. The CLI bundles core, document-renderer and exporter. Mermaid is a runtime dependency. Test a clean tarball installation and an upgrade from 0.8.0 outside the repository. Verify diagrams in HTML and PDF for both.

Pushing `v0.10.0` or manually dispatching Release publishes to npm, Marketplace and GitHub Releases in that order after checks. A push to main updates Pages separately. Check both migration guides and the example showcase before announcing the release.

1. Run `npm run build -w @markvspec/cli`.
2. Run `npm pack --dry-run -w @markvspec/cli` and inspect the package contents.
3. Create a tarball in a temporary directory with
   `npm pack -w @markvspec/cli --pack-destination <dir>`.
4. Run `tar -tf <dir>/markvspec-cli-<version>.tgz` and confirm it does not
   include `.work`, test fixtures, unnecessary source files, or old `MarkMock` /
   `markmock` names.
5. Install the tarball into a separate temporary directory and invoke it from
   the repository root as `<tmp>/node_modules/.bin/markvspec`.
6. Run `<tmp>/node_modules/.bin/markvspec validate examples/04-real-world-screens/login-basic.vspec.md`.
7. Run `<tmp>/node_modules/.bin/markvspec export html examples/04-real-world-screens/login-basic.vspec.md --out <dir>`.
8. In an environment with a compatible PDF browser, run
   `<tmp>/node_modules/.bin/markvspec export pdf examples/04-real-world-screens/login-basic.vspec.md --out <dir>`.
9. After the VSIX smoke test and version checks, publish through `release.yml`.
   Both npm and Marketplace use GitHub Actions OIDC. Before pushing the next
   tag, check the [npm trusted publisher](https://docs.npmjs.com/trusted-publishers/)
   for `@markvspec/cli`. Set owner `wamukat`, repository `markvspec`, workflow
   `release.yml`, leave Environment empty and allow `npm publish`. Create a new
   configuration only when ready to publish within two days. Verify the same
   repository and workflow in Marketplace under publisher `wamukat`.
   If npm succeeded and Marketplace failed, run Release manually from `main`
   with the original tag. An existing npm tarball must match byte for byte.
10. After publishing, run
    `npx @markvspec/cli@latest validate examples/04-real-world-screens/login-basic.vspec.md`
    to confirm the registry package works.

## Manual VS Code Smoke Steps

1. Build and package the extension.
2. Run `npm run smoke:vscode-vsix` to verify the packaged VSIX in a clean
   profile and extensions directory.
3. Install the generated VSIX into VS Code.
4. Open this repository in VS Code.
5. Open `examples/04-real-world-screens/login-basic.vspec.md`.
6. Open preview from the editor title action.
7. Confirm the toolbar shows the source file path.
8. Toggle Layout, Element, and Action markers.
9. Switch viewport filters between `All`, `mobile`, and `desktop`.
10. Open another `.vspec.md` example and confirm the preview target changes.
11. Temporarily introduce a broken reference and confirm VS Code Problems
    reports a MarkVSpec diagnostic.
12. Run `MarkVSpec: Export Static HTML`, open the generated file in a browser,
    and confirm the design document and State Flow are readable.
13. Run `MarkVSpec: Export PDF` and confirm the PDF includes all viewport/state
    sections and a readable State Flow.

The automated VSIX smoke writes logs under `.work/vscode-vsix-smoke/`. It uses
the generated `dist/markvspec-<version>.vsix`; set `MARKVSPEC_VSIX_PATH` to test
a different artifact.

## Updating The README Preview Screenshot

Use `assets/MarkVSpec.gif` for the login walkthrough in both READMEs. For Start, capture the actual VS Code window with `hello.vspec.md` on the left and its preview on the right. Save it to `docs/assets/start/vscode-preview-clean.png`. Inspect both assets and match the source, toolbar and wireframe to the surrounding text.

For a direct Extension Development Host smoke run, build the extension first and
then use:

```bash
npm run build -w packages/vscode-extension
npm run smoke:vscode-devhost
```

This starts VS Code with an isolated profile, an empty extensions directory,
`--skip-welcome`, and `--disable-workspace-trust`. After the smoke run, close the
Extension Development Host window normally. Avoid `pkill` / `kill`; VS Code logs
that as `crashed with code 15`, which is easy to confuse with a real extension
host crash.

## Known Limitations

- PDF export requires an installed Chrome, Edge, Brave, or Chromium browser.
  When none is available, export static HTML and print from a browser.
- MarkVSpec is single-screen-first. Cross-file screen indexes and project-wide
  transition graphs are supported through project index documents.
- Componentization is intentionally out of scope for the authoring format.
  Implementation components may be derived later.
- The renderer is low-fidelity by design and is not a design-system renderer.
- PDF quality depends on the installed browser's print engine, especially for
  very large wireframes or state-flow diagrams.
- Mermaid rendering in preview and static HTML export depends on the bundled
  Mermaid asset. If rendering fails, the design document keeps readable Mermaid
  source as fallback.
- Formatter, snippets, document symbols, and quick fixes are included in the VS
  Code extension.

Set `MARKVSPEC_PDF_BROWSER` to the absolute path of Chrome Headless Shell for repeatable release checks independent of desktop Chrome shutdown. An unusable explicit browser fails the check.
