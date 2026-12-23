# PDF Export

<div id="when-to-use"></div>

<div id="target-result"></div>

## Choose a format for your review

- To check the layout and text, [prepare a classic PDF](#prepare-a-classic-pdf-for-distribution). This is the default.
- To trace a field error to its cause, [export a handoff PDF or HTML file](#prepare-a-handoff-pdf-or-html-file-for-distribution). Already have one? [Trace a failure from the wireframe](#trace-a-failure-in-a-handoff-you-received).

<div id="prepare-a-pdf-for-distribution"></div>

## Prepare a classic PDF for distribution

Save the [first screen](../start/index.md#hello-source) as `hello.vspec.md`. Install Chrome, Edge, Brave or Chromium for PDF generation.

1. Choose [VS Code](#export-from-vs-code) for a single screen or the [CLI](#export-from-the-cli) for repeatable exports.
2. Export HTML and PDF from the same saved source. Run the CLI examples from the folder containing the file.
3. Compare the heading and button in `hello.html` and `hello.pdf`. For screens with several states, check the right edge of tables and both sides of page breaks for clipped text.

**Only when comparing VS Code with CLI output**, save the specification, referenced files and dictionary first. Match the locale, accessible resources, browser version and fonts. VS Code includes unsaved edits. The CLI reads the saved files.

### Export From VS Code

1. Open `hello.vspec.md` in VS Code with the MarkVSpec extension. Check that `markvspec.exportFormat` is `classic`.
2. Run `MarkVSpec: Open Preview` and check the preview.
3. Run `MarkVSpec: Export Static HTML` and `MarkVSpec: Export PDF` from the Command Palette and save both files.
4. Open the generated HTML / PDF and verify that the screen title, states, wireframe, and messages are readable.

Exporting from VS Code keeps preview and export close together. Prefer this path when sharing one screen from your local workspace.

### Export From The CLI

For CLI export, install Node.js 22 or later and npm in addition to a supported browser. npm includes `npx`.

For your own screen, replace `hello.vspec.md` with the path to your file.

```bash
npx @markvspec/cli@latest export html hello.vspec.md --out markvspec-html
npx @markvspec/cli@latest export pdf hello.vspec.md --out markvspec-pdf
```

The CLI is useful when you need to:

- verify your `.vspec.md` files in CI;
- generate multiple review HTML files;
- create PDF release artifacts;
- export without using local preview.

For a batch, put the specifications to export in `screens` and run these commands from its parent directory. Validation covers the top level and subdirectories. Stop before exporting if you see any warnings or errors.

```bash
npx @markvspec/cli@latest validate screens --fail-on-warnings
```

Continue only on exit code 0. If validation fails, fix each reported file and rerun the check before starting the export.

```bash
npx @markvspec/cli@latest export pdf screens --out review-02
```

<div id="choose-the-pdfs-to-share"></div>

### Select the PDFs from a CLI batch

1. Choose a new output directory for each run. Keep the previous `hello.pdf` and write this batch to `review-02`.
2. Stop distribution if the exit code is nonzero. A failed run can leave old PDFs or incomplete files in place.
3. Match each intended input to the paths printed in the terminal. For `screens/main.vspec.md` and `screens/mobile/form.vspec.md`, expect `review-02/main.pdf` and `review-02/form.pdf`. A matching count can hide a missing screen. Open each PDF and check its contents.

The CLI also writes intermediate `.pdf-source.html` files alongside the PDFs. Share only the PDFs you checked. Sending the whole directory could include intermediate files or previous exports.

Use `--messages <path>` when exported labels need a custom message file. See
[CLI Reference](../reference/cli.md) for `diagnose input`, input patterns,
message files, output names, and PDF browser details.

### Match the source and environment before distribution

Check [links, images and page breaks](../reference/output.md#print). Compare printed relative paths with the source. If an image appears as alternative text and a path, check that the file is accessible from the source. If a diagram is missing, trace the source and destination in the [transition table](../reference/output.md#transitions). For a form, [compare the actual error location in Login](../reference/output.md#views) as well. In `idle-validation-error`, look for “Enter both email and password.” above Email. Trace the target to `L-MessageArea` in the invalid branch.

<div id="verify"></div>

### Check the classic PDF against the Hello Screen

In the PDF contents, follow **State Views → mobile → idle**. In this example, the “Hello MarkVSpec” heading, the end of the paragraph (“useful preview.”) and the “Continue” button all fit on one page. Page numbers may vary.

![One PDF page showing the entire Hello Screen wireframe below the transition details](../../assets/walkthrough/hello-pdf-en.png)

Open the same view in `hello.html`. Compare both files with the saved source. If “Continue” has changed to “Next”, [rebuild both from the revised file](./index.md#check-one-label-in-all-three-views). Ask the recipient to confirm the new wording and check that the button still fits on the page. For automated exports, record the command, output directory and browser version alongside the source revision.

<div id="common-pitfalls"></div>

### Avoid common classic export problems

- Checking only PDF makes layout issues harder to debug. Verify HTML export first.
- Do not edit source and export artifacts separately. Change `.vspec.md`, then export again.
- PDF export needs Chrome, Edge, Brave, or Chromium. Prepare the browser dependency in CI.
- Two files named `login.vspec.md` in different folders would both produce `login.pdf`, so the batch fails. Export each input file separately to a different directory.

<div id="export-a-screen-specification"></div>

## Prepare a handoff PDF or HTML file for distribution

Use `handoff` when reviewers need to tell a missing email address from one already registered. Save the [Form Submit Flow source](https://github.com/wamukat/MarkVSpec/blob/main/examples/03-actions/form-submit-flow.vspec.md) as `form-submit-flow.vspec.md`. For PDF, install Chrome or another supported browser. If your screen references other files, open their common parent folder in VS Code or your terminal.

Check that your tool supports this format. Look for `--format classic|handoff` in the usage text from `npx @markvspec/cli` with no arguments, or for `handoff` in the extension setting below. If unavailable, use the default instructions above.

### Export a handoff from VS Code

Search Settings for `markvspec.exportFormat` and choose `handoff`. Open the source and run **MarkVSpec: Export Static HTML** or **MarkVSpec: Export PDF** from the Command Palette. If prompted to include unsaved changes, review the files listed. To share the saved version, cancel and reconcile the edits first. The suggested location is beside the source. Choose a fresh destination. Switch the setting back to `classic` to restore the default.

### Export a handoff from the CLI

Install Node.js 22 or later and npm. For the standalone form, run either command below in the folder containing the saved file. For a screen that uses sibling folders, [start in their common parent](#export-a-handoff-that-references-other-folders). Omit `--format` or use `--format classic` to return to the default. Custom dictionaries via `--messages` require `classic`.

```bash
npx @markvspec/cli export html form-submit-flow.vspec.md --format handoff --out review-1
npx @markvspec/cli export pdf form-submit-flow.vspec.md --format handoff --out review-1
```

### Export a handoff that references other folders

A handoff can only use files inside the directory where you run the CLI. In the [Account Dashboard example](https://github.com/wamukat/MarkVSpec/tree/main/examples/07-project-documents), validating `account-dashboard.vspec.md` from `screens` succeeds, but handoff export reports `Reference must be relative and within the supplied source set.` Both `../templates` and `../partials` fall outside that directory.

Open a terminal in `07-project-documents`, the parent of all three folders. Keep the references in the source intact. Give the CLI the path from this directory to the screen.

```bash
npx @markvspec/cli validate screens/account-dashboard.vspec.md --fail-on-warnings
```

If there are no errors or warnings, export from the same directory to a fresh destination.

```bash
npx @markvspec/cli export pdf screens/account-dashboard.vspec.md --format handoff --out review-2
```

On success, open `review-2/account-dashboard.handoff.pdf` under `07-project-documents`. Check `SCR-ACCOUNT-DASHBOARD`, “Acme Workspace” in `idle`, and **5 Diagnostics** at the end. If export fails, withhold any previous PDF, correct the problem and retry in a new directory.

### Check the revision and diagnostics before sharing

1. Check the input and output paths printed by the CLI or the output path shown in the VS Code completion notice. An old file can survive a failed export. Correct the source at the reported line and retry in a new directory.
2. For the form, open this run’s `form-submit-flow.handoff.html` or `form-submit-flow.handoff.pdf`. Check the screen ID `SCR-FORM-SUBMIT-FLOW` and any text you changed. Warnings can still produce a file, so check **5 Diagnostics** at the end. Add `--fail-on-warnings` to either command to stop on warnings.
3. For this example, share just the verified HTML or PDF. A handoff PDF leaves no intermediate HTML. For your own screen, check that recipients may see the source filenames and sample values. Include any separate reference material they need.

<div id="trace-a-failure-from-the-wireframe"></div>

## Trace a failure in a handoff you received

In the Form Submit Flow screen specification, follow links in HTML or page references in PDF.

1. In **2 Views and controls**, open the `idle-duplicate-email` example under `idle`. Above the wireframe, **Origin** shows that the screen was waiting for a response in `submitting`. Follow **Branch**.
2. In **3 Actions and cases**, find `409 duplicate email` in P1 of `A-HandleSubmitResponse`. The screen returns to `idle` and displays the message at `E-EmailInput.error`. Compare `R-EmailMustBeUnique` in **4 Definitions** with the wireframe. The original reads “This email address is already registered.”
3. The `idle-validation-error` example uses the same field for a missing email. Here the `invalid` case in P1 of `A-SubmitRequest` displays the validation message from `V-SubmitRequest` and stops before submission.

A wireframe shows an example. This screen alone cannot tell you whether an unevaluated condition holds at runtime or what appears on `SCR-THANK-YOU` after success. Ask the author for the values used to evaluate the condition and the destination screen’s specification.

## Find examples and reference material

### Related Example

These examples show the source and the browser preview. Save the source and export a PDF to check page breaks.

- [Hello Screen](../../../examples/showcase/hello-screen.html): A minimal screen.
- [Login](../../../examples/showcase/login-basic.html): A screen with form and action behavior.
- [Async Fetching](../../../examples/showcase/async-loading.html): A screen with multiple states.

### Related Reference

- [Export Start](../start/export.md)
- [CLI Reference](../reference/cli.md)
- [File Format Reference](../reference/file-format.md)
- [Limitations Reference](../reference/limitations.md)
