# Export

Save your [first screen](./index.md#hello-source) and choose a format for the people who will read it. For several screens, open a `.vspec.project.md` file.

- Choose [HTML](#html) for browsing the specification and checking states and actions.
- Choose [PDF](#pdf) for printing or distributing a paginated copy. You’ll need a supported browser.

In VS Code, choose where to save the file. Run the CLI examples from the folder containing `hello.vspec.md`. Open `markvspec-html/hello.html` or `markvspec-pdf/hello.pdf` and compare the heading and button with the latest source.

## VS Code

Run either command from the Command Palette.

```text
MarkVSpec: Export Static HTML
MarkVSpec: Export PDF
```

![VS Code Command Palette showing MarkVSpec HTML and PDF export commands](../../assets/start/vscode-export-command.png)

For a first run, exporting from the VS Code extension is the simplest path.

If you prefer the CLI, see [CLI reference](../reference/cli.md) for options.

## HTML

```bash
npx @markvspec/cli@latest export html hello.vspec.md --out markvspec-html
```

This creates `hello.html` in the output directory. Use it as a static artifact for review and sharing.

Use HTML export when you need a lightweight artifact that opens in a browser.
Keep the source in the pull request and share the HTML artifact with reviewers
who do not need to read Markdown.

Static HTML includes the structured specification that reviewers need outside VS Code: states, layout, elements, actions, Form Groups, Business Rules, Validations, Error Codes, custom Notes, and section/entity lead or notes prose. Treat it as a review artifact generated from the `.vspec.md` source, not as a separate document to edit.

For a project, CLI HTML collects the loaded screen specifications. VS Code Static HTML shows the project overview, notes, lists and transition graph.

For a compact inventory of screens, templates, and referenced partials in a
project file, use CLI `export document-list`. See [CLI reference](../reference/cli.md).

## PDF

VS Code **Export PDF** and CLI `export pdf` use the same print layout. Save the
document, its references and message files before comparing outputs. VS Code
uses open editor text, including unsaved changes, without saving it. The CLI
reads files on disk. Use the same locale, dictionary, accessible resources,
browser version and fonts. For a custom dictionary, set a relative `messages`
path beside the source and pass that file to the CLI with `--messages`.

The state definitions, comparison, diagram, transition matrix and individual
transitions precede the state views. Check each scenario's wireframe alongside
its display updates. The Properties table maps markers to IDs and lists
additional attributes. Project PDFs include the overview, notes, lists and
transitions, followed by screen documents in declaration order and diagnostics.
A missing diagram leaves the transition tables available. Local images should
be kept beside the source. Unavailable images fall back to their text and path.

In PDFs, relative Markdown links appear as the label and the original path.
They are plain text because PDF viewers could otherwise open a file relative to
a temporary or output directory. Internal links and HTTPS URLs remain clickable.
For wireframe links, the specification table retains relative paths and screen IDs without opening them as files.
The Message column shows the effective business rule messages. If both
`messages` and `message` are present, the original singular entry also appears
in the rule text.

```bash
npx @markvspec/cli@latest export pdf hello.vspec.md --out markvspec-pdf
```

PDF export needs a Chrome-compatible browser. If the environment has no browser available, use HTML export to inspect the result.

Use PDF export when you need a fixed artifact for issues, specification reviews,
or non-engineering stakeholders. The exported file is not the source of truth.
Keep `.vspec.md` as the canonical source and treat HTML / PDF as shareable
artifacts.

## Before Exporting

- Check in preview that the main states, elements, and actions are readable.
- For a project file, check that the project preview lists the intended screens, templates, and transition graph before exporting.
- Check that Form Groups, Business Rules, Validations, Error Codes, and Notes that matter to the review appear in the HTML output.
- Keep the source in a Git-managed location.
- Share `.vspec.md` when recipients need to edit; share HTML / PDF when they only need to read.
- Use `.vspec.project.md` when recipients need one artifact for a related screen set. Use `document-list` when they only need the inventory.
- For CLI export of multiple files, pass an explicit output directory.

## Next

- [Examples](../examples/index.md)
- [Guide](../guide/index.md)
