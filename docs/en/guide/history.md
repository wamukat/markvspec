# History

Give reviewers a record of who changed a screen specification, when and why. For tool upgrades, see [Compatibility and migration](./migration.md).

<div id="authoring-flow"></div>

<div id="example"></div>

## Record one revision

Copy the source of [History And Errors](../../../examples/showcase/history-and-errors.html). Append this excerpt at the end of `## History`. The heading `### 0.3` supplies the specification version, so leave out any separate `version` field.

```markdown markvspec-fragment section=history
### 0.3

- date: 2026-05-20
- author: Docs Team
- reason: Explain save failures.

Clarified how to retry a failed save.
```

<div id="basic-info-and-preview"></div>

## Check the preview and exports

Run `MarkVSpec: Open Preview` with the VS Code extension. Use the [CLI](../reference/cli.md) to run `export html` and `export pdf` on the same file. Compare two places.

1. The opening fields show `Version` 0.3, `Date` 2026-05-20 and `Author` Docs Team. In the PDF, look under **Basic Info** on the first page.
2. In **History** before the contents, read “Clarified how to retry a failed save.” under `Changes` for 0.3. Look for `DOC-118` and approver `QA Lead` on the 0.2 row.

![Exported History table with DOC-118 and QA Lead on row 0.2 and the retry instructions under Changes on row 0.3](../../assets/walkthrough/ref-changes.png)

The opening fields use the last entry in source order. The [document list](./project-documents.md) uses the greatest nonempty date for `Last Updated`. If a date fails to parse, the comparison falls back to string order. Invalid dates produce diagnostics.

## Standard Fields

The required fields are `date` (`YYYY-MM-DD`) and `author`. The `reviewer` and `reason` fields are optional. All fields except the date are strings.

This example uses `## History Fields` to add a ticket and an approver. Reusing a standard key overrides its label, requirement and type. Here are the two additional definitions.

```markdown markvspec-fragment section=history
## History Fields

- ticket
  label: Ticket
  required: false
  type: string

- approvedBy
  label: Approved By
  required: false
  type: string
```

## Entry Body

Leave a blank line after the fields and describe what changed. The body can include a list, as in this excerpt.

```markdown markvspec-fragment section=history
### 1.0

- date: 2026-05-20
- author: Product Design
- reason: Release candidate for account settings.

Released the first reviewed account settings specification.

- Added required-field validation.
- Added save failure handling.
```

## When To Add History

Git can be enough to track edits to a draft. Add a revision history when the distributed specification itself must explain the changes for approval or audit.

## Next Reading

- [History Reference](../reference/history.md)
- [Sections Reference](../reference/sections.md)
- [CLI Reference](../reference/cli.md)
