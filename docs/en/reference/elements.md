# Elements

<!-- markvspec-coverage:reference.page.elements -->

Define each screen item under `## Elements`. Its heading gives the ID and type. Bullets describe content and behavior.

| Question | Look up |
| --- | --- |
| What names the control or supplies its value? | [`label`, `text` and `value`](#text-label-and-value) |
| Where does displayed data come from? | [Source metadata](#element-source-metadata) and [display references](#display-references) |
| Which properties apply? | [Element types](#common-types) and [common properties](#common-properties) |
| When is an item visible or enabled? | [States](../guide/states.md) and [layout conditions](../guide/layout.md) |

If your screen defines the `authenticating` state, add `- visible when: authenticating` to a spinner to show it only during sign-in. To keep a button visible but prevent clicks during sign-in, add `- disabled when: authenticating` to the button.

In [Decisions](../../../examples/showcase/decisions.html), the name input uses `label` for the caption and `value` for the input value. Choose `label: Name` for a fixed caption or `label: ${model.profile.caption}` for a data-driven one. Both can use `value: ${model.profile.name}`. See [Validations](validations.md) for input checks and errors.

## Syntax You Can Write

```markdown markvspec-skip reason=requires-action-definitions
## Elements

### E-Title Heading

- level: 1
- text: Login

### E-EmailInput Input

- label: Email
- value: email
- type: email
- input rule:
  - type: email

### E-SignInButton Button

- label: Sign in
- variant: primary
- action: A-SubmitLogin
```

### Element Heading

After `###`, write the element ID and its type separated by a space. The full ID is `E-HelpText`. The name `HelpText` is already part of the ID, so omit any separate name before the type.

```markdown markvspec-skip reason=requires-elements-context
### E-HelpText Paragraph
```

To show a marker in the preview, prefix the ID with a number and a colon.

```markdown markvspec-skip reason=requires-elements-context
### 3:E-HelpText Paragraph
```

Both declarations use the type `Paragraph`. Refer to the element as `E-HelpText` in the layout, leaving out the marker.

### Common Types

Each type links to a diagram and source in the [element gallery](../guide/gallery.md). Indent choices under `- options:`.

These keys supplement the [common properties](#common-properties). A dash means no additional keys. See [input width](#width) and [specialized controls](#other-showcase-types).

| Type | Use | Type-specific keys |
| --- | --- | --- |
| [`Heading`](../guide/gallery.md#part-heading) | Screen or section headings. Always pair it with `level: 1..6`. | `level` |
| [`Paragraph`](../guide/gallery.md#part-paragraph) | Descriptive prose and longer text. | — |
| [`Text`](../guide/gallery.md#part-text) | Short labels, values, and compact text. | — |
| [`Input`](../guide/gallery.md#part-input) | Text, email, password, search, and similar inputs. | `type`, `placeholder`, `width` |
| [`Button`](../guide/gallery.md#part-button) | Controls that trigger actions. | `size` |
| [`Link`](../guide/gallery.md#part-link) | Navigation to another screen or external URL. | `href` |
| [`Image`](../guide/gallery.md#part-image) | Meaningful images or avatars. | `src`, `alt` |
| [`List`](../guide/gallery.md#part-list) | Repeated items or menus. | `items`, `sample rows` |
| [`Spinner`](../guide/gallery.md#part-spinner) | Loading indicator for an in-flight state. | — |
| [`Banner`](../guide/gallery.md#part-banner) | Page or section message such as error, warning, success, or info. | — |
| [`Badge`](../guide/gallery.md#part-badge) | Compact status, role, or category label. | — |
| [`Table`](../guide/gallery.md#part-table) | Structured rows and columns. | `Columns`, `sample rows` |
| [`Select`](../guide/gallery.md#part-select) | Single-choice input from options. | `width`, `options` |
| [`Dialog`](../guide/gallery.md#part-dialog) | Modal confirmation or blocking prompt. | `title`, `content`, `actions` |
| [`Toast`](../guide/gallery.md#part-toast) | Temporary feedback after an action. | `placement`, `duration` |
| [`Tabs`](../guide/gallery.md#part-tabs) | Mutually exclusive panels inside one screen. | `active`, `items` |
| [`ActionMenu`](../guide/gallery.md#part-actionmenu) | Contextual actions for a row or item. | `open`, `open when`, `placement`, `items` |

### Input type and validation

Directly under Input, `type` sets the HTML input type and defaults to `text`. Verify `type="email"` in the exported HTML. Unknown strings pass through without a reliable warning. Under `input rule` the same key describes a constraint for the specification table. Changing only that key leaves the control unchanged. To stop submission, add [validation and an action branch](../guide/validation.md).

### Priority, meaning and defaults

For a main destructive action, write `variant: primary` and `tone: danger` on separate lines. Both are optional and independent. Primary buttons have a dark background. Compare secondary with tertiary and neutral with an omitted tone in the source, since the preview can look identical. Unlisted variants and tones do not trigger warnings.

Buttons default to their standard appearance without a size attribute. Toast defaults to `top-right` and `medium` duration. Unlisted values for these three properties trigger warnings.

- `Button` · `size` — `small`, `medium`, `large`
- `Toast` · `placement` — `top-right`, `top-left`, `bottom-right`, `bottom-left`, `top`, `bottom`
- `Toast` · `duration` — `short`, `medium`, `long`, `manual`

### Other Showcase Types

Use a specialized type to express a distinction. For example, date entry and date selection share the same keys. Both render as an HTML date input in the preview.

| Type | Use | Type-specific keys |
| --- | --- | --- |
| [`Checkbox`](../guide/gallery.md#part-checkbox) | Single consent box | `checked` |
| [`CheckboxGroup`](../guide/gallery.md#part-checkboxgroup) | Several visible choices | `name`, `options` |
| [`RadioGroup`](../guide/gallery.md#part-radiogroup) | One of several visible choices | `name`, `options` |
| [`Switch`](../guide/gallery.md#part-switch) | On/off setting | `checked` |
| [`Textarea`](../guide/gallery.md#part-textarea) | Multiline text | `placeholder`, `rows`, `width` |
| [`NumberInput`](../guide/gallery.md#part-numberinput) | Number with bounds or increments | `min`, `max`, `step`, `placeholder`, `width` |
| [`DateInput`](../guide/gallery.md#part-dateinput) | Date entered by hand | `min`, `max`, `placeholder`, `width` |
| [`DatePicker`](../guide/gallery.md#part-datepicker) | Date chosen from a picker | `min`, `max`, `placeholder`, `width` |
| [`TimeInput`](../guide/gallery.md#part-timeinput) | Time of day | `min`, `max`, `placeholder`, `width` |
| [`MultiSelect`](../guide/gallery.md#part-multiselect) | Multiple selections in a selector | `width`, `options` |
| [`FileInput`](../guide/gallery.md#part-fileinput) | Choose a file | `accept`, `multiple`, `width` |
| [`FileUpload`](../guide/gallery.md#part-fileupload) | File upload control | `accept`, `multiple`, `width` |
| [`Accordion`](../guide/gallery.md#part-accordion) | Several collapsible sections | `open`, `items` |
| [`Disclosure`](../guide/gallery.md#part-disclosure) | Toggle one detail panel | `open`, `open when`, `panel` |
| [`Popover`](../guide/gallery.md#part-popover) | Context panel beside an anchor | `anchor`, `placement` |
| [`Tooltip`](../guide/gallery.md#part-tooltip) | Short hint for an anchor | `anchor`, `placement` |
| [`Icon`](../guide/gallery.md#part-icon) | Symbol with a specific meaning | `name` |
| [`Divider`](../guide/gallery.md#part-divider) | Separator between groups | — |

### Width

The ten types listing `width` accept `short`, `medium`, `long` and `full` as relative sizes. The [search field](../../../examples/showcase/event-triggers.html) uses `width: medium`.

- On `Input`, `width: 240px` raises a warning. On `Button`, `width: medium` raises an informational diagnostic for an extension property. Both values are preserved but neither changes the width. See [dimension limits](limitations.md#read-input-widths-in-existing-files).
- An unknown type such as `Widget` raises a warning. A placed `### E-Help Widget` with only `label: Help` can show the word Help without supplying a dedicated control. [Grammar diagnostics and output](grammar.md#structured-item-classification) distinguish preserved extension properties from text retained only in the source.

### Rows and numeric steps

For Textarea, `rows: 4` sets visible rows, without limiting input length. Minimum height can mask small differences. Omitted, nonpositive or nonnumeric values fall back to 3. `2.6` and `6abc` yield 2 and 6 respectively.

On NumberInput use a positive `step` such as `0.5`, or `any` for arbitrary decimals. The HTML default is 1. Values such as `0`, `-1` or `abc` pass through to HTML but give no valid increment. These mistakes in `rows` and `step` do not raise value warnings. Inspect the attributes in classic HTML with browser developer tools. Use [validations](validations.md#common-constraints) for bounds.

### Common Properties

With an `action`, choose `click`, `change`, `focus`, `blur`, `submit`, `open` or `close` for `action event`. It defaults to `submit` for `custom:Form` and `click` otherwise.

For type-specific `width`, see [input width](#width).

<!-- markvspec-generated:reference-elements:start -->
<!-- Generated from packages/core/src/grammar-definition.ts. Edit the definition and run npm run docs:reference. -->

| Item | Classification | Output | Diagnostic | Description |
| --- | --- | --- | --- | --- |
| `marker` | `canonical` | represented | - | Match an element in the diagram to its row in the table. |
| `label` | `canonical` | represented | - | Field name or button caption, e.g. `label: Reserve`. |
| `label src` | `canonical` | represented | - | Source for the label. |
| `placeholder src` | `canonical` | represented | - | Source for the prompt in an empty field. |
| `description` | `canonical` | represented | - | Description in the screen element summary. |
| `help` | `canonical` | represented | - | Instructions for using the control. |
| `help src` | `canonical` | represented | - | Source for the instructions. |
| `hint` | `canonical` | represented | - | Short input hint. |
| `message` | `canonical` | represented | - | Notification text. On Toast a nonempty message takes precedence over text. |
| `message src` | `canonical` | represented | - | Source for the notification text. |
| `sample` | `canonical` | represented | - | Example value for preview. |
| `source` | `canonical` | represented | - | Fallback source type such as `data`. Put reference expressions in properties such as `value`. |
| `purpose` | `canonical` | represented | - | Why the screen needs this element. |
| `text` | `canonical` | represented | - | Read-only copy, e.g. `text: Saved`. |
| `value` | `canonical` | represented | - | Input value or reference, e.g. `value: ${model.profile.name}`. |
| `src` | `canonical` | represented | - | Resource location, e.g. `src: cover.png`. |
| `format` | `canonical` | represented | - | Display format. The preview may not reproduce it. |
| `initial value` | `canonical` | represented | - | Value initially shown in an input. |
| `required` | `canonical` | represented | - | Marks required input. Define checks and messages separately. |
| `readonly` | `canonical` | represented | - | Prevents editing the value. |
| `optional` | `canonical` | represented | - | Allows omission. |
| `visible when` | `canonical` | represented | - | Condition for showing the element, e.g. `visible when: done`. |
| `hidden when` | `canonical` | represented | - | Condition for hiding the element. |
| `disabled when` | `canonical` | represented | - | Keep visible but disable interaction, e.g. `disabled when: waiting`. |
| `variant` | `canonical` | represented | - | Priority — `primary`, `secondary`, `tertiary` |
| `tone` | `canonical` | represented | - | Intent — `neutral`, `info`, `success`, `warning`, `danger` |
| `validation` | `canonical` | represented | - | Check associated with the element. |
| `input rule` | `canonical` | represented | - | Constraint in the input specification. Nest `max length: 40` here. |
| `error text` | `canonical` | represented | - | Description of an input error. |
| `action` | `canonical` | represented | - | Action ID, e.g. `action: A-Reserve`. |
| `action event` | `canonical` | represented | - | Trigger, e.g. `action event: change`. |

Element type-specific item properties are defined by these contexts.

| Context | Keys |
| --- | --- |
| `element.tab-item.property` | `panel`, `action`, `active when` |
| `element.accordion-item.property` | `panel`, `action`, `open when` |
| `element.action-menu-item.property` | `action`, `tone`, `disabled when` |
| `element.display-value-property` | `value`, `label`, `placeholder`, `text`, `message`, `hint`, `href`, `src`, `alt` |
| `element.display-value-metadata` | `kind`, `source`, `format` |
<!-- markvspec-generated:reference-elements:end -->

Write validation rules and error messages in `## Field Validations`. Element-level `constraints` and `error:` are not current MarkVSpec syntax.

### Display Content Spec

Use the marker and ID to find the element heading in the source.

- **Location and Content** — Match a property such as `label`, `text` or `value` with its value. One element can have separate rows for different locations.
- **Format and Source** — Check `format` and the property’s `kind` and `source`. See [display references](#display-references) for fallback order.
- **Condition** — Check the element’s `visible when` and other conditions along with placement conditions on parent layouts.

Element `description` appears in the screen element summary’s Description column. The [classic PDF Properties table](output.md#rules) lists properties without dedicated columns for form groups, validations, business rules and error codes. It excludes element extensions. Return to [editing elements](../guide/elements.md).

### Element Source Metadata

Element source metadata explains where displayed content comes from. It is
documentation for preview, export, and the generated Display Content Spec; it is
not low-level binding code.

There are two places to write source metadata:

- Element-level `source`: the fallback source type for the element when a
  display property has no nested `kind`.
- Nested display value metadata: attach `kind`, `source`, and `format` under a
  display value property such as `value`, `label`, `placeholder`, `text`,
  `message`, `hint`, `href`, `src`, or `alt`.

Use these source types:

| Type | Meaning |
| --- | --- |
| `fixed` | Literal authored text or value in the spec. This is the default when no source is specified. |
| `i18n` | Translated UI copy or translation key. |
| `data` | Application or model data. Use `sample` or `## Preview Scenarios` when the preview needs a display value. |
| `route` | Route, path, or query parameter. |
| `element` | Value derived from another element, such as `E-EmailInput.value`. |
| `asset` | Image, file, or asset catalog entry. |
| `external` | External URL, service, or content source. |
| `computed` | Derived or formatted value. Pair it with `source` and, when useful, `format`. |

```markdown markvspec-fragment section=elements
### E-DisplayName Text

- label: Display name
  - kind: i18n
- value: Morgan Lee
  - kind: data
  - source: ${data.member.displayName}

### E-EmailInput Input

- label: Email
- value: morgan@example.com
  - kind: data
  - source: ${data.member.email}

### E-ConfirmEmail Text

- value: E-EmailInput.value
  - kind: element
  - source: E-EmailInput.value

### E-Subtotal Text

- value: USD 128.40
  - kind: computed
  - source: ${data.invoice.subtotalCents}
  - format: currency USD
```

When `source: data` is written at element level, preview rendering can use
`sample` or `## Preview Scenarios` to show a representative value. Nested
metadata still wins for each property in Display Content Spec rows, so a single
element can mix `label` from `i18n`, `value` from `data`, and `src` from
`asset`.

### Text, Label, And Value

Use these three properties consistently:

- `text`: visible copy on read-only display elements. Use this for new
  `Heading`, `Paragraph`, `Text`, `Banner`, and `Toast` entries.
- `label`: visible name of a control or link. Use it for `Button`, `Input`,
  `Select`, `Checkbox`, `RadioGroup`, `Switch`, and `Link`.
- `value`: current value, binding name, or sample value for input-like elements. See [when initial value applies](#display-references).

For a new `Heading`, set `level` and `text`. If a heading already has a `label`, as in [Hello Screen](../start/index.md#hello-source), edit its value. To switch to `text`, replace `label`. If you keep both, `label` takes precedence.

### Message Type

Do not use `Message` for new source. It is too broad to tell the preview what
kind of UI is intended.

- Use `Banner` for page or form-level feedback.
- Use `Text` for compact inline messages.
- Use `Paragraph` for longer explanatory copy.
- Use `Toast` for temporary action feedback.

## Display references

Use `value` for input and selection, `text` for read-only copy and `label` for the control name. See [Decisions](../../../examples/showcase/decisions.html).

```markdown markvspec-skip reason=requires-cross-section-context
### E-Name Input

- label: Name
  - kind: i18n
- value: ${model.profile.name}
- sample: Example only

### E-Notice Text

- text: ${rule.notice}
```

A label can also use `${model.profile.caption}`. Origin precedence in the display specification is property `kind`, `computed` for rule results, `data` for model and view references, `fixed` for a literal label alongside a data value, then element `source`. Literal copy defaults to `fixed`. Declare ambiguous origins explicitly. Expressions in `src` describe external sources, including view and data. Direct `${view.*}` refers to declared View Context. Local input and expired entry values are unavailable.

**To check which value appears**, pass the screen specification and a separate JSON file containing the values at that moment to [the CLI’s `evaluate` command](./cli.md#evaluation). Read the result in the terminal. Keep the JSON input separate from the Markdown specification.

Supply `model`, `rule` and `view` in the `evaluate` JSON. A `snapshot` is available only through the rendering API. Neither the source document, VS Code preview nor CLI HTML/PDF accepts this option. Element ID entries in `edits`, including empty strings, override a referenced `value` without writing back. An explicit `initial value` can initialize a control while the table still reports an unknown reference. Scenarios and samples cannot replace it. Inspect Display references for reasons and check parent visibility separately.

The wireframe and state specifications evaluate `${rule.*}` visibility on both parent layouts and elements. Unresolved conditions stay marked as unevaluated. Display references distinguish `${view.*}` values in precedence order: supplied, default sample (sample), then declaration fallback (default).
In [Source Kind Metadata](../../../examples/showcase/source-kind-metadata.html), find marker `4` (`E-DisplayName`) in **Display Content Spec**. On the `value` row, `Content` shows the example value `Morgan Lee` and its source `${data.member.displayName}`. The separate `Source` column gives the category from `kind: data`.

![For marker 4, the label is classified as i18n and the value Morgan Lee as data](../../assets/walkthrough/ref-origin.png)

## Small Example

```markdown markvspec-fragment section=screen
## Elements

### E-ErrorMessage Paragraph

- text: Email or password is incorrect.
- tone: danger

### E-CreateAccount Link

- label: Create account
- href: /signup
```

## Notes

- Use `Heading` with `level: 1..6`, not `H1` or `H2` element types.
- `variant` means priority. It is not a color name.
- `tone` means semantic intent. It is not a raw color.
- Do not write CSS classes, explicit dimensions, pixel values, or raw colors in the primary DSL.
- Connect button behavior to `## Actions` with `action: A-*` instead of embedding behavior directly in the element.
- Use `Text` for compact display text and `Paragraph` for prose.

## Related Pages

- [Place elements in Items](layout.md#items)
- [Sections](sections.md)
- [Actions](actions.md)
- [Validations](validations.md)
- [IDs](ids.md)
- [Source Kind Metadata](../../../examples/showcase/source-kind-metadata.html)
