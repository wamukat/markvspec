# Project Documents

Trace a dashboard link to the settings screen and check that the review includes every file it needs. See the source and output in the [project example](../../../examples/project/account-project.html).

A project index (`.vspec.project.md`) lists the screens and templates to review together. For the dashboard example, [download the index and its dependencies](#copyable-example) first. To find every screen affected by a shared edit, [start with a source folder](#folder-summary).

| What do you need to check? | Tool | Where to look |
| --- | --- | --- |
| Can users reach settings from the dashboard? | Open the project index with `MarkVSpec: Open Preview` | The arrow in the diagram and **A1 Open settings** in the transition table |
| Does the review cover the screens, templates and referenced partials? | Run `export document-list` on the index | File inventory in `document-list.md` |
| Which transitions or references need attention? | Run `export project-summary` | **Transitions** and **Diagnostics** in `project-summary.md` |

The [export example](#export-the-document-list) passes the same index to both commands to compare the same set of files. Give `export project-summary` a directory to collect documents automatically, including screens outside the index.

## Copyable Example

The browser editor handles one screen at a time. For a local review, keep the repository’s entire [`examples/07-project-documents`](https://github.com/wamukat/markvspec/tree/main/examples/07-project-documents) directory together. On the [repository home page](https://github.com/wamukat/MarkVSpec), choose **Code → Download ZIP** and extract it. Open `examples/07-project-documents` in VS Code.

- `account-project.vspec.project.md` lists the screens and templates in scope.
- `screens/` contains `account-dashboard.vspec.md` and `account-settings.vspec.md`.
- `templates/account-shell.vspec.md` supplies the shared frame.
- `references.partials` points to `partials/account-summary.partial.vspec.md`.

Check that the `SCR-ACCOUNT-DASHBOARD` entry and the screen’s `template.id` point to the same frame, `TPL-ACCOUNT-SHELL`. If you see a different frame, follow the screen’s `template.src` first. See the [index example and precedence rules](../reference/file-format.md#project-files).

## Preview The Project

Install the MarkVSpec extension in VS Code. Open `account-project.vspec.project.md` and run `MarkVSpec: Open Preview`.

1. Read the title and notes. Check the lists for two screens and one template.
2. Follow the arrow from **Account Dashboard** to **Account Settings** in the graph.
3. Find **A1 Open settings** in **Project Transitions**. Check that the `selected` result from `idle` leads to `SCR-ACCOUNT-SETTINGS`. Under **Screens**, find `SCR-ACCOUNT-DASHBOARD` and open `screens/account-dashboard.vspec.md` to compare `navigate` in `A-OpenSettings`. If the graph is incomplete, compare paths in **Diagnostics** with the extracted folders.

In the English project example, the top arrow leads to settings. The first row lists `SCR-ACCOUNT-SETTINGS` under **Target**. Opening an individual screen’s `.vspec.md` shows its own layout and internal state transitions. Use the project index for the link between screens.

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

<div id="folder-summary"></div>

## Find the screens affected by a shared change

For this exercise switch to [05-reuse](https://github.com/wamukat/MarkVSpec/tree/main/examples/05-reuse) in the extracted examples. Copy just these four files into a new `account` folder. Leave the dashboard project unchanged.

- `basic-slot-page.vspec.md` and `profile-page-with-template.vspec.md` are the screens.
- `template-shell.vspec.md` and `profile-summary.partial.vspec.md` supply the frame and summary.

Use the [CLI](../reference/cli.md) from the **parent of account**. The remaining commands assume `markvspec` is on your path. With npm, you can replace it with `npx @markvspec/cli@0.9.3`.

```bash
markvspec export project-summary account --out report
```

In `report/project-summary.md`, expect two **Screens**, `SCR-BASIC-SLOT-PAGE` and `SCR-PROFILE-HOME`. **Transitions** and **Diagnostics** both say `None.` Look under **Supporting documents** and search the folder for each ID.

- Both screens name `TPL-MYPAGE-SHELL` in `template.id`.
- Only Profile Home names `PRT-PROFILE-SUMMARY` in `references.partials`.

Count distinct screens. If a partial references another partial, search for the enclosing partial’s ID as well. Repeat for every new reference until you find all the screens to review. A clean report cannot tell you whether a new shared heading makes sense on both screens.

### Trace a destination when a diagnostic has no file

For an optional test, save just the [registration form](../../../examples/editor/form-submit-flow.html) in a separate `signup` folder beside `account`. From their common parent, run the following command. The missing confirmation screen makes this test fail intentionally.

```bash
markvspec export project-summary signup/form-submit-flow.vspec.md --out trace
```

In `trace/project-summary.md`, if **Diagnostics** shows `-` for **File**, find the action and destination in **Transitions**. For `A-HandleSubmitResponse`, the `success` case targets `SCR-THANK-YOU`. Match **Source** (`SCR-FORM-SUBMIT-FLOW`) to **Screens** and open the file listed there. Inspect `navigate` at the reported line. Follow `A-SubmitRequest.P2.response` back to the action on `E-SubmitButton`. In your project, include the intended screen or fix the destination, then rerun the report.

### Fix the review order

Save the following as `account/site.vspec.project.md`. Paths are relative to the index.

```markdown markvspec-skip reason=project-file-example
---
id: PRJ-ACCOUNT
type: project
title: Account
templates:
  - id: TPL-MYPAGE-SHELL
    path: template-shell.vspec.md
screens:
  - id: SCR-BASIC-SLOT-PAGE
    path: basic-slot-page.vspec.md
  - id: SCR-PROFILE-HOME
    path: profile-page-with-template.vspec.md
---

# PRJ-ACCOUNT Account
```

```bash
markvspec export document-list account/site.vspec.project.md --out review
markvspec export project-summary account/site.vspec.project.md --out review
```

Check `review/document-list.md` for two screens in the specified order, one template and the partial referenced by Profile Home. Compare the screen IDs in `review/project-summary.md` with the folder report. A screen missing from the index might be an intentional draft or an accidental omission.

### Locate an error in the shared frame

In your practice copy of `template-shell.vspec.md`, replace `- E-Brand` in the `Items` of `L-Sidebar` with `- E-Missing`. Save and run the following check.

```bash
markvspec export project-summary account --out check --fail-on-warnings
```

Expect failure. In `check/project-summary.md` find `Layout L-Sidebar contains missing target E-Missing.` under **Diagnostics**. Restore `- E-Brand` in the template at the indicated line (38 in the original). Leave both screens unchanged. Save, repeat the check and confirm that the error disappears.

### Review both screens after the edit

Keep a complete copy of `account` under an unused `before` folder next to it. In `account/template-shell.vspec.md`, change the label of `E-SectionTitle` from “Account workspace” to “Member workspace”. Append this [revision](./history.md) and save.

```markdown markvspec-skip reason=requires-cross-section-context
## History

### v2

- date: 2026-04-15
- author: Docs Team
- reason: Clarify who can use these pages.

Renamed Account workspace to Member workspace.
```

```bash
markvspec validate account --fail-on-warnings
markvspec export project-summary account --out revised --fail-on-warnings
```

Stop on any error or warning. Check that validation covered five files including the index and that **Diagnostics** says `None.` in `revised/project-summary.md`. Then export the reviewed set.

```bash
markvspec export document-list account/site.vspec.project.md --out revised
markvspec export html account/site.vspec.project.md --out revised
```

Confirm the template’s **Last Updated** date of `2026-04-15` in `revised/document-list.md`. Check both Basic Slot Page and Profile Home for “Member workspace” in `revised/site.project.html`.

### Deliver one PDF and a record of the changes

With a [supported browser](../recipes/pdf-export.md), run the following command. Check the screen order in the contents of `revised/site.project.pdf` and the new heading on both screens. Share the PDF. Exclude the intermediate `.pdf-source.html`, which can contain source material and images.

```bash
markvspec export pdf account/site.vspec.project.md --out revised
```

If reviewers need the changed lines, use Git from the parent of `account`. Choose an unused output filename.

```bash
git diff --no-index --output=changes.diff -- before/account account
```

Exit code 1 means differences were found, 0 means none. Investigate other errors. Open the diff and check that only the template changed, with the old heading removed and the new heading and history added. Review deleted lines and surrounding text for sensitive information before sharing.

For an editable handoff, include the source folder with relative paths intact, any dictionaries or images, the commands and the result of `markvspec --version`. Have the recipient use the same CLI version, rerun validation and export from the same index into a new folder. Compare all four inventory rows by ID, order, file and date, then check both headings. If an old heading remains, check `path`, `template.src` and `references.partials` for references to another copy.

## Related Pages

- [Preview](../start/preview.md)
- [CLI](../reference/cli.md)
- [File Format](../reference/file-format.md)
