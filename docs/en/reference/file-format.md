# File Format

<!-- markvspec-coverage:reference.page.file-format -->

Use one `.vspec.md` file per screen. Choose the document type by the role it plays.

| Purpose | `type` | Example ID |
| --- | --- | --- |
| Screen | `screen` | `SCR-LOGIN` |
| Shared frame | `template` | `TPL-ACCOUNT-SHELL` |
| Replaceable region | `partial` | `PRT-ACCOUNT-SUMMARY` |
| Screen inventory | `project` | `PRJ-ACCOUNT-PORTAL` |

The first three use `.vspec.md`. The name `.partial.vspec.md` helps identify a partial. A [project file](#project-files) lists screen and template references in a `.vspec.project.md` file.

[Required fields](#front-matter) · [Document body](#body) · [Comments omitted from output](#authoring-comments) · [Project outputs](#project-outputs) · [Diagnostics](#diagnostics)

## Syntax You Can Write

```markdown markvspec
---
id: SCR-LOGIN
type: screen
title: Login
route: /login
locale: en
---

# SCR-LOGIN Login

## States

- idle*

## Layout: mobile

### L-Page Login page

- stack
- gap: md
```

The star in `idle*` marks the initial [state](sections.md#states).

### Front Matter

<!-- markvspec-coverage:external-input.front-matter-fields -->
<!-- markvspec-coverage:external-input.renderer-message-resolution -->

Front Matter contains document-level metadata only.

| Field | Required | Value |
| --- | --- | --- |
| `id` | yes | `SCR-*`, or a stable ID that matches the document type |
| `type` | yes | `screen`, `template`, `partial`, or `project` |
| `title` | yes | Human-readable document title |
| `route` | no | URL path for a screen |
| `locale` | no | Locale such as `ja` or `en` |
| `messages` | no | Renderer message file path, resolved relative to the MarkVSpec file |
| `references.partials` | no | Map of `PRT-*` IDs to partial document paths |
| `screens` | project only | Screen entries for a `.vspec.project.md` project file |
| `templates` | project only | Template entries for a `.vspec.project.md` project file |

Do not put element properties, actions, or layout items in Front Matter. Put them in the Markdown body.

For preview and classic export labels, set `messages` to a relative path inside the source directory. Absolute paths and paths outside it trigger warnings. See [dictionary lookup and invalid values](configuration.md#renderer-message-files).

Use `references.partials` when a screen or template references `PRT-*` partial
documents. Missing `references.partials` entries are reported as diagnostics,
for example when `display.partial` or a layout `partial.id` references a partial
ID that is not declared in Front Matter.

See [Partial Updates](../guide/partial-updates.md) for mapping host states
to partial states with `partial.states`. [Project Documents](../guide/project-documents.md)
explains when a `navigate` destination matches a screen's `route`.

<div id="template"></div>

### Reference templates and partials from a screen

Pair the shared frame ID with its relative source path in the screen’s Front Matter. The project index lists templates separately under `templates`.

```yaml
template:
  id: TPL-MYPAGE-SHELL
  src: ./template-shell.vspec.md
references:
  partials:
    PRT-PROFILE-SUMMARY: ./profile-summary.partial.vspec.md
```

Fill the frame with [slot content](sections.md#slots). An undeclared ID in [host](layout.md#partial-host) `partial.id` or response `display.partial` is an error. Add it to `references.partials`.

### Project Files

<!-- markvspec-coverage:external-input.project-file-fields -->

Use a project file when you want one preview to list related screens and templates.

```markdown markvspec-skip reason=project-file-example
---
id: PRJ-ACCOUNT
type: project
title: Account Project
screens:
  - id: SCR-LOGIN
    path: screens/login.vspec.md
    title: Login
    template: TPL-ACCOUNT-SHELL
templates:
  - id: TPL-ACCOUNT-SHELL
    path: templates/account-shell.vspec.md
---

# PRJ-ACCOUNT Account Project

Use this project to review the account screens together.

## Notes

Keep navigation and shared shell changes visible in one place.
```

The index lists files explicitly. It does not scan directories.

- Include at least one entry in `screens`. The `templates` list is optional. In both lists, give each entry the referenced document’s `id` and a `path` relative to the index. A missing required field, a duplicate ID within either list or an index with no screens produces an error.
- An entry’s optional `title` supplies the title in project lists and screen entries in the PDF table of contents when the source lacks one. The source still reports an error for its missing `title`.
- A screen entry can specify a shared frame by ID in `template`. The screen source’s `template.id` takes precedence when present. If the source specifies `template.src`, MarkVSpec loads the template from that path.

<div id="project-outputs"></div>

#### Compare project contents by export format

For [handoff output](vscode.md#project-outputs), HTML and PDF include listed screen bodies. The table below covers preview and classic output. When the input is a project file, the lists cover screens and templates. The diagram and table show transitions between screens.

| Feature | Overview and notes | Lists | Transition diagram and table | Screen bodies |
| --- | --- | --- | --- | --- |
| VS Code preview and static HTML | Yes | Yes | Both | No |
| CLI `export html` | No | No | Neither | Yes |
| VS Code and CLI PDF | Yes | Yes | Both | Yes |
| CLI `export document-list` | No | Yes | Neither | No |

See the [project example](../guide/project-documents.md) to check the shared frame and outputs.

Related:

- [Preview](../start/preview.md): project preview contents.
- [Export](../start/export.md): project HTML/PDF export.
- [CLI](./cli.md): `export document-list` for a compact inventory.
- [External Inputs And Configuration](configuration.md): input summary and
  renderer message file precedence.

### Body

Start the screen body with a heading such as `# SCR-LOGIN Login`. Use the same ID and title as in Front Matter.

- `##` is a top-level section.
- `###` declares an object.
- `####` declares a subsection inside an object.
- Bullets describe properties, rules, conditions, and transitions.
- A `###` object heading may be `### ID Name` or `### marker:ID Name`.

JSON is not the authoring format. Tools may use JSON internally or in exports, but users do not write JSON as the source format.

The [document structure diagram](../guide/document-structure.md#match-the-diagram-to-the-source) shows how the design document places a lead before its subject and notes after it.

- Prose before the first `##` introduces the document. Prose between `## Elements` and the first definition introduces the section.
- In a definition such as `### E-Email Input`, prose before the bullets introduces that item. Prose after the bullets belongs to that item alone (Entity Notes).
- After the last definition, use `### Section Notes` to start notes about the whole section. Use `## Notes` for an independent free-form section.

### Authoring Comments

Use standalone HTML comments when you need source-only notes in a `.vspec.md`
file. A standalone comment is an HTML comment block that occupies its own line
or lines, separated from surrounding paragraph text.

```markdown
Visible paragraph before the comment.

<!-- todo: confirm final copy -->

Visible paragraph after the comment.
```

The visible paragraphs remain prose. The comment line is not displayed in VS Code
preview, static HTML export, or PDF export, and it is not part of the DSL
semantic model used by the parser or validator.

Multiline standalone comments follow the same rule:

```markdown
Visible paragraph before the comment.

<!--
todo: confirm validation wording
owner: product design
-->

Visible paragraph after the comment.
```

Do not use inline HTML comments for hidden authoring notes:

```markdown
Visible text <!-- inline comment remains visible source -->.
```

Inline comments are not treated as standalone authoring comments, so they are not
the supported way to hide notes from preview or export output. Put private
authoring notes in standalone comment blocks instead.

<div id="diagnostics"></div>

## Diagnostics for metadata and section order

- **Warning** — If the entire YAML block is missing, add Front Matter between `---` lines at the top. For a section order warning, follow the [recommended order](sections.md). For example, move `## States` before `## Elements`.
- **Error** — Supply any missing `id`, `type` or `title` in Front Matter. If the entire block is missing, these errors accompany the warning.

## Small Example

```markdown markvspec
---
id: SCR-HELLO
type: screen
title: Hello Screen
route: /hello
---

# SCR-HELLO Hello Screen

## Elements

### 1:E-Title Heading

- level: 1
- text: Hello MarkVSpec
```

See [Preview](../start/preview.md) to compare a file with its rendered output.

## Notes

- Use the `.vspec.md` file extension.
- Split multi-screen specifications into multiple screen files.
- Front Matter is YAML, but the body should not drift into YAML or JSON.
- Markdown tables may be used for explanation, but they are not canonical source.
- Use `type: partial` for reusable partial documents or screen fragments,
  including server-rendered HTML partials when that is your implementation.
- Use `type: project` only in `.vspec.project.md` files that list related screens and templates.

## Related Pages

- [Sections](./sections.md)
- [IDs](./ids.md)
- [Limitations](./limitations.md)
- [Hello Screen](../../../examples/showcase/hello-screen.html)
