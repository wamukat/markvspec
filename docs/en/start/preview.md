# Preview

Open the preview in VS Code to see the screen beside your Markdown. Check the button label you changed in [First Screen](./first-screen.md), then jump from the preview to the line that defines the heading.

Already looking at a drawing? [Jump back to the source](#return-to-the-source) or [check why an edit is missing](#when-preview-looks-wrong).

## Open Preview

<div id="step-1-open-the-source"></div>

<div id="step-2-open-the-command-palette"></div>

<div id="step-3-run-the-preview-command"></div>

If you just created `hello.vspec.md` in [First Screen](./first-screen.md), keep it open. To try a change without editing an original, [install the extension](./index.md) and choose a starting point.

- **Sample screen.** Open [Hello Screen on GitHub](https://github.com/wamukat/MarkVSpec/blob/v0.9.5/examples/01-basics/hello-screen.vspec.md), select **Raw** and copy the entire text into a new file. Save it as `hello.vspec.md`. Check that the first three lines are `---`, `id: SCR-HELLO` and `type: screen`. Saving the GitHub page itself can include HTML.
- **Your own screen.** Choose a `.vspec.md` file with a button. Note the viewport, initial state, button ID and label. Use those in place of the sample values below. For the jump back to the source, use an item with a jump hint if your screen has no `E-Title`.

To keep the original intact, copy the file into a separate practice folder. If it uses templates or partials, copy the project folder so relative paths still work. Close the original preview, open the copy and check its folder in the editor tab’s tooltip.

Select the Markdown tab for the file you want to preview. To read it without splitting the editor, click the eye (**Preview in Current Editor Group**) at the top right. The preview includes unsaved edits to the active file. Click the pencil (**Edit Source**) to return to your editing position.

For the exercise below, keep the source and preview side by side. Press **F1** to open the Command Palette and choose `MarkVSpec: Open Preview`.

![MarkVSpec: Open Preview selected in the Command Palette](../../assets/walkthrough/open-command.png)

On the right, find **State Views → mobile → idle**. Check the button below “Hello MarkVSpec”. Changing its `label` from “Continue” to “Next” on the left updates the button on the right.

![The label in the editor and the preview button both read Next](../../assets/walkthrough/next-en.png)

With **Auto update** on, the side-by-side preview follows edits before you save. Selecting another screen tab changes the preview target. If nothing changes, check the file name, save your edit and run `MarkVSpec: Refresh Preview`.

If you made a copy, save your edit and check the same button in the initial state. Open the original in a separate window and verify that its label is unchanged. Return to the copy before continuing.

## Return to the source

To resume editing where you left off, click the pencil (**Edit Source**). To jump to a particular item instead, find **Element Summary** below the wireframe. This example uses the heading in Hello Screen.

![E-Title in the first row of the Marker/ID column](../../assets/walkthrough/jump-en.png)

Hover over `E-Title` in the element table for the current state. When you see “Double-click or press Enter to jump to source”, double-click the item or focus it and press Enter. VS Code selects the heading that defines `E-Title` in the source.

![Selected heading definition above the label in the editor](../../assets/walkthrough/heading.png)

You cannot jump from locations without a jump hint, such as the State Flow heading, or from items marked “Source location unavailable”. Select a diagnostic in the VS Code **Problems** panel to open the reported file and line. If there is no diagnostic, search the source for the ID.

## What To Look At

For screens with several states, the transition diagram fits the preview width. Use **+** and **−** to zoom, scroll horizontally to see the edges, and choose **Fit width** to reset. Compare the drawings for the same viewport in **State Views**.

- Source headings become preview sections.
- Layout groups appear as wireframe groups.
- Elements show semantic details such as type, label, variant, and tone.
- Actions show trigger, process, and case flow.

## Decisions To Check In Preview

Preview is not a pixel-perfect design review. Use it to catch missing or
misleading specification details:

- Are the main screen pieces present in `Elements`?
- Do `Layout` `Items` appear in an order that communicates the screen?
- Is the `variant: primary` action actually the main action?
- Do `tone: danger` and `tone: warning` match the intended state or message?
- Do action `#### From`, `#### Pn: Process ...`, and `case:` entries read as a state transition?

After changing text or structure, save the file and re-check the preview. Reading
the Markdown diff together with the preview makes specification reviews easier.

## Optional exercise with warnings

Use your practice file `hello.vspec.md` to trigger a warning, correct it and restore the original preview.

### Locate a warning

Change `## Layout: mobile` to `## Layout` and save. The orange count at the top shows the number of warnings.

![Preview toolbar with two warnings](../../assets/walkthrough/warnings-en.png)

If the preview reports errors or warnings, click the count at the top. When there are highlighted items, the preview scrolls to the first one for that severity. If a preview error lists a **Line** button, click it to open that line. A layout row may take you to the parent layout, so check the ID it references too.

### Check Quick Fix suggestions

Open **Quick Fix** on the flagged line. A warning asks for a viewport. This file has no other viewport to infer from, so restore `## Layout: mobile` by hand.

Save to clear the warning count.

![Toolbar after restoring the viewport, with no warnings](../../assets/walkthrough/restored-en.png)

The following MarkVSpec fixes match English diagnostic messages. They exclude project indexes (`.vspec.project.md`). With `locale: ja`, the viewport and missing trigger messages appear in Japanese, so correct those two by hand. The direct child message stays in English and still offers a fix.

- **Bare `## Layout`**. If the other Layout headings in the file specify just one distinct viewport, such as `mobile`, you’ll see `Change to ## Layout: mobile`. There is no suggestion for zero or multiple distinct viewports.
- **Direct child of a layout**. A standalone element or layout reference such as `- E-Title` can move to the start of `#### Items` when the parent can be identified. Check the resulting order.
- **Action without a trigger**. The fix on the action heading adds a `page.load` event. Choose it only if the action should run when the screen opens. For a button click, check the button’s `action` instead.

Save and check both the diagnostics and the preview again. See [VS Code commands](#vs-code-commands) for other operations.

## When Preview Looks Wrong

- If an element does not appear, check whether `Layout` `Items` references it.
- If a button has no clear behavior, check that `action: A-*` matches an ID under `## Actions`.
- For state-dependent display, check `visible when`, `disabled when`, and state spelling.
- If syntax is ambiguous, use [Reference](../reference/index.md) for the exact form.

## Project Preview

To try this with [Account Project](../../../examples/project/account-project.html), keep the index and its referenced files together. Open the folder that contains the project file, then run **MarkVSpec: Open Preview** on the index. Opening a single screen instead will show only that screen.

Use project preview when you already have a `.vspec.project.md` file that lists
the screens and templates you want to review together. Project preview does not
discover every `.vspec.md` file in the workspace by itself; the project file is
the explicit index.

```markdown markvspec-skip reason=project-file-example
---
id: PRJ-ACCOUNT
type: project
title: Account Project
screens:
  - id: SCR-LOGIN
    path: screens/login.vspec.md
  - id: SCR-SETTINGS
    path: screens/settings.vspec.md
templates:
  - id: TPL-ACCOUNT-SHELL
    path: templates/account-shell.vspec.md
---

# PRJ-ACCOUNT Account Project

Use this project to review the account screens together.

## Notes

Keep navigation and shared shell changes visible in one place.
```

Open the `.vspec.project.md` file and run the same command:

```text
MarkVSpec: Open Preview
```

The repository includes a copyable project example at
[`examples/07-project-documents/account-project.vspec.project.md`](https://github.com/wamukat/markvspec/blob/main/examples/07-project-documents/account-project.vspec.project.md).

Project preview shows:

- the project ID, title, and lead text from the project file;
- project notes from `## Notes` and other note sections;
- the template list with load status;
- the screen list with screen ID, title, route, and path;
- a project transition diagram based on `navigate:` targets in listed screens;
- a transition table with action, source state, result, target type, and target;
- project-level diagnostics, including missing files, duplicate screen IDs,
  route collisions, and missing navigation targets.

Use project preview for project-level review: screen inventory, project notes,
cross-screen navigation, and diagnostics. Open each `.vspec.md` screen when you
need the screen wireframe, state views, element details, action details, or other
screen-local sections.

Project preview, project export, and `document-list` have different purposes:

| Feature | Use When | Output |
| --- | --- | --- |
| Project preview | You need to read project intent, screen/template lists, transition graph, and diagnostics inside VS Code. | Live preview webview. |
| VS Code Static HTML (classic) | Share the project overview. | Overview, notes, lists, transition diagram and table. |
| VS Code handoff HTML, VS Code PDF or CLI HTML / PDF | Share the specifications for the listed screens too. | HTML or PDF including the loaded screen documents. |
| `export document-list` | List screens, templates and referenced partials. | `document-list.md` |
| `export project-summary` | Inspect the source documents in a directory. | `project-summary.md` |

The project index determines what appears in the preview. Use the [CLI](../reference/cli.md) to inspect a whole directory.

<div id="vs-code-commands"></div>

For format changes, export options and shortcuts, see [VS Code commands](../reference/vscode.md). Before using **Format Structure**, check how it affects whitespace in prose.

## Next

- [Export](./export.md)
- [File Format](../reference/file-format.md)
