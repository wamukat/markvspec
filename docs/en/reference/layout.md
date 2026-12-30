# Layout

<!-- markvspec-coverage:reference.page.layout -->

A layout sets the position and order of elements on a screen. To move a button above a paragraph in a vertical stack, reorder the IDs in `Items`. The [element definitions](elements.md) stay the same.

For each [viewport](#viewport), define [groups](#groups) and specify their [layout modes](#modes) and [items](#items). To practice reordering, [move a button in Hello Screen](../guide/layout.md#move-a-button-above-a-paragraph).

To display the same layout for each item in a list, [repeat the layout for each data row](#repeat-layout).

If an element you placed does not appear, [check what might be hiding it](#when-an-element-is-missing).

## Viewport

In `## Layout: mobile`, `mobile` names a layout for a particular viewing area. You can choose names such as `desktop` or `tablet`. The [grammar for `name`](grammar.md) uses one or more ASCII letters, digits, hyphens or underscores.

- When a viewport is requested by name, an exact match takes precedence. Otherwise the first viewport with a group in source order is used. Requesting `tablet` when only `mobile` and then `desktop` are defined selects `mobile`.
- Omitting the name in `## Layout` causes a [warning and skips the groups in that section](#when-an-element-is-missing).

Names set no CSS breakpoints. VS Code lists the layouts separately in State Views. [Compare two arrangements of the same elements](../guide/layout.md#two-viewports).

## Groups

In `### L1:L-LoginForm Login form`, `L1` is an optional preview marker. Refer to the group as `L-LoginForm` in `Items`. See [IDs and markers](ids.md#marker-prefixed-headings).

- `### L-Form` defines a meaningful region. Use it for visibility and enablement conditions, action targets and [partial hosts](../guide/partial-updates.md).
- `### P-NameFields` only arranges children. It has no frame or layout marker. A marker is ignored with a warning. Hosting a partial, targeting this panel in an action or using `visible when`, `hidden when`, `disabled when` or `enabled when` on it is an error. See [two fields on one row](../guide/layout.md#p--presentation-panels).

## Items

Write the mode and properties before `#### Items`. Under it, list children in display order without indentation. To nest groups, reference another group in the same viewport.

```markdown markvspec-skip reason=requires-element-definitions
## Layout: mobile

### L-Form

- stack
- gap: sm

#### Items

- "Email": E-Email
- L-Actions

### L-Actions

- row
- align: center
- justify: end

#### Items

- E-Save
```

| Item | Meaning |
| --- | --- |
| `- E-Save` | Place an element by ID. |
| `- "Email": E-Email` | Label an element at this placement. Only `E-*` takes this form. |
| `- L-Actions`, `- P-NameFields` | Place a group or panel by ID alone. Replace `- "Actions": L-Actions` with `- L-Actions` to fix a field mapping warning. |
| `- slot: content` | In a template, place the named slot for screen content. |

Prefer one placement per element. For multiple visible placements, State Views lists distinct combinations of ancestor visibility conditions separately. See [reading conditions by placement](../guide/layout.md#reading-visibility-conditions-by-placement).

## Modes

Use one standalone bullet. Omitting it gives `stack`. An unknown mode such as `- carousel` raises `Unknown layout kind`. Replace it with a supported mode.

| Bullet | Standard preview |
| --- | --- |
| `- stack` | Vertical, one item after another |
| `- row` | Horizontal, wrapping as needed |
| `- grid` | Two columns for labels and fields |
| `- inline` | Compact horizontal group within a line |

## Properties

These values describe the built-in preview styles. For example, validation accepts `gap: huge`, which has no matching gap style.

| Key | Values and effect |
| --- | --- |
| `gap` | `xs`, `sm`, `md`, `lg`, `xl` increase spacing between children. |
| `align` | `start`, `center`, `end`, `stretch` align items across the direction of a row or stack. In a row, `align: center` centers vertically. |
| `justify` | `center`, `end`, `between`, `around` distribute space along a row or stack. In a row, `justify: end` moves items to the horizontal end. |
| `wrap` | For `row` only. `true` (the default) allows items to wrap. `false` keeps the direct children on one line. |
| `overlay` | `area` covers the enclosing positioned area. `screen` covers the viewport. |
| `variant` | `navigation` gives a stack an `sm` gap unless a supported gap is set. |
| `columns` | Recognized metadata. Even with `columns: 3`, the standard grid stays at two columns. |
| `purpose`, `description` | Document intent without changing the arrangement. |

Write `- wrap: false` below `- row`, before `#### Items`. Text within a child and rows nested inside the outer row can still wrap. Content may extend beyond the available width in a narrow preview. Validation reports a diagnostic for `wrap` on another mode or with a value other than `true` or `false`.

See [Grammar](grammar.md#layout-metadata-properties) for all keys. Unknown keys are preserved with an informational diagnostic.

<div id="repeat-layout"></div>

<div id="repeat-a-layout-for-each-data-row"></div>

## Repeated layouts

When the number of questions or interests varies, define the layout for one item and add `repeat:`. Point `src` at the row list and use `description` to record where the data comes from and any preprocessing.

```markdown markvspec-skip reason=requires-cross-section-context
### L-Question One question

- stack
- repeat:
  - src: ${data.questions}
- description: Questions after retrieval and normalization.

#### Items

- E-QuestionText
- E-Answer
```

A layout can repeat at one level. A missing source or a nested layout repetition triggers a diagnostic.

### Row values and references

Inside the repeated layout, `text`, `label`, `checked` and `visible when` can refer to the current row with `${row.fieldName}`. Write `text: ${row.questionContent}` to show the current question and `visible when: ${row.requiredCode} = "1"` to show a required badge when that code is the string `"1"`. Numbers and booleans are distinct values. Each repeated layout has its own rows. The specification keeps the same element and layout IDs for every instance.

Use [dynamic ChoiceGroup options](elements.md#choice-group) for the options inside a question. Provide [scenario rows](sections.md#repeat-scenario-rows) to see the layout with example data. If a button is enabled only when there are rows, declare the relevant states and visibility or availability conditions in the specification.

<div id="row-placement"></div>

<div id="find-the-repeated-layout-that-owns-a-control"></div>

### Control placement in repeated layouts

Trace the element ID through the composed `Items` and their child layouts. A definition under `Elements` alone gives it no placement. Text in a Table cell also gives it no placement. Check each viewport separately. In [Messages](../../../examples/showcase/message-row-navigation.html), the repeated links are placed in the mobile layout, while the desktop Table describes the link column as text.

For [`row from`](actions.md#row-from), two different repeated placements of the triggering element in one viewport make its origin ambiguous. When the element is absent from a viewport, the action details report the unverified placement for that view. To [match a field error to a repeated row](actions.md#match-by), the input needs one placement inside a repeated Layout in each viewport. Multiple placements, an absent input or an input outside a repeat lead to a diagnostic for the affected viewport.

## Conditions

For a normal wireframe, the preview checks each group on the path to the element. Here the screen declares `editing`, `saving` and `closed`.

```markdown markvspec-skip reason=requires-layout-context
### L-Form

- visible when: editing
- visible when: saving
- hidden when: closed
- disabled when: saving

#### Items

- L-Actions

### L-Actions

- enabled when: editing
- enabled when: saving

#### Items

- E-Save
```

- **Visibility.** If a group has `visible when` entries, any one match suffices. Any matching `hidden when` overrides them. A hidden parent hides its descendants even if a child matches. In `closed`, the button disappears.
- **Enablement.** Among evaluable `enabled when` entries, at least one must match if any exist. A matching `disabled when` takes priority. In `editing` the button is enabled if the element allows it. In `saving`, the parent disables it even though `L-Actions` matches.
- **Emphasis.** A matching `selected when` changes the border and `active when` adds an inner outline. Neither condition enables or reveals a group.

Free text such as `visible when: user has permission` leaves the group visible unless another restriction hides it. The same unevaluated text cannot trigger `hidden when` or `disabled when` and is excluded from the `enabled when` test. Use a declared [state](../guide/states.md) such as `saving` for a reproducible check.

In the **Layouts** table for this example, trace `E-Save` through `L-Actions` to `L-Form` in the `Setting/Items` column. Check the parent’s `hidden: closed` in the next column.

![L-Form is hidden in closed. Its child L-Actions contains E-Save](../../assets/walkthrough/ref-conditions.png)

In **State Views**, compare the wireframes for the same viewport. Look for `E-Save` in `editing` and `saving`. It should be disabled in `saving` and absent in `closed`.

For a layout or an element, put each alternative on its own line. Suppose you declare `idle`, `submitting` and `accepted`. With `visible when: idle, submitting`, the preview leaves the whole condition unevaluated, so the form can remain visible in `accepted`. Look for “Preview cannot evaluate the comma-separated states” in VS Code’s **Problems** panel or [CLI validation](cli.md#validate). This warning (`condition.commaSeparatedStates`) applies when every item names a declared state and the entire value is not itself a state name.

Replace the line on the form with the two visibility conditions below. Keep the form disabled while sending.

```markdown markvspec-skip reason=requires-layout-context
- visible when: idle
- visible when: submitting
- disabled when: submitting
```

Check that the warning clears and the form disappears in `accepted`. A missing warning alone does not prove that the preview evaluated the condition.

<div id="when-an-element-is-missing"></div>

## Missing elements

If a control is missing, check the [viewport](#viewport), its [placement](#items) and its [parents’ conditions](#conditions).

A bare `## Layout` is recognized as a section but raises `layout.missingViewport`. Each valid group heading beneath it raises `layout.groupIgnoredWithoutViewport`. All groups and their items up to the next section are ignored. Add the viewport to the section heading.

A bare `- Save` raises `layout.unsupportedItemsEntry`. Use `- E-Save` under `#### Items` and define the element. A missing target is an error. If rendering encounters a cycle such as `L-A → L-B → L-A`, it shows `Layout cycle skipped: L-A` at the repeated group. Remove the back reference.

## Composition

In State Views, VS Code and HTML/PDF exports use the template shell with the
screen’s slot content for the selected state and viewport. The **Layouts**
table includes the visible shell groups as well as the slot groups. Use
their IDs to look up the parent conditions, even across a slot boundary.

**Input Form Spec** includes visible controls from both documents.
**Display Content Spec** includes their display values and labels, so an
input with a label can appear in both tables. Text that is visible only in
one state appears in that state's table. In VS Code, show repeated content
to inspect unchanged rows in later states. Basic Info and History describe
the screen itself. Open the template to read its revision history.

See [slot selection](sections.md#slots) and [the template walkthrough](../guide/templates.md).

## Partial Host

In [Profile Home](../../../examples/showcase/profile-page-with-template.html), `L-ProfileSummaryHost` embeds the partial declared in [Front Matter](file-format.md#template).

```markdown markvspec-skip reason=requires-cross-section-context
### L2:L-ProfileSummaryHost Profile summary host

- stack
- partial:
  - id: PRT-PROFILE-SUMMARY
  - states:
    - idle: loaded
    - fetching: fetching
    - fetch-error: fetch-error
```

Map each parent state on the left to a child state on the right, even for identical names. Parent `idle` selects child `loaded`. A child name such as `typo` triggers a warning on the mapping line. Without a valid mapping the child falls back to its `default-state`, then the initial state marked `*`, then its first state. A baseline scenario named after the selected child state supplies sample values. Compare this with the response target in [Partial Updates](../guide/partial-updates.md).
