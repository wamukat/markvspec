# CLI

<!-- markvspec-coverage:reference.page.cli -->

Use Node.js 22 or later and npm. Unless an example specifies a different folder, run the commands from your document folder. Replace the sample paths with your own file names.

| Task | Command | Output |
| --- | --- | --- |
| Check the version | [`--version`](#version) | CLI version |
| Check a specification | [`validate`](#validate) | Errors and warnings |
| Inspect requirements | [`diagnose input`](#diagnose-input) | Missing inputs |
| Evaluate sample input | [`evaluate`](#evaluation) | Decisions and requests as JSON |
| Share a specification | [`export html`](#export-html) or [`export pdf`](#export-pdf) | HTML or PDF |
| List files in scope | [`export document-list`](#export-document-list) | `document-list.md` |
| Review transitions and diagnostics | [`export project-summary`](#export-project-summary) | `project-summary.md` |

By default `validate` exits with code 0 when there are no errors. Add `--fail-on-warnings` to fail on warnings too. For example, a misspelled partial state that only produces a warning gives exit code 0 by default and 1 with the flag.

[Change output labels](#renderer-messages) · [PDF environment](#pdf-environment) · [Export from VS Code](../start/export.md)

## Syntax You Can Write

<!-- markvspec-coverage:external-input.cli-commands -->

### Version

```bash
npx @markvspec/cli@latest --version
npx @markvspec/cli@latest -v
```

These commands request the latest release. For the executable on your PATH use `markvspec --version` or `markvspec -v`. [Pin the release](../start/cli.md) to compare results. Run `markvspec` with no arguments to check usage. If `--format` is absent, omit it and use classic output.

If results differ from the extension or authoring skill, [check tool versions and recovery steps](../guide/migration.md).

### Validate

For a batch, put the specifications you want to check in `screens` and run the commands from its **parent directory**. Passing `screens` includes files directly inside it and in subdirectories.

```bash
npx @markvspec/cli@latest validate hello.vspec.md
npx @markvspec/cli@latest validate screens --fail-on-warnings
```

If no inputs match, `No MarkVSpec files matched the input.` gives exit code 1. A count of one in this case represents the failed input specification. No screen was checked.

Parse and validate source files, checking syntax gaps and reference problems. Use
`--fail-on-warnings` when CI should fail on warnings as well as errors.

To check [partial state mappings](../guide/partial-updates.md), validate the
host screen. If you change `idle: loaded` to `idle: ready` and the child has no
`ready` state, the warning `references missing partial state ready` points to
the mapping line in the host. Compare the value with the child's `## States`.
If the file is missing, check its path in `references.partials` first.

A diagnostic in a shared template points to the template file and line.
One `validate` run counts that finding once across all screens using the
definition. Check composition issues such as content for an undeclared slot
on each affected screen.

### Diagnose Input

```bash
npx @markvspec/cli@latest diagnose input requirements.md
```

Print an AI design input readiness report as JSON. Use this before asking AI to
create or revise MarkVSpec source from a planning document. The command exits
non-zero when the report is `high-risk`.
Try a [short requirements file](../start/cli.md#check-a-planning-document) and inspect `missingInformation` and `questions`.

With multiple paths, e.g. `diagnose input brief.md notes.md`, the JSON on standard output contains a `reports` array in input order. Exit status is 1 if any report is `high-risk`, otherwise 0.

### Choose an export format

HTML and PDF default to `--format classic`. For a screen specification, supply an explicit input and `--format handoff`. The result is `<base>.handoff.html` or `<base>.handoff.pdf`. Handoff PDF leaves no intermediate HTML. Handoff ignores nearby message files and rejects `--messages`.

With one starting screen you can repeat `--related <screen>` to include related screens. Give distinct screen files. Indexes, templates and partials are ineligible. Keep the [complete project example](https://github.com/wamukat/MarkVSpec/tree/main/examples/07-project-documents) together. Run from `07-project-documents`, where `screens`, `templates` and `partials` are siblings. The two screens depend on `templates/account-shell.vspec.md` and the dashboard also needs `partials/account-summary.partial.vspec.md`.

```bash
markvspec export html screens/account-dashboard.vspec.md --format handoff --related screens/account-settings.vspec.md --out review
```

With `--related`, success prints `Exported` in place of the output path. Open `review/account-dashboard.handoff.html`. Under **6 Transfers across screens**, check the two IDs. These screens declare no transfers. For navigation arrows, use a [project index](../guide/project-documents.md).

### Export HTML

```bash
npx @markvspec/cli@latest export html hello.vspec.md --out markvspec-html
npx @markvspec/cli@latest export html screens --out markvspec-html
```

Generate static HTML for preview and sharing.

See [project outputs](file-format.md#project-outputs) to check which exports include screen specifications and transition diagrams.
Each input produces one HTML file. Classic output lists diagnostics and output paths. If the exit code is 1, withhold the files even when the log says `Exported 1 HTML file(s).` Correct the errors and export to a fresh directory. Success returns 0.

Check the [diagnostics table](output.md#diagnostics) for the referenced file and line.

### Export PDF

```bash
npx @markvspec/cli@latest export pdf hello.vspec.md --out markvspec-pdf
npx @markvspec/cli@latest export pdf screens --out review-02
```

PDF export needs a Chrome-compatible browser.
The CLI reads saved files on disk and produces one PDF per input. Supply a project index to combine multiple screens into a single PDF. Classic output lists diagnostics and output paths. Even after writing the file, the command exits with 1 for errors and 0 otherwise.

Before sharing, check [links, image alternatives and page breaks](output.md#print).

Classic PDF leaves an intermediate `<base>.pdf-source.html` next to `<base>.pdf`. Reusing a directory leaves PDFs from earlier batches in place. Use a fresh directory for each run. Only after exit code 0, match the intended inputs to the output paths and [select the PDFs to share](../recipes/pdf-export.md).

### Export Document List

```bash
npx @markvspec/cli@latest export document-list account-project.vspec.project.md --out markvspec-docs
```

Generate `<out>/document-list.md` from one project index file. The input is a
`.vspec.project.md` file with `screens:` entries and optional `templates:`
entries. This command does not scan an arbitrary directory.

The document list includes:

- `Screen` rows for screens listed by the project file.
- `Template` rows for templates listed by the project file.
- `Partial` rows for partials reached through declared `references.partials`.

The output table columns are `No.`, `Kind`, `ID`, `Title`, `Summary`, `Route`,
`Last Updated`, `File`, and `Diagnostics`. `Diagnostics` is a count summary such
as `0 errors / 0 warnings`, not the full diagnostic text.

Use this export when reviewers need a compact screen/template/partial inventory.
Use project preview when they need to read project intent, notes, document lists,
and transition graph together. Long project lead / notes prose is intentionally
not copied into `document-list.md`.

See [`examples/07-project-documents/`](../../../examples/project/account-project.html)
for a project preview source that also produces a document-list inventory.
One index produces one `document-list.md`. Standard output lists diagnostics and output paths. Even after writing the file, the command exits with 1 for errors and 0 otherwise.

### Export Project Summary

```bash
npx @markvspec/cli@latest export project-summary . --out reports
npx @markvspec/cli@latest export project-summary screens --out reports
npx @markvspec/cli@latest export project-summary app.vspec.project.md --out reports
```

Use `project-summary` for a Markdown report of actions, transitions and diagnostics.
Project preview provides an interactive diagram in VS Code. `document-list` gives
a compact inventory of all document types from a project index.

Pass one directory, quoted glob, or project index. An explicit index preserves
screen selection and order. Discovery sorts matching `.vspec.md` paths, skips
project indexes, the nested output directory and folders named `.git`,
`node_modules`, `build`, `dist`, `out`, `output`, `coverage`, `_site`, `export` or
`exports`. Only `type: screen` files count as screens. Templates and referenced
partials appear separately.

The command writes `<out>/project-summary.md`. Screen rows include ID, title,
route, optional status, source path, summary or description, the last History
entry (date, author, version), actions and source diagnostic counts. The report
also lists internal, external and missing targets and project diagnostics.
See [Project Documents](../guide/project-documents.md) for URL matching rules.

The `Screen diagnostics` column counts only findings from parsing each screen
on its own. Check the report's `Diagnostics` section for checks that require
other documents. The `idle: ready` warning above points to the host file and
mapping line. A finding on a shared template definition appears once across
all screens using it. A missing partial file produces a reference error.

Duplicate screen IDs and parse errors fail the command after writing the report.
Duplicate routes generate warnings. Add `--fail-on-warnings` to fail on them too.
The report is written to `project-summary.md`. Standard output lists diagnostics and output paths. Even after writing the file, the command exits with 1 for errors and 0 otherwise. Warnings alone also return 1 with `--fail-on-warnings`.

If Transitions shows an unexpected destination, check [screen ID and URL matching](actions.md#navigation) and look for ambiguous routes in Diagnostics.

<div id="small-example"></div>

## Validate and export one screen or list project documents

Save [Hello Screen](../start/index.md#hello-source) as `hello.vspec.md` and run from its directory in Bash. The second command runs only after successful validation.

```bash
npx @markvspec/cli@latest validate hello.vspec.md --fail-on-warnings &&
npx @markvspec/cli@latest export html hello.vspec.md --out markvspec-html
```

For a separate inventory, run [Export Document List](#export-document-list) from the complete project folder with the index and its references in place.

## Inputs And Outputs

<!-- markvspec-coverage:external-input.cli-options -->

`evaluate` and `diagnose input` print JSON to standard output. All export commands require `--out <dir>` (short form `-o <dir>`). For example, `export html hello.vspec.md -o out` writes `out/hello.html`.

Suppose you have `screens/main.vspec.md` and `screens/mobile/form.vspec.md`. The input determines which files each command processes.

| Input | `validate`, `export html`, `export pdf` | `export project-summary` |
| --- | --- | --- |
| `screens` | Both | Both |
| `"screens/*.vspec.md"` | Only main at the top level | Only main at the top level |
| `"screens/**/*.vspec.md"` | Only form in the subdirectory | Both |

With the last pattern, validation and export can succeed even when they skip top-level files. Pass the directory name to include both levels. [Project summaries](#export-project-summary) have additional exclusions.

- Add `--messages markvspec.messages.yml` only if you have a dictionary for custom output labels.
- `validate`, `export html`, and `export pdf` accept multiple files, directories and quoted globs in classic mode. A combined run can succeed even if one pattern matches nothing. Check required patterns separately and compare counts.
- For validation and classic output, if no input is passed, the CLI scans the current directory for `.vspec.md` and `.vspec.project.md` files. Specify a file, directory, or pattern in scripts.
- Directory and glob expansion skips `.git` and `node_modules`.
- `export html` writes `<base>.html`; `export pdf` writes `<base>.pdf`.
- `login.vspec.md` exports as `login.html` / `login.pdf`.
- `admin.vspec.project.md` exports as `admin.project.html` / `admin.project.pdf`.
- `vspec.project.md` exports as `vspec.project.html` / `vspec.project.pdf`.
- If two inputs would write the same output name, export fails instead of overwriting one file with another.

<div id="evaluation"></div>

## Evaluate screen conditions and values as JSON

[Try changing a receipt value](../start/cli.md#evaluate-a-decision) to see where each JSON key goes.

`evaluate <screen> [snapshot.json]` reads one screen and prints JSON to standard output. Omitting the snapshot supplies `{}`. An evaluation with `status: invalid` exits with 1. Other results, including `unknown` for insufficient information, exit with 0. With [Listing](../../../examples/showcase/listing.html), `{}` leaves the query unknown, `{"query":""}` selects page 1 by default and `{"query":"page="}` is invalid.

| Snapshot input | Output to inspect |
| --- | --- |
| [Entry point](actions.md#entry-points) `point` and `query` | Received values in `input`. Initial `branch` and `discarded` affect `initialization` |
| `model`, `state`, `phase`, `rule` | [Decisions](rules.md) in `results`, `visibility` and `validations` |
| `view` and [element](elements.md) `edits` | Values and reasons for unknowns in `display` |
| `elements` and repeated `rows` | Outgoing data in `requests` |
| [Transfer](actions.md#case-specific-handoff) `transferCase` and `handoffs` | Applied changes and remaining values in `transfer` |

`markvspec evaluate screen.vspec.md snapshot.json` accepts JSON such as `{"query":"page=00&sortJoken=1"}`. Omitted query means unknown, empty query means no keys. The default point is GET route. Evaluation performs no network requests.

### Compare an edited field with its original value

Save [decisions.vspec.md](https://raw.githubusercontent.com/wamukat/markvspec/v0.9.5/examples/08-contracts/decisions.vspec.md) and save this JSON beside it as `name.json`. Use strings for edits.

```json
{
  "model": {"profile": {"name": "Alice", "caption": "Name"}},
  "edits": {"E-Name": ""}
}
```

Run `npx @markvspec/cli@0.9.5 evaluate decisions.vspec.md name.json` there. In `display`, find `id` equal to `E-Name` and `property` equal to `value`. The expression still yields `result.value` of `Alice`. Its neighboring `edit` holds the empty string. Remove the `edits` line and the preceding comma, save and run again. The `edit` key should now be absent.

<div id="evaluate-a-receipt-in-090"></div>

<div id="evaluate-the-instructions-on-a-receipt"></div>

### Check which notice appears for a given receipt input

Check which instructions appear on the receipt after the enrollment and review screens pass their data to it.

Create a `receipt` folder in your working folder. Save these four files inside it, keeping their names.

- **Screen specifications** — [enroll.vspec.md](https://raw.githubusercontent.com/wamukat/markvspec/v0.9.0/examples/08-contracts/enroll.vspec.md), [review.vspec.md](https://raw.githubusercontent.com/wamukat/markvspec/v0.9.0/examples/08-contracts/review.vspec.md), [receipt.vspec.md](https://raw.githubusercontent.com/wamukat/markvspec/v0.9.0/examples/08-contracts/receipt.vspec.md). Validation checks handoffs across all three screens.
- **Input** — [receipt-email.json](https://raw.githubusercontent.com/wamukat/markvspec/v0.9.0/examples/08-contracts/receipt-email.json) supplies the values for the receipt.

Open a terminal in your working folder. The first command checks all three screens. The second evaluates the receipt with the sample input. Both use the same CLI version as the example.

```sh
npx @markvspec/cli@0.9.0 validate "receipt/*.vspec.md" --fail-on-warnings
npx @markvspec/cli@0.9.0 evaluate receipt/receipt.vspec.md receipt/receipt-email.json
```

The `first` case in [Receipt](../../../examples/showcase/receipt.html) receives an explicit `null` number. Expect `email` in `results.notice.value`, `true` in `results.showError.value` and an empty `transfer.handoffs` after consumption. Delete the `number` key in a copy of the JSON and evaluate that copy. The missing required input produces `invalid`.

## Renderer Messages

<!-- markvspec-coverage:external-input.renderer-message-resolution -->

Set the language with `locale` in [front matter](configuration.md#front-matter). Use `--messages <path>` to override classic HTML and PDF labels. Check the selected file on the `messages:` line in standard output. For missing labels see [lookup order and supported keys](configuration.md#renderer-message-files).

## PDF Environment

Install a [supported browser](configuration.md#pdf-export-environment) for headless export, including on CI. Run the [single-screen PDF example](#export-pdf), check for exit code 0 and open `markvspec-pdf/hello.pdf`.

## Notes

- The CLI does not require JSON as the authoring source. Input is `.vspec.md` or `.vspec.project.md`.
- In CI, run `validate` first and export only sources that pass validation.
- `export document-list` accepts exactly one project index file and writes `<out>/document-list.md`.
- When the VS Code extension can export HTML/PDF, extension export is usually simpler for individual work.


## Related Pages

- [HTML and PDF contents](output.md)
- [Configuration](configuration.md)
- [File Format](./file-format.md)
- [Sections](./sections.md)
- [Limitations](./limitations.md)
- [Hello Screen](../../../examples/showcase/hello-screen.html)
