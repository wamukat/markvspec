# Project Documents

Trace a dashboard link to the settings screen and check that the review includes every file it needs. See the source and output in the [project example](../../../examples/project/account-project.html).

A project index (`.vspec.project.md`) lists the screens and templates to review together. In this example, open `account-project.vspec.project.md`.

| What do you need to check? | Tool | Where to look |
| --- | --- | --- |
| Can users reach settings from the dashboard? | Open the project index with `MarkVSpec: Open Preview` | The arrow in the diagram and **A1 Open settings** in the transition table |
| Does the review cover the screens, templates and referenced partials? | Run `export document-list` on the index | File inventory in `document-list.md` |
| Which transitions or references need attention? | Run `export project-summary` | **Transitions** and **Diagnostics** in `project-summary.md` |

The [export example](#export-the-document-list) passes the same index to both commands to compare the same set of files. Give `export project-summary` a directory to collect documents automatically, including screens outside the index.

## Copyable Example

The browser editor handles one screen at a time. For a local review, keep the repository’s entire [`examples/07-project-documents`](https://github.com/wamukat/markvspec/tree/main/examples/07-project-documents) directory together.

- `account-project.vspec.project.md` lists the screens and templates in scope.
- `screens/` contains `account-dashboard.vspec.md` and `account-settings.vspec.md`.
- `templates/account-shell.vspec.md` supplies the shared frame.
- `references.partials` points to `partials/account-summary.partial.vspec.md`.

Check that the `SCR-ACCOUNT-DASHBOARD` entry and the screen’s `template.id` point to the same frame, `TPL-ACCOUNT-SHELL`. If you see a different frame, follow the screen’s `template.src` first. See the [index example and precedence rules](../reference/file-format.md#project-files).

## Preview The Project

Install the MarkVSpec extension in VS Code. Open `account-project.vspec.project.md` and run `MarkVSpec: Open Preview`.

1. Read the title and notes. Check the lists for two screens and one template.
2. Follow the arrow from **Account Dashboard** to **Account Settings** in the graph.
3. Find **A1 Open settings** in the transition table and check the diagnostics for unresolved references.

In the English project example, the top arrow leads to settings. The first row lists `SCR-ACCOUNT-SETTINGS` under **Target**. Open the individual screen’s `.vspec.md` to check its layout.

![A1 Open settings leads from Account Dashboard to Account Settings](../../assets/walkthrough/account-flow.png)

![The first row links the selected result of A1 Open settings to the settings screen](../../assets/walkthrough/account-actions.png)

To share the transitions, run `MarkVSpec: Export Static HTML` on the index in VS Code. Choose `MarkVSpec: Export PDF` to include the screen specifications as well. [Compare project outputs](../reference/file-format.md#project-outputs) for the CLI options.

## Follow a transition by URL

In the example, `A-OpenSettings` uses `navigate: SCR-ACCOUNT-SETTINGS`.
If you replace it with `navigate: /account/settings?tab=profile#name`, the graph
still links to that screen when only one project screen matches
`route: /account/settings`. In the [CLI](../reference/cli.md) report from
`export project-summary`, compare the screen ID in `Target` with the original
destination in `Navigate`.
For multiple candidates, see [destination matching](../reference/actions.md#navigation).

Only paths starting with a single `/` participate. After removing queries and
fragments from both sides, the paths must match exactly, including case and
trailing slashes. `/members/42` does not match `/members/:memberId`.
Absolute URLs, URLs starting with `//` and unmatched paths stay external.
Multiple matches also stay external and produce a warning listing candidate IDs.
Use the intended `SCR-*` ID to disambiguate.

## Export The Document List

Use Node.js 22 or later and npm. Open a terminal in the example folder containing `account-project.vspec.project.md` and run these commands.

```bash
npx @markvspec/cli@latest export document-list account-project.vspec.project.md --out markvspec-docs
npx @markvspec/cli@latest export project-summary account-project.vspec.project.md --out markvspec-docs
```

Choose the report in `markvspec-docs` that answers your question.

- **Which files are in scope?** In `document-list.md`, look for the two screens, one template and the referenced partial `PRT-ACCOUNT-SUMMARY`.
- **Where does the link go?** In `project-summary.md`, find `A-OpenSettings` under `Transitions`. The `selected` case from `idle` leads to settings. Check `Diagnostics` for the file and line of any problems.

## Related Pages

- [Preview](../start/preview.md)
- [CLI](../reference/cli.md)
- [File Format](../reference/file-format.md)
