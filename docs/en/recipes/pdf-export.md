# PDF Export

<div id="when-to-use"></div>

<div id="target-result"></div>

## Prepare a PDF for distribution

Save the [first screen](../start/index.md#hello-source) as `hello.vspec.md`. Install Chrome, Edge, Brave or Chromium for PDF generation.

1. Choose [VS Code](#export-from-vs-code) for a single screen or the [CLI](#export-from-the-cli) for repeatable exports.
2. Export HTML and PDF from the same saved source. Run the CLI examples from the folder containing the file.
3. Compare the heading and button in `hello.html` and `hello.pdf`. For screens with several states, check the right edge of tables and both sides of page breaks for clipped text.

**Only when comparing VS Code with CLI output**, save the specification, referenced files and dictionary first. Match the locale, accessible resources, browser version and fonts. VS Code includes unsaved edits. The CLI reads the saved files.

## Export From VS Code

1. Open a `.vspec.md` file in VS Code.
2. Run `MarkVSpec: Open Preview` and check the preview.
3. Run `MarkVSpec: Export Static HTML` and `MarkVSpec: Export PDF` from the Command Palette and save both files.
4. Open the generated HTML / PDF and verify that the screen title, states, wireframe, and messages are readable.

Exporting from VS Code keeps preview and export close together. Prefer this path when sharing one screen from your local workspace.

## Export From The CLI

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
npx @markvspec/cli@latest export pdf screens --out review-02
```

### Choose the PDFs to share

1. Choose a new output directory for each run. Keep the previous `hello.pdf` and write this batch to `review-02`.
2. Stop distribution if the exit code is nonzero. A failed run can leave old PDFs or incomplete files in place.
3. Match each intended input to the paths printed in the terminal. For `screens/main.vspec.md` and `screens/mobile/form.vspec.md`, expect `review-02/main.pdf` and `review-02/form.pdf`. A matching count can hide a missing screen. Open each PDF and check its contents.

The CLI also writes intermediate `.pdf-source.html` files alongside the PDFs. Share only the PDFs you checked. Sending the whole directory could include intermediate files or previous exports.

Use `--messages <path>` when exported labels need a custom message file. See
[CLI Reference](../reference/cli.md) for `diagnose input`, input patterns,
message files, output names, and PDF browser details.

## Match the source and environment before distribution

Check [links, images and page breaks](../reference/output.md#print). Compare printed relative paths with the source. If an image appears as alternative text and a path, check that the file is accessible from the source. If a diagram is missing, trace the source and destination in the [transition table](../reference/output.md#transitions).

## Verify

In the PDF contents, follow **State Views → mobile → idle**. In this example, the “Hello MarkVSpec” heading, the end of the paragraph (“useful preview.”) and the “Continue” button all fit on one page. Page numbers may vary.

![One PDF page showing the entire Hello Screen wireframe below the transition details](../../assets/walkthrough/hello-pdf-en.png)

- HTML export creates the target screen `.html`.
- The HTML opens in a browser and shows readable title, states, wireframe, and actions.
- PDF export has no obvious page break or text overflow problems.
- For CI usage, command, output directory, and browser dependency are clear.
- When sharing artifacts, include a link to the source `.vspec.md` when useful.

## Common Pitfalls

- Checking only PDF makes layout issues harder to debug. Verify HTML export first.
- Do not edit source and export artifacts separately. Change `.vspec.md`, then export again.
- PDF export needs Chrome, Edge, Brave, or Chromium. Prepare the browser dependency in CI.
- Two files named `login.vspec.md` in different folders would both produce `login.pdf`, so the batch fails. Export each input file separately to a different directory.

## Related Example

These examples show the source and the browser preview. Save the source and export a PDF to check page breaks.

- [Hello Screen](../../../examples/showcase/hello-screen.html): A minimal screen.
- [Login](../../../examples/showcase/login-basic.html): A screen with form and action behavior.
- [Async Fetching](../../../examples/showcase/async-loading.html): A screen with multiple states.

## Related Reference

- [Export Start](../start/export.md)
- [CLI Reference](../reference/cli.md)
- [File Format Reference](../reference/file-format.md)
- [Limitations Reference](../reference/limitations.md)
