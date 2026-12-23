# VS Code commands

<!-- markvspec-coverage:reference.page.vscode -->

[Install the extension and open a working copy](../start/preview.md). Select the specification tab, press **F1**, type `MarkVSpec:` and choose a command. The CLI is optional. Before sharing, check [unsaved changes in referenced files](#export-files).

<div id="vs-code-commands"></div>

## Choose a command

<!-- markvspec-coverage:external-input.vscode-commands -->

| Command | Effect |
| --- | --- |
| `MarkVSpec: Preview in Current Editor Group` | Click the eye at the top right to preview the active file in the same group, including unsaved edits. |
| `MarkVSpec: Edit Source` | Click the pencil in the preview to return to your editing position. This closes a preview opened in the same group. |
| `MarkVSpec: Open Preview` | Open the preview beside the active `.vspec.md` or `.vspec.project.md` file. |
| `MarkVSpec: Format Structure` | Adjust blank lines and remove trailing spaces in [selected sections](#format-structure). |
| `MarkVSpec: Export Static HTML` | Save a screen or project as HTML. Check [which screens are included](#project-outputs). |
| `MarkVSpec: Export PDF` | Print a screen or project with a [compatible browser](configuration.md#pdf-export-environment). |
| `MarkVSpec: Refresh Preview` | Redraw the current preview when updates are paused, delayed or missing after source or dictionary changes. |

### Follow the preview back to the source

The transition diagram fits the preview width. Use **+** and **−** to zoom between 25% and 400%, scroll sideways to see the edges and choose **Fit width** to return to 100%.

- In side-by-side mode, selecting another `.vspec.md` tab switches the preview. For a project tab, run **Open Preview** again.
- In side-by-side mode, **Auto update** shows changes to the active file before you save. Turning it off pauses updates while editing. Switching screens still changes the view.
- Check the preview target and refresh after inserting or deleting lines. An old diagram can take you to the wrong line. Double-click an item or row with a source location, or focus it and press Enter. Compare its ID with the source.

<div id="format-structure"></div>

## Compare whitespace before saving

**Format Structure** edits the active file. It adjusts blank lines in recognized sections and trims trailing whitespace even in prose and tables. **This removes the two spaces used for a Markdown hard break.** It leaves list indentation and table alignment alone. Unknown sections remain in the file even if they never appear in the preview.

The affected sections are `States`, `Layout`, `Elements`, `Actions`, `Validations`, `Field Validations`, `Cross-field Validations`, `Business Rules`, `Error Codes`, `Slots` and `Slot`.

1. In a practice copy, add two lines of prose under `### E-Title Heading` in Elements and two more under `## Notes` at the end. End each first line with two spaces. Save and check they remain.
2. Run **Format Structure**. Before saving again, run **Compare Active File with Saved**. Turn off `diffEditor.ignoreTrimWhitespace` if necessary.
3. Expect the spaces to disappear in Elements and remain in Notes. Check blank lines at section boundaries and review diagnostics. Undo or restore any needed breaks before saving.

<div id="quick-fixes"></div>

## Fix a diagnostic

Select the file and line in Problems or use **Line** when offered in the preview. Open Quick Fix on that line. These suggestions match English diagnostics and exclude project indexes. With `locale: ja`, fix missing viewports and triggers manually. The misplaced reference diagnostic remains in English.

- **Missing viewport.** If the only viewport used on other layout headings is `mobile`, a bare `## Layout` offers `Change to ## Layout: mobile`. No suggestion appears with zero or multiple alternatives.
- **Misplaced reference.** A standalone element or layout reference such as `- E-Title` directly under a group can move to the start of `#### Items` when the parent is clear. Check the resulting order.
- **Missing action trigger.** Add `page.load` from the action heading only if opening the page should trigger it. For a button, check its `action` instead.

Save and compare both the warning count and the resulting diagram.

<div id="project-outputs"></div>

## Choose what to share from a project

| Operation | Contents |
| --- | --- |
| Project preview | Purpose, screen and template lists, transition diagram and diagnostics |
| Static HTML with `classic` (default) | Overview, notes, lists, transition diagram and table |
| Static HTML with `handoff`, Export PDF or CLI HTML/PDF | Includes the specifications of listed screens |
| CLI `export document-list` | Screens, templates and referenced partials in `document-list.md` |
| CLI `export project-summary` | Transitions and diagnostics for a directory or index in `project-summary.md` |

If the [format setting](configuration.md#vs-code-extension-settings) is absent, use PDF or [CLI HTML](cli.md#export-html) to include screen bodies.

<div id="export-files"></div>

## Check unsaved changes and intermediate files

In `classic`, Static HTML writes the current edits when you choose a destination. PDF asks about unsaved changes only if the target file itself has edits. Open referenced files may also contribute unsaved content, even with a saved project index.

In `handoff`, both exports list unsaved changes including referenced files used for output. Review the list for drafts before proceeding.

Classic PDF leaves `*.pdf-source.html` in VS Code global storage for `wamukat.markvspec`. Printing can fail after this file is written. Protect its text and embedded images as you would the PDF. Handoff leaves no such file. Use [CLI PDF export](cli.md#export-pdf) to keep the classic intermediate file in a directory you choose.
