# IDs

<!-- markvspec-coverage:reference.page.ids -->

In `### 5:E-SignInButton Button`, `5` is the preview marker and `E-SignInButton` is the ID. Write `- E-SignInButton` in `Items` even if you change the wording or renumber the marker.

Keep the ID stable. If you must rename it, update layout, action and validation references together.

## Prefixes

| Prefix | Target | Example |
| --- | --- | --- |
| `SCR-*` | Screen | `SCR-LOGIN` |
| `L-*` | Layout group | `L-LoginForm` |
| `P-*` | Presentation-only panel | `P-NameFields` |
| `E-*` | Element | `E-EmailInput` |
| `A-*` | Action | `A-SubmitLogin` |
| `R-*` | Rule | `R-CanSubmit` |
| `TPL-*` | Template | `TPL-ACCOUNT-SHELL` |
| `PRT-*` | Partial | `PRT-ACCOUNT-SUMMARY` |
| `F-*` | Form group | `F-LoginForm` |
| `V-*` | Validation | `V-LoginForm` |
| `ERR-*` | Error code | `ERR-SAVE` |

`P-*` can be used inside `Items`, but it is not a semantic layout ID. Preview
does not show layout chrome or layout markers for it; it only arranges child
items. Use `L-*` when the region needs a `target`, visibility, disabled state,
or partial host behavior.

### Characters in headings and references

After `E-`, `L-`, `P-`, `F-`, `A-`, `V-`, `R-` or `ERR-`, use one or more Unicode letters, numbers or ASCII hyphens. IDs are case-sensitive. For screen and template names, use [ASCII letters, digits, hyphens or underscores](grammar.md#lexical-tokens).

In [Hello Screen](../../../examples/showcase/hello-screen.html), change both `### 1:E-Title Heading` and `- E-Title` under `Items`.

| New ID | Heading | Items |
| --- | --- | --- |
| `E-表題` or `E-Page-Title` | Recognized as a Heading | Placed |
| `E-Page_Title` or `E-` | Warning for the underscore or missing name | Unsupported item warning |
| `E-Page Title` | The ID ends at `E-Page` and the type `Title Heading` triggers a warning | Unsupported item warning |

In `E-EmailInput.value` the ID ends before the period. The suffix reads the field value.

## Marker-Prefixed Headings

After the ID include the element type or action name, as shown in the first two headings below.

A marker before the ID has 1–12 ASCII characters. Start with a letter or digit, then use letters, digits, `_` or `-`. Both `1` and `A23456789012` work. `_2`, `-2` and `A234567890123` trigger warnings.

```markdown markvspec-skip reason=requires-elements-context
### 5:E-SignInButton Button

### A1:A-SubmitLogin Submit login

### L1:L-LoginForm Login form
```

The part before `:` is the marker shown in preview. The stable ID is the part
after `:`. Use the stable ID in references such as `Items`, `action`, `target`,
and `navigate`.
Write `P-*` panels without a marker prefix, such as `### P-NameFields Name fields`.

You can omit the marker when you do not need preview labels:

```markdown markvspec-fragment section=elements
### E-SignInButton Button
```

### Match a wireframe element to its table row

Open the [minimal Markdown example](../guide/markdown-model.md#minimal-example) in the VS Code preview or an HTML export. Find the row for `Hello` in **Display Content Spec** and read its first cell.

| Source heading | Wireframe marker | Marker/ID cell | Items reference |
| --- | --- | --- | --- |
| `### 1:E-Title Heading` | `1` | `1` and `E-Title` | `- E-Title` |
| `### E-Title Heading` | `E-Title` | `E-Title` and `E-Title` | `- E-Title` |

The outlined reference chip in this cell shows the wireframe marker followed by the element ID. If you omit the marker, the ID takes its place. Both copies of the ID refer to the same element. In HTML this link opens **State Views** in the same document.

<div id="syntax-you-can-write"></div>

## Trace layout, element and action references

This excerpt shows the references within a screen.

```markdown markvspec-skip reason=requires-validation-context
---
id: SCR-LOGIN
type: screen
title: Login
---

## Layout: mobile

### L-LoginForm Login form

#### Items

- E-EmailInput
- E-SignInButton

## Elements

### 5:E-SignInButton Button

- label: Sign in
- action: A-SubmitLogin

## Actions

### A1:A-SubmitLogin Submit login
```

In the HTML output for a screen using these definitions, `5` beside the button comes from `### 5:E-SignInButton Button`. The `A1` marker belongs to the action.

![Sign in button with element marker 5 and action marker A1](../../assets/walkthrough/ref-sign-in.png)

Find `5` in **Display Content Spec**. The ID beside it, `E-SignInButton`, is the one to list in `Items`.

![Marker/ID pairs 5 with E-SignInButton on the Sign in row](../../assets/walkthrough/ref-markers.png)

## Small Example

```markdown markvspec-skip reason=requires-elements-context
### 1:E-RememberMe Checkbox

- label: Remember me

### A1:A-ToggleRememberMe Toggle remember me

#### P1: Process Toggle remembered state
- state: idle
```

## Sharing IDs across viewports

In [Login](../../../examples/showcase/login-basic.html), both `mobile` and `desktop` define `L3:L-MessageArea`. Each layout places the same `E-EmailInput`, defined once in Elements.

- Changing `## Layout: desktop` to `## Layout: mobile` duplicates the layout ID in one viewport (error) and repeats the marker (warning). Restore the viewport.
- Changing only one heading to `L9:L-MessageArea` triggers a warning about inconsistent markers. Restore `L3` in both layouts.

## Notes

- IDs are for references; `label` and `text` are for display.
- Write IDs with an uppercase prefix and a meaningful name.
- Define an element or action once per file and a layout ID once per viewport.
- `Items`, `action`, `target`, and `navigate` refer to IDs, not preview markers.
- After renaming an ID, search the entire folder for old references. Save and check Problems in VS Code.
- Do not mix raw routes, CSS classes, or database primary keys into IDs.

## Related Pages

- [Place elements in Items](layout.md#items)
- [File Format](./file-format.md)
- [Sections](./sections.md)
- [Elements](./elements.md)
- [Actions](./actions.md)
- [Hello Screen](../../../examples/showcase/hello-screen.html)
