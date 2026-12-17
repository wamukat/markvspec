# Layout

To move a button and keep its wording, reorder the IDs in the layout’s `Items` list.

## Move a button above a paragraph

In [Hello Screen](../../../examples/editor/hello-screen.html), find `#### Items` under `## Layout: mobile`. Move `- E-ContinueButton` between `- E-Title` and `- E-Lead`.

The heading now comes first, followed by the button and the paragraph. The button still says “Continue” because you left `## Elements` alone. To rename it, see [Elements](./elements.md).

## Concept

Use `L-*` layout groups for meaningful units such as forms, headers, lists, detail areas, and message areas. Use `stack` for vertical groups, `row` for horizontal groups, `grid` for grid-like groups, and `inline` for compact inline groups, then use `Items` to state which elements or subgroups belong inside the group.

The next excerpt shows just the layout of a separate login form.

## Minimal Example

```markdown markvspec-skip reason=requires-element-definitions
## Layout: mobile

### L-Form Login Form

- stack
- gap: sm

#### Items

- "Email": E-EmailInput
- "Password": E-PasswordInput
- "Submit": E-SignInButton
```

This example defines a login form as one layout group and fixes the order of the fields with `Items`. Attach labels to element IDs. List a subgroup by ID alone. See [Items syntax](../reference/layout.md#items) and [layout defaults](../reference/layout.md#modes).

![Responsive Profile layout preview](../../assets/vscode-previews/responsive-profile-vscode-preview.png)

## Common Patterns

- Use `L-*` IDs for layout groups.
- Use `Items` to connect labels with element IDs.
- Do not write raw width, height, pixel values, or CSS class details.
- Write large screen regions first, such as `L-Page`, `L-Header`, `L-Main`, and `L-Aside`.
- If nesting becomes deep, keep only the groups that users would recognize as meaningful.
- Describe responsive behavior as layout intent, such as `mobile` or `desktop`, instead of CSS breakpoints.
- Prefer one placement per element. If it appears only in certain states, describe the state condition.

## Reading a screen that uses a template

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

## Reading visibility conditions by placement

In State Views, the Condition column of Input Form Spec and Display Content Spec
lists ancestor groups under **Layouts** alongside the element's own conditions.
For example, `A (L-Form) → L-Name` means both the outer `L-Form` and the inner
`L-Name` constrain visibility. Look up each marker or ID in the Layouts table
of the same view for the full `visible when` and `hidden when` conditions.
Intermediate groups without visibility conditions are omitted.

If an element appears in several places, each distinct combination of ancestor
conditions for visible placements in the current viewport and state has its own
line. **always** under Layouts means that placement has no ancestor visibility
conditions.

To show the form only while editing, write `- visible when: editing` before `#### Items` in `L-Form`. If a control is disabled, check both the element and its parents. See [how parent and child conditions combine](../reference/layout.md#conditions).

## P-* Presentation Panels

`P-*` is a presentation panel. Use it when the group is not a meaningful UI
region for reviewers, but only a visual arrangement helper, such as placing two
form fields on the same row.

```markdown markvspec-skip reason=requires-layout-context
### L-ProfileForm Profile form

- stack

#### Items

- P-NameFields
- "Email": E-EmailInput

### P-NameFields Name fields

- row
- gap: sm

#### Items

- "First name": E-FirstNameInput
- "Last name": E-LastNameInput
```

Use `L-*` for meaningful groups that reviewers can identify. A `P-*` panel arranges children without adding a frame or layout marker. To hide the whole form, put the condition on `L-ProfileForm`. See [panel restrictions](../reference/layout.md#groups).

See [Presentation Panel](../../../examples/showcase/presentation-panel.html)
for a small example where `P-NameFields` arranges two fields without adding a
visible panel marker.

## Example: Split Page Structure

```markdown markvspec-skip reason=requires-element-definitions
## Layout: mobile

### L-Page Settings Page

- stack
- gap: md

#### Items

- L-Header
- L-Content
- L-MessageArea

### L-Header Header

- row
- align: center

#### Items

- "Title": E-Title
- "Save": E-SaveButton

### L-Content Content

- stack
- gap: sm

#### Items

- "Name": E-NameInput
- "Email": E-EmailInput

### L-MessageArea Status

#### Items

- E-Status
```

Start from the large `L-Page`, then split the page into header, content, and message areas. This keeps the screen structure readable without committing to implementation class names or CSS grid details.

## Next Reading

- [Elements](./elements.md)
- [States](./states.md)
- [Responsive Profile](../../../examples/showcase/responsive-profile.html)
- [Layout rules and warnings](../reference/layout.md)
- [Reference](../reference/index.md)
