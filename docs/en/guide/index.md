# Guide

Write a screen specification in Markdown and see it take shape in the preview. New to MarkVSpec? [Build an open house registration screen](#workshop) in your browser.

<div id="reading-order"></div>
<div id="how-to-use-this-guide"></div>
<div id="next-reading"></div>

## Find a task

For a continuous VS Code exercise, [build a library reservation screen](library.md), [connect a search screen](library-search.md) and [deliver both screens](library-deliver.md). For a specific keyword, [find a task or term](find.md).

| I want to… | Guides |
| --- | --- |
| Write my first file | [Markdown model](./markdown-model.md) · [Document structure](./document-structure.md) |
| Arrange a screen | [Layout](./layout.md) · [Element gallery](gallery.md) · [Elements](./elements.md) |
| Change the arrangement for phones and computers | [Compare viewports](./layout.md#two-viewports) |
| Share a menu across screens | [Templates](./templates.md) |
| Check and submit input for the first time | [Validation](./validation.md) · [Actions](./actions.md) |
| Add checks after submission to an existing screen | [Set the server location and choose the first error for each field](./validation.md#submitted-field-checks) |
| Load a list when the screen opens | [Initial load, retry, empty results and failures](../recipes/loading-error.md) |
| Change what appears | [States](./states.md) · [Partial updates](./partial-updates.md) |
| Reuse the `page` parameter from a URL | [Screen Data](./screen-data.md) · Trace [`Entry Points`](../reference/actions.md#entry-points) → `target` → [`Screen Data`](../reference/actions.md#screen-data) in [Listing](../../../examples/showcase/listing.html) |
| Review variations and related screens | [Scenarios](./scenarios.md) · [Project documents](./project-documents.md) |
| Maintain specifications | [History](./history.md) · [Migration](./migration.md) |

For exact syntax, check [Layout](../reference/layout.md) for placement and [States](../reference/sections.md#states) for changes in visibility. To vary a sample within one state, pass [View Context](../reference/sections.md#view-context) values to [Preview Scenarios](../reference/sections.md#preview-scenarios).

[Browse examples](../examples/index.md) · [Look up syntax](../reference/index.md) · [Find a recipe](../recipes/index.md)

<div id="workshop"></div>

## Build an open house registration screen

By the end, the registration button will sit just above a note about admission.

![Open house registration heading, followed by a Register button and the note “Admission is free.”](../../assets/open-house-en.png)

### 1. Change the heading, note and button

Open [Hello Screen in the Online Live Editor](../../../examples/editor/hello-screen.html). Check that the source starts with `id: SCR-HELLO`. If you were working on another example, download your changes before switching. On a narrow screen, scroll past the source to see **Live Preview**. Find `## Elements` in the source. This section controls what each item says. The `Items` list in `Layout: mobile` controls the order, so changing the wording leaves the note in place.

This heading already has a `label`, so edit its value. For a new heading, use [`level` and `text`](./elements.md).

Under `E-Title`, replace `- label: Hello MarkVSpec` with this line.

```markdown markvspec-skip reason=requires-elements-context
- label: Open house registration
```

Check **Live Preview**. Only the heading has changed. The button still says “Continue”.

![The E-Title label in Markdown on the left appears as Open house registration in the preview on the right](../../assets/walkthrough/editor-title-en.png)

Now edit the paragraph and button.

- Under `E-Lead`, change the paragraph to `- text: Admission is free.`
- Under `E-ContinueButton`, change the button label to `- label: Register`.

The note still appears **above** the button. Let's move it.

### 2. Move the note below the button

Scroll up to `#### Items` in `## Layout: mobile`. The IDs here refer to the elements you just edited. Move the line `- E-Lead` below `- E-ContinueButton`. This part of your file should now look like this.

```markdown markvspec-skip reason=requires-element-definitions
#### Items

- E-Title
- E-ContinueButton
- E-Lead
```

Check that “Admission is free.” appears below **Register**. The button doesn’t submit a registration yet.

You changed the wording in `Elements` and the order in the layout’s `Items` list. Choose **Download** to save your source as `hello-screen.vspec.md` before closing the page. **Reset** discards your edits and restores the original example.

### 3. Reopen the saved source in your browser

1. Open the downloaded `hello-screen.vspec.md` as text in a separate tab, for example by dragging it from your downloads folder into a blank tab. Copy the entire Markdown source. If your browser downloads the file again, open the [browser file reader on the Japanese try-it page](../../ja/manual/try.md#原文を確認する). Choose the saved file in the file picker above the text area. The reader puts the file’s text in that area. Copy it all.
2. Open [Hello Screen in the Online Live Editor](../../../examples/editor/hello-screen.html) and wait for it to load. Select all the text inside **Markdown source** and paste the saved source in its place.
3. In **Live Preview**, check that **Register** still has the saved label and that any other saved edits reappear. In the source, check that `E-ContinueButton` still has `action: A-Continue`. The editor loads the original example again on reload, so download any new changes before leaving.

<div id="trace-an-input-to-the-screen-in-080"></div>
<div id="trace-an-input-to-the-screen"></div>
<div id="examples"></div>

## Extend the registration screen

To show what happens while a registration is in progress, keep working in the downloaded file. Open it in VS Code with the [MarkVSpec extension](../start/index.md) installed and run `MarkVSpec: Open Preview`.

1. Add `- submitting` after `- idle*` in `## States`.
2. Under `### 3:E-ContinueButton Button`, add `- disabled when: submitting`. Keep the existing action reference.
3. In **State Views**, compare **mobile → idle** with **mobile → submitting**. Only the second diagram should show a disabled Register button. To check your edit, remove the new condition and confirm that the button is enabled in both diagrams. Restore the condition.

This only describes the two views. `A-Continue` still stays in `idle`. To send a request and change state, start with a separate example below.

- **Add a name field.** In [Decisions](../../../examples/showcase/decisions.html), an optional field stays visible even when you can leave it blank. [Compare the visibility and validation conditions](./validation.md#share-a-decision-between-visibility-and-validation).
- **Submit the form.** Follow [Form Submit Flow](../../../examples/showcase/form-submit-flow.html) from the button through validation to the result.
- **Disable the button during submission.** See how [Login](../../../examples/showcase/login-basic.html) prevents another submission while authentication is in progress.

<details>
<summary>More examples by task</summary>

- [Hello Screen](../../../examples/showcase/hello-screen.html) · [Loading](../../../examples/showcase/async-loading.html) · [Sample data](../../../examples/showcase/scenario-samples.html)
- [Partial updates](../../../examples/showcase/profile-page-with-template.html) · [History](../../../examples/showcase/history-and-errors.html) · [Multiple screens](../../../examples/project/account-project.html)
- [Incoming page number](../../../examples/showcase/listing.html) · [Shared decisions](../../../examples/showcase/rule-results.html)
- [Initial display](../../../examples/showcase/catalog.html) · [Row submission](../../../examples/showcase/preferences.html)
- [Evaluate a receipt with the CLI](../reference/cli.md)

</details>
