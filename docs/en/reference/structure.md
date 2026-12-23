# Document structure at a glance

<!-- markvspec-coverage:reference.page.structure -->

Place a button in `Layout`, label it in `Elements` and define what happens when someone presses it in `Actions`. [Follow the IDs](#references) between these sections or [look up a section](#sections). For a first edit, try [changing a heading](../guide/document-structure.md).

## Choose a document type

| Document | Front matter `type` | Where the layout goes |
| --- | --- | --- |
| Screen | `screen` | `Layout` for a standalone screen or `Slot: name` for content supplied to a template |
| Shared frame | `template` | `Layout` places slots declared in `Slots` |
| Embedded region | `partial` | Its own `Layout`, referenced from a parent layout |
| Project index | `project` | Each screen has its own file. Include at least one entry in `screens` |

A [project file](file-format.md#project-files) uses `.vspec.project.md` to list screen and template references. The following sections cover `.vspec.md` files.

## Read the heading levels

[Front matter](file-format.md#front-matter) between `---` lines requires `id`, `type` and `title`. Repeat the ID and title after `#`. Check this line yourself because validation of the required fields can pass even if the heading is missing.

Each branch belongs to its parent. Use `##` for a section, `###` for a definition and `####` for a subsection. The preceding heading and indentation determine which definition or bullet owns an item.

```text
--- Front matter ---
# ID Title
├─ ## States
│  └─ - idle*
├─ ## Layout: mobile
│  └─ ### L1:L-Page Hello page
│     ├─ - stack
│     └─ #### Items
│        └─ - E-ContinueButton
├─ ## Elements
│  └─ ### 3:E-ContinueButton Button
│     ├─ - label: Continue
│     └─ - action: A-Continue
└─ ## Actions
   └─ ### A1:A-Continue Continue
      ├─ #### From
      │  └─ - idle
      └─ #### P1: Process …
         └─ - state: idle
```

<div id="references"></div>

## Follow an ID from placement to behavior

In [Hello Screen](../../../examples/showcase/hello-screen.html), look up `E-ContinueButton` from `Items` under `Elements`. Leave [markers](ids.md) such as `3:` and `A1:` out of references.

```text
Items → E-ContinueButton
  Elements → 3:E-ContinueButton Button
    action: A-Continue
      Actions → A1:A-Continue Continue
        state: idle
          States → idle*
```

Both `From` and the resulting `state` specify `idle`. Pressing Continue leaves the state unchanged. The star marks the initial state.

<div id="sections"></div>

## Sections in recommended order

No section is mandatory for all three types. Features and references determine what you need. For instance, each element in `Items` needs a definition.

Use the names below after `##`. In the [recommended order](sections.md), `Layout` and `Slot` share a rank, as do `Entry Points` and `Events`. Returning to an earlier rank triggers a warning. An ID can still refer to a later definition. `Notes` and `Open Questions` are exempt from order checks. See [recognized sections](grammar.md#recognized-sections) for the grammar.

| Section | What belongs here |
| --- | --- |
| [States](sections.md#states) | List states. Mark the initial state with `*` and the starting point before first display with `+`. |
| [Layout: viewport](layout.md) | In standalone screens, templates and partials, put `#### Items` under groups such as `### L-Page Page`. Without a viewport the layout is ignored. |
| [Slot: name](sections.md#slots) | Screen content for a template. Use the same structure as Layout. Optionally append `: viewport`. |
| [Slots](sections.md#slots) | In a template declare `### name Description` with `required` or `default`. |
| [Elements](elements.md) | Properties under `### E-… Type`. A button’s `action` references an action ID. |
| [Form Groups](sections.md#form-groups) | List inputs under `fields` below `### F-… Name`. |
| [Entry Points](actions.md#entry-points) | Incoming parameters under headings such as `### GET route`. Using `route` requires a path in front matter. |
| [Events](sections.md#events) | Action IDs for triggers such as `page.load` and `partial.render`. |
| [Actions](actions.md) | `#### From` and process steps under `### A-… Name`. Cases can reference states and display targets. |
| [Screen Data](actions.md#screen-data) | Names and types shared across actions. An action’s `Data` can also declare values available across the document. |
| [View Context](sections.md#view-context) | Type and possible values for each named display condition variable. |
| [View Context Samples](sections.md#view-context-samples) | Values of declared variables under a sample name. |
| [Preview Scenarios](sections.md#preview-scenarios) | Baseline data under a state name and additional examples under other names. |
| [Field Validations](validations.md) | One field and its constraints per `### V-… Name`. |
| [Cross-field Validations](validations.md#targets) | Checks on multiple fields or a form. |
| [Validations](validations.md) | Checks on incoming values or checks that depend on state. |
| [Business Rules](rules.md) | Business decisions and messages under `### R-… Name`. |
| [Error Codes](rules.md#error-codes) | Rule or display target under `### ERR-… Name`. |
| [History Fields](history.md#history-fields) | Keys and properties for custom columns. |
| [History](history.md#history) | Date, author and changes under each version. |
| [Notes](file-format.md#body) | Document-wide prose. For a single section use `### Section Notes` at its end. |
| [Open Questions](sections.md) | Unresolved issues. Like Notes, these appear as supplementary prose in HTML. |

In a composed screen the screen’s states take precedence. Template states apply if the screen has none. Only the screen supplies entry points. Keep actions that render a partial in the partial itself.

## Trace a template through to a partial

1. Open [Account Shell](../../../examples/showcase/template-shell.html). Under `L-MainColumn` find `slot: content` in `Items`. Its declaration is `### content Main content` under `Slots`.
2. In [Profile Home](../../../examples/showcase/profile-page-with-template.html), [template](file-format.md#template) specifies the frame ID and path. `## Slot: content` supplies the contents. Composition ignores a top-level screen layout. Each required slot needs content or a usable default.
3. Look up `L-ProfileSummaryHost`. Follow `partial.id` (`PRT-PROFILE-SUMMARY`) through `references.partials` to the [partial file](../../../examples/showcase/profile-summary.partial.html). The host’s [state mapping](layout.md#partial-host) `idle: loaded` selects the child’s `loaded` view when the parent is `idle`. Compare both in [static HTML](../guide/partial-updates.md).
