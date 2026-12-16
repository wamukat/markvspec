# MarkVSpec 0.8.0 draft release notes

Local verification on 2026-12-17 at `dd474b0195e66aa958ecef4db3c68ef644ed8511`. Root, core, document-renderer, exporter, CLI, VS Code extension and docs-site all report 0.8.0. No tag or publication.

## Changes since 0.7.1

- Preview and export reflect shared Template, Slot and Partial placement and state mappings. Ancestor conditions, unevaluated conditions, field errors and print wrapping are clearer.
- Project summaries, route resolution, diagnostic locations and deduplication have improved. Short English and Japanese inputs now retain more confirmed operations and API evidence. Check free text against the original requirements.
- Added authoring skill and example audits. See the [migration guide](../guide/migration.md) for legacy Actions. Update the skill separately.

## Artifact checks

macOS, Node 22.22.2, npm 12.2.1 and VS Code 1.147.0. Built with npm pack and package:vsix after npm ci. SHA-256 values identify the local artifacts tested.

| Artifact | SHA-256 |
| --- | --- |
| markvspec-cli-0.8.0.tgz | 5880268c8dd0157c8f2a71b6677ae1b61e87846bfb736f6ed6f7ce2e203d8380 |
| markvspec-0.8.0.vsix | 64160a07ccc27e753af250cd83160622130c3392c2fff5b9c4c5d9ea726f221e |

- Both a fresh npm project and an upgrade from [npm 0.7.1](https://registry.npmjs.org/@markvspec/cli/-/cli-0.7.1.tgz) reported CLI 0.8.0. Config and input hashes were preserved and the custom heading appeared. Strict validation gave no warnings on valid input and exit 1 at line one for missing id.
- Separate user-data-dir and extensions-dir pairs for a fresh VSIX and an upgrade from [GitHub 0.7.1](https://github.com/wamukat/MarkVSpec/releases/download/v0.7.1/markvspec-0.7.1.vsix) verified wamukat.markvspec@0.8.0, five commands, preview tab, clean input and diagnostics for missing type and an undefined element. Upgrade preserved settings.json and effective word wrap on and tab size 3. After an initial 45-second timeout, both runs used startup activation for the test driver and a 130-second limit.
- On examples/02-states/async-loading.vspec.md, both installation paths showed idle, Refresh disabled only while fetching, two loaded rows and mutually exclusive empty and error states in CLI and extension rendering. Text in both 15-page CLI PDFs matched. Verified activation in VS Code. Separately rendered preview and standalone HTML from the packaged extension with a simulated VS Code API. Printing the latter via the candidate PDF exporter produced 17 pages including a diagram on page 3. Live visual inspection and export through the save dialog remain untested.

## Decision

Standalone CLI HTML and PDF display diagram source. This also happened on the previous version. Adding mermaid@11.15.0 to the same npm project restored the diagram on PDF page 3. The extension includes the rendering asset. Hold combined distribution until the CLI dependency or bundling strategy is settled and tested on a clean install.

### Release checks and remaining work

The first `npm run check:release` failed in a PDF test when Chrome timed out during shutdown. The second run exited zero after 613 tests, authoring checks, docs and site checks, strict validation and HTML for 33 examples and the README check. Default print checks tolerate PDF errors and stopped exporting on the first example. Requiring PDF output with `MARKVSPEC_REQUIRE_PDF=1 bash scripts/markvspec-print-regression.sh <output-dir>` exited 1 after Chrome reported a teardown timeout after writing the second file, responsive-profile.

VSIX installation and upgrade passed. Hold distribution including the extension pending a reliable batch PDF run. Full PDF coverage, other operating systems, published artifact checks, release workflows and tagging were not performed. Retest any revised candidate with fresh artifacts.

Separate CLI retries of the six smoke examples returned exit zero for five and exit one for responsive-profile. All six PDFs opened with pdfinfo, with 5, 6, 18, 18, 17 and 11 pages in smoke order. File existence alone does not constitute a pass.

The last page of hello-screen, account-dashboard and profile-page-with-template had no extractable text and appeared blank in raster previews. Recheck pagination before release.
