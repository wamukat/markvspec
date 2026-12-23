# Elements

When adapting a welcome screen for registration, you might want to rename the button or move it above the instructions. To change the wording, [rename the heading and button](#rename-a-heading-and-a-button). To move them, edit the [layout](./layout.md). To collect new information, add a field in both places as shown below.

## Add a field to an existing screen

Open [Hello Screen](../../../examples/editor/hello-screen.html). Keep the existing IDs. To collect an email address above the button, make two edits.

1. Under `#### Items`, insert `- E-Email` immediately before `- E-ContinueButton`.
2. Append this definition to `## Elements`, before `## Actions`.

```markdown markvspec-fragment section=elements
### E-Email Input

- label: Email
```

In the mobile preview, check that Email appears once between the paragraph and Continue. The new field does not send data. If your screen also has a desktop layout, add the same ID to its `Items` and check both widths. Define the field only once.

To replace the field with a phone number instead, change its definition to `### E-Phone Input` and `- label: Phone`. Replace every reference to `E-Email` with `E-Phone`, including both layouts. Check that Email is gone and Phone appears once at each width. For a wording change alone, keep the ID and edit only the label.

## Rename a heading and a button

Open [Hello Screen](../../../examples/editor/hello-screen.html) and edit two lines under `## Elements`.

Start with the original “Hello MarkVSpec” heading and “Continue” button.

![Before editing, the Hello MarkVSpec heading appears above the paragraph and Continue button](../../assets/walkthrough/hello-default.png)

1. Set the `label` of `E-Title` to `Open house registration`. Only the heading changes.
2. Set the `label` of `E-ContinueButton` to `Register`. The new button label appears below the paragraph.

![Open house registration and Register replace the original labels while the paragraph stays the same](../../assets/walkthrough/hello-labels-en.png)

To change the paragraph as well, replace the `text` under `E-Lead` with `Reserve a place at our open house.` Leave the explanation under `# SCR-HELLO Hello Screen` alone. That paragraph describes the specification for reviewers. Only `E-Lead` supplies the paragraph in this wireframe. Keep the IDs and `action` unchanged. The button still follows the original action. Renaming it does not submit a registration. Choose **Download** to keep your copy before using **Reset**. To move the button, edit the [layout](./layout.md).

Hello Screen uses `label` for its existing heading. For a new heading, use `level` and `text` as shown below. Keep `label` for the button name.

<div id="concept"></div>

## Choose an element type by its role

Types such as `Heading` and `Button` describe roles. Leave colors and fonts to the implementation. The next excerpt shows a heading and a button from a separate sign-in screen.

<div id="minimal-example"></div>

Use `variant` to signal priority and `tone` for meaning such as warning or danger. A change of palette then leaves the role of the main action clear.

## Example: Define a login heading and button

```markdown markvspec-skip reason=requires-action-definitions
## Elements

### E-Title Heading

- level: 1
- text: Sign in

### E-SignInButton Button

- label: Sign in
- variant: primary
- action: A-SubmitLogin
```

This example defines only a heading and a primary button. The `action` property connects the button to an action in the `Actions` section, so the visible control and the behavior stay linked.

<div id="common-patterns"></div>

## Separate element properties from validation rules

- Use `Heading` with `level: 1..6` for headings.
- Use `Text` for short labels and values.
- Use `variant` for priority and `tone` for semantic intent.
- Keep input label, placeholder, type, initial value, and min/max metadata on the input element.
- Put validation rules and error messages in `## Field Validations`.
- Add `action: A-*` to buttons and links when they trigger behavior.
- Express warning, error, and success semantics with `tone`, not raw colors.
- Do not use types such as `H1` or `H2`; use `Heading` plus `level`.

<div id="choose-display-values-in-080"></div>

## Bind labels and values to data

Start with the first part of the reference. For a screen value (`model`), look up the field and its source in `Screen Data`. For a decision (`rule`), find the matching result under `Business Rules` → `Results`.

In [Decisions](../../../examples/showcase/decisions.html), `E-Name` uses `label: ${model.profile.caption}` for the caption and `value: ${model.profile.name}` for the input value. `E-Message` uses `text: ${rule.notice}` for its body. To change just the label, follow `profile` in `Screen Data` to the registration response and check `caption`. Leave `name` unchanged.

- Use a single reference as the entire value. Omit `source` when the origin is clear. Keep translation and formatting metadata.
- Preserve external template expressions in `src` until you know their meaning. A `sample` illustrates the display and cannot supply a missing input.
- Setting `value` does not submit edits. Describe the destination and request parameters in [Actions](./actions.md).

[Display property reference](../reference/elements.md)

## Add a description for reviewers

Add `- description: Submit credentials to start authentication` to
`E-SignInButton`. Its label stays `Sign in`. In VS Code preview, HTML and PDF,
find the marker or ID in the relevant State View.

| Where you write `description` | Where to read it |
| --- | --- |
| Element `E-*` | Element Summary → Description |
| [Layout](./layout.md) `L-*` | Layouts → Overview |

Check required flags and conditions in Input Form Spec, and labels and values
in Display Content Spec. If a later state omits a repeated description,
look at the first state that showed it.

## Example: Input And Error Banner

```markdown markvspec-skip reason=requires-action-definitions
## Elements

### E-EmailInput Input

- label: Email
- placeholder: name@example.com
- type: email
- input rule:
  - type: email

### E-ErrorBanner Banner

- tone: danger
- text: Email address is required.
- visible when: auth-error

### E-SubmitButton Button

- label: Continue
- variant: primary
- action: A-Submit
```

Input metadata stays on `E-EmailInput`, while validation rules belong in `## Field Validations`. The error banner uses `tone: danger` and a state condition. This lets preview and review show which UI part matters in each state.

## Next Reading

- [Properties by type](../reference/elements.md#common-types) and [Display Content Spec columns](../reference/elements.md#display-content-spec)

- [Actions](./actions.md)
- [Validation](./validation.md)
- [Source Kind Metadata](../../../examples/showcase/source-kind-metadata.html)
- [Reference](../reference/index.md)
