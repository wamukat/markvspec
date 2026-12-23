# Export

Save your [first screen](./index.md#hello-source) and choose a format for the people who will read it. For several screens, open a [project file](#export-a-project). In VS Code, classic project HTML gives an overview. Choose PDF, handoff HTML or CLI HTML to include the screen specifications.

- Choose [HTML](#html) for browsing the specification and checking states and actions.
- Choose [PDF](#pdf) for printing or distributing a paginated copy. You’ll need a supported browser.

Need to trace a field error from the wireframe to the action that caused it? [Export a handoff HTML or PDF](../recipes/pdf-export.md#prepare-a-handoff-pdf-or-html-file-for-distribution) from VS Code or the CLI. The steps below use the default `classic` format.

## Before Exporting

Save the source and its referenced files. In preview, check the main states, elements and actions. Resolve errors in **Problems**. Decide whether any remaining warnings affect what the recipient will see.

If you started in the browser, use **Download** in the example editor to save the Markdown. Open the saved file in VS Code before using the commands below.

<div id="vs-code"></div>

## Choose an export format in VS Code

Open `hello.vspec.md`. In the Command Palette, run the command for your format.

```text
MarkVSpec: Export Static HTML
MarkVSpec: Export PDF
```

![VS Code Command Palette showing MarkVSpec HTML and PDF export commands](../../assets/walkthrough/export-commands.png)

Choose a folder and save the file as `hello.html` or `hello.pdf`. Open the saved file and compare the heading and button with the preview.

<div id="html"></div>

## Check the HTML in a browser

Open `hello.html` and find `idle` under **State Views → mobile**. In the original Hello Screen, look for the “Hello MarkVSpec” heading and “Continue” button.

![HTML wireframe showing the heading, description and Continue button](../../assets/walkthrough/hello-html-en.png)

Reviewers can open the HTML in a browser without reading Markdown.

Static HTML includes the structured specification that reviewers need outside VS Code: states, layout, elements, actions, Form Groups, Business Rules, Validations, Error Codes, custom Notes, and section/entity lead or notes prose. Treat it as a review artifact generated from the `.vspec.md` source, not as a separate document to edit.

<div id="pdf"></div>

## Check the PDF layout and page breaks

PDF export needs a Chrome-compatible browser. If the environment has no browser available, use HTML export to inspect the result.

In the contents of `hello.pdf`, open the mobile `idle` state. Match the heading and button to the preview. If you changed the label to “Next”, the PDF should show “Next”.

![PDF state view with the same Hello MarkVSpec heading and Continue button](../../assets/walkthrough/hello-pdf-en.png)

Use PDF export when you need a fixed artifact for issues, specification reviews,
or non-engineering stakeholders. Make edits in `.vspec.md`, then export again.

### Check a PDF before sharing

1. Follow the [document order](../reference/output.md#contents) to find the [state views](../reference/output.md#views). Compare the same state and scenario as in preview.
2. If a diagram is missing, confirm destinations in the [transition table](../reference/output.md#transitions). Project PDFs collect [diagnostics](../reference/output.md#diagnostics) after the screens.
3. Check [links, images and page breaks](../reference/output.md#print). If outputs differ, follow the [PDF recipe](../recipes/pdf-export.md) to reproduce the same conditions.

<div id="before-sharing"></div>

## Choose which files to share

If an export fails, an older file may still be there. Hold off on sharing, fix the error and export to a new folder. Check the revised text in the new file. For a handoff, [check the revision and diagnostics](../recipes/pdf-export.md#check-the-revision-and-diagnostics-before-sharing).

- Check that Form Groups, Business Rules, Validations, Error Codes, and Notes that matter to the review appear in the HTML output.
- Share `.vspec.md` when recipients need to edit; share HTML / PDF when they only need to read.
- If you share the source through Git, save the `.vspec.md` file in your working tree.

## Optional CLI export

To follow a failure from a wireframe to its cause, use the [handoff CLI commands](../recipes/pdf-export.md#export-a-handoff-from-the-cli). For classic exports of multiple files, pass an explicit output directory.

With Node.js 22 or later and npm, save `hello.vspec.md` and run these checks in its folder. The `@latest` tag follows new releases. To compare results across machines, replace it with the same version on every command.

```bash
npx @markvspec/cli@latest --version
npx @markvspec/cli@latest validate hello.vspec.md --fail-on-warnings
```

Stop if validation fails. Correct the reported lines and repeat the check. For a project, validate all referenced screens as well. Choose an empty output folder for each delivery so files left over from earlier runs cannot be mistaken for new results. Run the command for your format below.

```bash
npx @markvspec/cli@latest export html hello.vspec.md --out markvspec-html
```

```bash
npx @markvspec/cli@latest export pdf hello.vspec.md --out markvspec-pdf
```

Open `markvspec-html/hello.html` or `markvspec-pdf/hello.pdf` and check the state shown above.

If you prefer the CLI, see [CLI reference](../reference/cli.md) for options.

### Compare a PDF with VS Code output

VS Code **Export PDF** and CLI `export pdf` use the same print layout. Save the
document, its references and message files before comparing outputs. VS Code
uses open editor text, including unsaved changes, without saving it. The CLI
reads files on disk. Use the same locale, dictionary, accessible resources,
browser version and fonts. For a custom dictionary, set a relative `messages`
path beside the source and pass that file to the CLI with `--messages`.

## Export a project

For a project file, check that the project preview lists the intended screens, templates, and transition graph before exporting.

Use `.vspec.project.md` when recipients need one artifact for a related screen set. Use `document-list` when they only need the inventory.

For a project, VS Code **Export Static HTML** in `classic` format gives the overview, notes, lists, transition graph and table. To include the loaded screen specifications, use handoff HTML, PDF or the CLI HTML export. Check the exported file for a screen heading and its actual content before sending it.

For a compact inventory of screens, templates, and referenced partials in a
project file, use CLI `export document-list`. See [CLI reference](../reference/cli.md).

<div id="next"></div>

## Examples and guides

- [Examples](../examples/index.md)
- [Guide](../guide/index.md)
