# Project Documents

Use project documents when a review needs more than one screen. A project
document is a `.vspec.project.md` file that explicitly lists the screens and
templates in the review scope.

Project documents are useful for three related workflows:

- Project preview: open the `.vspec.project.md` file in VS Code and run
  `MarkVSpec: Open Preview`.
- Document list export: run `export document-list` to create a compact Markdown
  inventory of screens, templates, and referenced partials.
- Project summary: run `export project-summary` for a Markdown report of actions, transitions and diagnostics.

## Copyable Example

The repository includes a project-level example:

- [Project Documents example](../../../examples/project/account-project.html)

That directory contains:

- `account-project.vspec.project.md`: the project index.
- `screens/account-dashboard.vspec.md` and `screens/account-settings.vspec.md`:
  screens listed by the project.
- `templates/account-shell.vspec.md`: a template listed by the project.
- `partials/account-summary.partial.vspec.md`: a partial reached through
  `references.partials`.

## Preview The Project

Open `account-project.vspec.project.md` and run:

```text
MarkVSpec: Open Preview
```

Project preview shows the project title, notes, screen list, template list,
transition graph, transition table, and project-level diagnostics.

## Follow a transition by URL

In the example, `A-OpenSettings` uses `navigate: SCR-ACCOUNT-SETTINGS`.
If you replace it with `navigate: /account/settings?tab=profile#name`, the graph
still links to that screen when only one project screen matches
`route: /account/settings`. In the [CLI](../reference/cli.md) report from
`export project-summary`, compare the screen ID in `Target` with the original
destination in `Navigate`.

Only paths starting with a single `/` participate. After removing queries and
fragments from both sides, the paths must match exactly, including case and
trailing slashes. `/members/42` does not match `/members/:memberId`.
Absolute URLs, URLs starting with `//` and unmatched paths stay external.
Multiple matches also stay external and produce a warning listing candidate IDs.
Use the intended `SCR-*` ID to disambiguate.

## Export The Document List

From a checkout of this repository, run:

```bash
npx @markvspec/cli@latest export document-list examples/07-project-documents/account-project.vspec.project.md --out markvspec-docs
```

The output is `markvspec-docs/document-list.md`.

## Related Pages

- [Preview](../start/preview.md)
- [CLI](../reference/cli.md)
- [File Format](../reference/file-format.md)

