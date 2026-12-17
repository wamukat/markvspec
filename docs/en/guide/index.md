# Guide

Open [Hello Screen in the Online Live Editor](../../../examples/editor/hello-screen.html). In `E-Title`, change `label: Hello MarkVSpec` to `label: Welcome`. Watch the heading change in the preview.

Define headings and buttons in `## Elements`. List their IDs under `Items` in `## Layout` to set their order on screen. [Markdown Model](./markdown-model.md) shows a minimal file you can use in VS Code.

## Reading Order

1. Start with [Markdown Model](./markdown-model.md) and [Document Structure](./document-structure.md) to see how headings and bullets separate screen definitions from notes.
2. Define an initial [state](./states.md), then build the screen with [Layout](./layout.md) and [Elements](./elements.md).
3. Connect user interactions to outcomes in [Actions](./actions.md). Describe input constraints and errors in [Validation](./validation.md).
4. Try an error case with [Scenarios](./scenarios.md). See [Partial Updates](./partial-updates.md) to change just one region.
5. Connect screens with [Project Documents](./project-documents.md) and record revisions in [History](./history.md).

## How To Use This Guide

Create the minimal example from [Markdown Model](./markdown-model.md) as a `.vspec.md` file and confirm it appears in VS Code preview. Then add state, layout, element, and action sections for your real screen. When you are unsure, write a short prose note first, then add the structured MarkVSpec section below it.

In [Hello Screen](../../../examples/showcase/hello-screen.html), find `action: A-Continue` on the Continue button. Look for the same ID under `## Actions` to find what happens when the button is pressed.

## Examples

Compare each source with its generated design document. The browser needs JavaScript to render the preview. If rendering fails, follow the diagnostics and source links.

- [Hello Screen](../../../examples/showcase/hello-screen.html)
- [Form Submit Flow](../../../examples/showcase/form-submit-flow.html)
- [Async Fetching](../../../examples/showcase/async-loading.html)
- [Scenario Preview Data](../../../examples/showcase/scenario-samples.html)
- [Profile Page With Template](../../../examples/showcase/profile-page-with-template.html)
- [History And Errors](../../../examples/showcase/history-and-errors.html)

Project-level examples use a `.vspec.project.md` file instead of a single
screen showcase:

- [Project Documents](../../../examples/project/account-project.html): project preview source and `export document-list` inventory example.

<div id="trace-an-input-to-the-screen-in-080"></div>

## Trace an input to the screen

A registration form needs to decide whether to show a name field and whether to require it on confirmation. Compute the policy once. In [Decisions](../../../examples/showcase/decisions.html), find the same `field` result in `E-Name` and `V-Name`.

| Design question | Where to write it | Try it |
| --- | --- | --- |
| What arrives and how long is it available? | [Entry Points and Screen Data](./document-structure.md) | [Incoming page number](../../../examples/showcase/listing.html) |
| Which value appears? | [Element value, text and label](./elements.md) | [Name and caption](../../../examples/showcase/decisions.html) |
| When is a field visible or required? | [Business Rule Inputs and Results](./validation.md) | [Shared decisions](../../../examples/showcase/rule-results.html) |
| When do we fetch data and what do we send? | [Events and Actions](./actions.md) | [Initial display](../../../examples/showcase/catalog.html) and [row submission](../../../examples/showcase/preferences.html) |

[Evaluate a receipt with the CLI](../reference/cli.md) to see how the instructions change with the input.

## Next Reading

- [Reference](../reference/index.md)

See [Compatibility and migration](./migration.md) for legacy action diagnostics and tool version mismatches.
