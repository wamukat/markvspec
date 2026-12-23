# Find a task or term

Start with the file or question you have. If you know a Markdown heading or ID, use the [term index](#term-index).

## Before writing a specification

Check the brief for missing inputs with [`diagnose input`](../reference/cli.md#diagnose-input). Agree on unanswered questions with the requester before turning a suggestion into a requirement.

## Edit in VS Code

[Return to the source from the preview](../start/preview.md#return-to-the-source). If a drawing still shows an earlier edit, save the source, close the preview and run **MarkVSpec: Open Preview** from the screen again.

## Review an AI edit and regenerate the output

The person who requested the change should compare the Markdown diff with the request. For a new file, read the entire specification. Check the affected states in preview, then [export HTML or PDF again](../start/export.md) and check the same states in that file. Editing Markdown leaves previously exported copies unchanged.

## Migrate an older file

[Check the source version and plan the migration](migration.md) before changing the syntax.

## Choose a starting point

| I want to… | Open | Check the result |
| --- | --- | --- |
| See what a screen specification looks like | [Try an example in the browser](../examples/index.md#edit-in-the-browser) | Compare the heading in the source and the drawing. No installation is needed. |
| Write my first screen | [Create a file in VS Code](../start/index.md) | Look for the heading, note and button in that order. |
| Build a complete example | [Reserve a book](library.md) | Check that the button is disabled while a request is pending. Continue to [search](library-search.md) and [delivery](library-deliver.md). |
| Change an existing screen | [Jump from the preview to the source](../start/preview.md#return-to-the-source) | Confirm the file and ID. [Add a field to the existing layout](elements.md#add-a-field-to-an-existing-screen). [Record the change](history.md) with its reason. |
| Share the result | [Save and export](../start/export.md) | Open the delivered file and locate the result for a failed submission. |
| Read someone else’s document | [Read HTML or PDF](../reference/output.md) | Identify the state, action, message and where it appears. |
| Update an older file | [Migrate a specification](migration.md) | Match the version or warning to the applicable change. |

## Term index

| Term or question | What to look up |
| --- | --- |
| File headers, section order, identifiers | [Document structure](../reference/structure.md), [valid IDs](../reference/ids.md), [grammar](../reference/grammar.md) |
| Layout, Items, viewport | [Arrange the same elements at different widths](layout.md). Check the [parent’s conditions](../reference/layout.md#conditions) if an item is missing. |
| Elements, Input, Select, Button | [Compare the controls](gallery.md), then [check attributes and constraints](../reference/elements.md). |
| States, visibility, disabled controls | [Compare states](states.md). To compare two examples within one state, use [Preview Scenarios](scenarios.md). |
| Actions, request, receive, case | [Trace a submission](actions.md). Check the sending step before interpreting a response. |
| Required input, validation messages, business rules | [Stop a request before sending](validation.md) or [handle a decision after submission](../reference/rules.md). |
| Entry Points, URL, Screen Data | [Trace a value into the screen](screen-data.md). Check its target before using it in an action. |
| Template, Slot, Partial | [Reuse a frame](templates.md) or [update a region](partial-updates.md). |
| Project, document list, summary | [Choose an index or directory](project-documents.md) based on what the recipient needs. |
| Commands, diagnostics, formatting | [VS Code commands](../reference/vscode.md) and [known limitations](../reference/limitations.md) |
| Language, messages, export settings | [Configuration](../reference/configuration.md) |
| Validate, export, evaluate | [Try the CLI](../start/cli.md) and [check command options](../reference/cli.md). Use `--fail-on-warnings` when warnings should stop delivery. |

If the file opens but the diagram looks wrong, [check the source and diagnostics](../start/preview.md#when-preview-looks-wrong) before editing a generated document.
