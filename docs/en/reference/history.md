# History Reference

<!-- markvspec-coverage:reference.page.history -->

Record specification revisions in `## History`. Use the English section names even in Japanese documents. For a walkthrough, see [Record a revision](../guide/history.md).

- **Record a change.** In [History](#history), `### 0.2` supplies the version. The [standard fields](#standard-fields) require `date` and `author` by default. The body after the fields appears under `Changes`.
- **Add a column.** Define the key and label in [History Fields](#history-fields). The [example](#example) uses `ticket` to show `DOC-118` under `Ticket`.
- **Compare dates.** Check the [rendering rules](#rendering). Basic Info uses the final entry in source order. The document list uses the greatest nonempty date. Invalid dates trigger [diagnostics](#validation).

## Record the first change

Append this to the screen file. If it already has `## History`, append only the entry starting with `### 0.1` and adapt its version, date, author and text.

```markdown markvspec-fragment section=history
## History

### 0.1

- date: 2026-05-01
- author: Docs Team
- reason: Members need a separate entrance.

Added the sign-in screen.
```

[Export classic HTML](vscode.md) and find row `0.1`. The reason appears in **Reason** and the sentence in **Changes**. A reason alone leaves Changes empty.

## History Fields

`## History Fields` is optional. Use it when the standard fields need a different
label, required flag, type, or when the document needs custom metadata fields.

```markdown markvspec-fragment section=history
## History Fields

- ticket
  label: Ticket
  required: false
  type: string
```

### Field Bullet

Each top-level bullet defines one field key. See [fields followed by entries](#history). Columns start with Version, then standard fields, then added fields in declaration order and finally Changes. Redefining a standard field preserves its position.

| Syntax | Meaning |
| --- | --- |
| `- ticket` | Defines the field key `ticket` |
| `label: Ticket` | Display label in preview/export tables |
| `required: true` | Entry must provide this field |
| `type: date` | Field value must be `YYYY-MM-DD` |

Supported field properties:

| Property | Required | Values | Default |
| --- | --- | --- | --- |
| `label` | no | text | field key |
| `required` | no | `true` or any other value | `false` |
| `type` | no | `string`, `date` | `string` |

Unknown properties under a history field are not represented in output.

### Standard Fields

Effective History Fields always start with these standard fields.

| Field | Label | Required | Type |
| --- | --- | --- | --- |
| `date` | `Date` | yes | `date` |
| `author` | `Author` | yes | `string` |
| `reviewer` | `Reviewer` | no | `string` |
| `reason` | `Reason` | no | `string` |

Custom fields are merged by key. If a custom field uses one of the standard
keys, it replaces that entire definition. To rename Date while preserving both checks, put these lines under `## History Fields`.

```markdown markvspec-fragment section=history
## History Fields

- date
  label: Updated
  required: true
  type: date
```

A label alone changes the defaults to optional text. Keep `required: true` to catch omissions and `type: date` to warn about impossible dates such as `2026-02-30`.

## History

The last entry supplies Basic Info. Check [how the document list selects its date](#rendering).

`## History` contains revision entries. Each `### <version>` heading creates one
entry, and the heading text becomes the entry `Version`.

```markdown markvspec-fragment section=history
## History Fields

- ticket
  label: Ticket
  required: false
  type: string

## History

### 0.2

- date: 2026-05-15
- author: Docs Team
- reviewer: QA Lead
- ticket: DOC-118
- reason: Added release review metadata.

Added custom History Fields for release review.
```

Follow row `0.2` across the exported HTML. The column heading comes from `label: Ticket` and the cell beneath it from `- ticket: DOC-118`.

![History shows DOC-118 under Ticket and the change description in the next column](../../assets/walkthrough/ref-ticket.png)

### Entry Metadata

Metadata bullets are read only immediately after the entry heading, before the
entry body starts.

| Syntax | Meaning |
| --- | --- |
| `### 0.2` | Entry version. This is not a History Field. |
| `- date: 2026-05-15` | Metadata value for the `date` field |
| `- ticket: DOC-118` | Metadata value for a custom `ticket` field |

Any field key is syntactically accepted in entry metadata, because the key space
is defined by `## History Fields`. Undefined keys are preserved by the parser but
produce a warning diagnostic.

A blank line does not end metadata. Replace the sentence in version `0.2` above with each example and compare the HTML.

| First content after the blank line | Author | Changes | Diagnostic |
| --- | --- | --- | --- |
| `- Added examples` | Docs Team | A list | None |
| `- Change: Added examples` | Docs Team | `-` | Undefined key `Change` |
| `- author: QA` | QA | `-` | None |
| A sentence followed by `- author: QA` | Docs Team | Sentence and list | None |

After the first non-metadata body line, later lines belong to the entry body.
The entry body is rendered as Markdown in the `Changes` column.

## Validation

The validator checks:

| Case | Severity | Message shape |
| --- | --- | --- |
| Duplicate custom field key | error | duplicate history field |
| Unknown field `type` | warning | use `string` or `date` |
| Missing required field | error | `History <version> is missing required field <key>.` |
| Undefined entry metadata field | warning | `History <version> uses undefined field <key>.` |
| `date` field not in `YYYY-MM-DD` format | warning | `History <version> field <key> must be a date in YYYY-MM-DD format.` |

`date` validation applies to any effective field whose type is `date`, including
custom fields.

## Rendering

Preview and static export render History as a table:

- `Version`
- each effective History Field label
- `Changes`

The document Basic Info uses the latest history entry in source order:

- `Version`: the entry heading text.
- `Date`: the entry `date` field.
- `Author`: the entry `author` field.

The final entry supplies these values even if its author is missing. Correct the error in that entry.

[Document List](cli.md#export-document-list) compares only nonempty `date` values across versions for **Last Updated**. A custom `reviewDate` with `type: date` receives validation but never contributes. Two parseable dates are compared chronologically, otherwise as strings. Invalid values remain candidates and interpretation can vary with the runtime. For example, `2026-02-30` can outrank `2026-03-01`. Fix warnings before exporting.

<div id="generated-grammar"></div>

## Use custom columns

Declare `ticket` in [History Fields](#history-fields) before [History](#history). Changing its label leaves the key `ticket` unchanged. See [column properties](grammar.md#history-fields) and [section order](sections.md).

## Example

In row `0.2` look for `DOC-118` under Ticket. Row `0.1` has `DOC-101`.

- Source: `examples/06-structured-sections/history-and-errors.vspec.md`
- Showcase: [History And Errors](../../../examples/showcase/history-and-errors.html)
