# Layout

To move a button and keep its wording, reorder the IDs in the layout’s `Items` list.

## Move a button above a paragraph

Start with the original file. If you edited it, choose **Download** to keep a copy before **Reset**. In [Hello Screen](../../../examples/editor/hello-screen.html), find `#### Items` under `## Layout: mobile`. Move `- E-ContinueButton` between `- E-Title` and `- E-Lead`.

**Before moving the button.** In a vertical `stack`, read the IDs in `Items` from top to bottom. The paragraph comes before “Continue”.

```markdown markvspec-skip reason=requires-element-definitions
#### Items

- E-Title
- E-Lead
- E-ContinueButton
```

![The heading, paragraph and Continue button in that order](../../assets/walkthrough/hello-default.png)

**After moving the button.** Moving only the `E-ContinueButton` line puts the button directly below the heading.

```markdown markvspec-skip reason=requires-element-definitions
#### Items

- E-Title
- E-ContinueButton
- E-Lead
```

![The heading, Continue button and paragraph in that order](../../assets/walkthrough/hello-moved.png)

You left `## Elements` alone, so the button still says “Continue”. If you’re editing your file from [First Screen](../start/first-screen.md), it still says “Next”. To rename it, see [Elements](./elements.md).

<div id="two-viewports"></div>

## Stack on a phone and arrange in a row on a computer

Keep the same email and phone fields, but place them side by side when there’s more room. A **viewport** names the area you’re designing for. Use one viewport if the arrangement stays the same.

1. Make sure the [MarkVSpec extension](../start/index.md#step-1-install-the-extension) is installed in VS Code. Save the example below as a new file named `contacts.vspec.md`.
2. Press **F1** and select `MarkVSpec: Open Preview`. Widen the preview if the contents list on the right is hidden.
3. Under **State Views**, select **Viewport mobile** and then **Viewport desktop**. Keep the state at `idle` in both views.

```markdown markvspec
---
id: SCR-CONTACTS
type: screen
title: Contacts
locale: en
---

# SCR-CONTACTS Contacts

## States

- idle*

## Layout: mobile

### L-Phone

- stack

#### Items

- E-Email
- E-Phone

## Layout: desktop

### L-Wide

- row
- gap: xl

#### Items

- E-Email
- E-Phone

## Elements

### E-Email Text

- value: Email

### E-Phone Text

- value: Phone
```

**Phone** — `stack` places Phone below Email.

![VS Code shows Email above Phone with Viewport mobile selected in the contents list](../../assets/walkthrough/contacts-mobile.png)

**Computer** — `row` places Phone to the right of Email. `gap: xl` adds space between them.

![Viewport desktop shows Email and Phone side by side in the same state](../../assets/walkthrough/contacts-desktop.png)

Both `Items` lists refer to `E-Email` and `E-Phone`. Change `value: Phone` to `value: Tel` in `Elements` and save. Both views now say Tel. To reverse the order on the computer alone, reorder the IDs only in the `Items` list under `L-Wide`.

Resizing the preview does not switch layouts automatically. Choose the breakpoint when you implement the screen. See [viewport names and selection](../reference/layout.md#viewport).

<div id="concept"></div>

## Group related content with L-*

Use `L-*` layout groups for meaningful units such as forms, headers, lists, detail areas, and message areas. Use `stack` for vertical groups, `row` for horizontal groups, `grid` for grid-like groups, and `inline` for compact inline groups, then use `Items` to state which elements or subgroups belong inside the group.

To keep a side menu beside the main content, add `- wrap: false` to the outer layout, below `- row` and before `#### Items`. This keeps its direct children on one line. Use a separate `row` with default wrapping for the footer buttons. Paragraphs within the main content can still wrap. Check the arrangement in a narrow viewport in **State Views**. See [layout properties](../reference/layout.md#properties).

Try nesting a group in a copy of Contacts before switching to another example. Under `L-Phone`, replace both `Items` entries with a single `- L-Details`. Insert this definition immediately **before** `## Layout: desktop`.

```markdown markvspec-skip reason=requires-layout-context
### L-Details Contact details

- stack

#### Items

- E-Phone
- E-Email
```

Save and check the mobile view. The phone now appears above the email address. The desktop layout keeps its own order. If the mobile view is empty, check the parent’s `- L-Details` line and the child’s two IDs. This example fits in one screen file.

For a search field and button, try [grouping only the search controls](./library-deliver.md#move-the-search-button-to-the-right-on-wide-screens) with the files from the [library exercise](./library.md). For a group with its own file and states, see [partial updates](./partial-updates.md).

The next excerpt shows just the layout of a separate login form.

<div id="minimal-example"></div>

## Example: Stack the fields of a login form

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

<div id="common-patterns"></div>

## Set the order and labels in Items

- Use `L-*` IDs for layout groups.
- Use `Items` to connect labels with element IDs.
- Do not write raw width, height, pixel values, or CSS class details.
- Write large screen regions first, such as `L-Page`, `L-Header`, `L-Main`, and `L-Aside`.
- If nesting becomes deep, keep only the groups that users would recognize as meaningful.
- Describe responsive behavior as layout intent, such as `mobile` or `desktop`, instead of CSS breakpoints.
- Prefer one placement per element within each viewport. If it appears only in certain states, describe the state condition.

## Reading a screen that uses a template

To reuse a menu across screens, [combine a template and a screen](./templates.md).

Open [Responsive Slot Page](../../../examples/showcase/responsive-slot-page.html) and compare what fills the same slot in each viewport.

| Viewport | Source heading | Displayed text |
| --- | --- | --- |
| `mobile` | `## Slot: content` | Mobile overview |
| `desktop` | `## Slot: content: desktop` | Desktop overview |

If a heading is missing, trace parent conditions and IDs in the [composed tables](../reference/layout.md#composition). If the frame appears with the wrong heading, check [slot selection](../reference/sections.md#slots). In VS Code, show repeated content to see rows hidden in later states.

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
