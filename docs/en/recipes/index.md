# Recipes

<div id="choose-by-goal"></div>

## Choose a task

- [Build a login form](./login-form.md) with different feedback for missing input, a failed request and rejected credentials.
- [Handle loading and errors](./loading-error.md) so an empty list looks different from a failed request.
- [Update part of a screen](./server-partial-update.md) to refresh just the profile summary.
- [Export a PDF](./pdf-export.md) and check page breaks and tables before sharing it.

<div id="reading-order"></div>

<div id="how-to-use-recipes"></div>

## Adapt a recipe

1. Copy the example and check its original preview. For an excerpt, include the states and definitions it references.
2. Edit and save the screen’s `.vspec.md` file. Keep links to templates and partials intact and update references if you rename an ID.
3. Refresh the preview and [export HTML or PDF](../start/export.md) from that same saved file. Compare the state, display target and destination for each `case`. If anything needs correcting, edit the source and export again.

### Check one label in all three views

With the [extension and a browser for PDF export](../start/export.md), save [Hello Screen](../../../examples/editor/hello-screen.html) as `hello.vspec.md`. In VS Code, change `label: Continue` under `E-ContinueButton` to `label: Next` and save.

From that same file run **MarkVSpec: Open Preview**, **MarkVSpec: Export Static HTML** and **MarkVSpec: Export PDF**. Pick fresh destinations. In **State Views → mobile → idle**, check that all three show “Next” below the paragraph. If one still says “Continue”, check the source path and save it again. Repeat both exports and open the new files. Keep previous exports separate until the new ones pass.

## Browse By Example

- [Hello Screen](../../../examples/showcase/hello-screen.html): Minimal document structure.
- [Login](../../../examples/showcase/login-basic.html): Form, validation, and authentication flow.
- [Async Fetching](../../../examples/showcase/async-loading.html): Loading / empty / error state transitions.
- [Display Updates](../../../examples/showcase/display-effects.html): Messages, toasts, dialogs, and field feedback.
- [Profile Home](../../../examples/showcase/profile-page-with-template.html): Template and partial refresh behavior.

## Browse By Reference

- [Guide](../guide/index.md): Learn the authoring flow.
- [Actions Guide](../guide/actions.md): Requests, cases, and effects.
- [Partial Updates Guide](../guide/partial-updates.md): Framework-neutral targeted display update model.
- [CLI Reference](../reference/cli.md): validation, HTML/PDF export, and project `document-list` export.
- [Reference](../reference/index.md): Sections, IDs, elements, and rules.
