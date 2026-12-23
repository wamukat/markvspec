# History

Give reviewers a record of who changed a screen specification, when and why. For tool upgrades, see [Compatibility and migration](./migration.md).

## When To Add History

Git can be enough to track edits to a draft. Add a revision history when the distributed specification itself must explain the changes for approval or audit.

<div id="authoring-flow"></div>

<div id="example"></div>

## Record one revision

Copy the source of [History And Errors](../../../examples/showcase/history-and-errors.html) into `history.vspec.md`. If this is your first revision in a different file, add `## History` at the end and begin with your own version heading. In the example, append this excerpt at the end of `## History`. The heading `### 0.3` supplies the specification version, so leave out any separate `version` field.

```markdown markvspec-fragment section=history
### 0.3

- date: 2026-05-20
- author: Docs Team
- reason: Explain save failures.

Clarified how to retry a failed save.
```

<div id="basic-info-and-preview"></div>

## Check the preview and exports

Save your changes and run `MarkVSpec: Open Preview` from the VS Code Command Palette. Return to the specification tab. Run `MarkVSpec: Export Static HTML` and `MarkVSpec: Export PDF`, choosing a destination for each. PDF export needs a [Chrome-compatible browser](../start/export.md#pdf). Open the files and check two places.

1. The opening fields show `Version` 0.3, `Date` 2026-05-20 and `Author` Docs Team. In the PDF, look under **Basic Info** on the first page.
2. In **History** before the contents, read “Clarified how to retry a failed save.” under `Changes` for 0.3. Look for `DOC-118` and approver `QA Lead` on the 0.2 row.

![Exported History table with DOC-118 and QA Lead on row 0.2 and the retry instructions under Changes on row 0.3](../../assets/walkthrough/ref-changes.png)

On row 0.3, **Reason** says “Explain save failures.” The sentence after the blank line supplies **Changes**. The opening fields and the **Screens** section of `project-summary` use the last entry in source order. The [document list](./project-documents.md) uses the greatest nonempty date for `Last Updated`. If a date fails to parse, the comparison falls back to string order. A field declared as `date` checks calendar dates. If you rename the date column under `## History Fields`, repeat `required: true` and `type: date` to retain both checks. A custom key such as `approvedOn` does not replace `date` for `Last Updated`.

### Optional CLI export

Run `export html` and `export pdf` on the same file with the [CLI](../reference/cli.md) and check the same fields.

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

Start the description with a sentence. A blank line alone does not end the fields. If the next line is `- author: QA`, the author becomes QA without a warning and **Changes** shows `-` when there is no other body text. Starting with `- Change: Updated labels` produces an undefined-field warning. Put such lists after your opening sentence to keep them in **Changes**. The body can include a list, as in this excerpt.

```markdown markvspec-fragment section=history
### 1.0

- date: 2026-05-20
- author: Product Design
- reason: Release candidate for account settings.

Released the first reviewed account settings specification.

- Added required-field validation.
- Added save failure handling.
```

## Next Reading

- [History Reference](../reference/history.md)
- [Sections Reference](../reference/sections.md)
- [CLI Reference](../reference/cli.md)
