# Sections

<!-- markvspec-coverage:reference.page.sections -->

A `##` section tells the parser how to read the headings and bullets that follow. For example, define a button in `## Elements` and list its ID in `Items` under `## Layout: mobile` to place it on the mobile screen.

- **Placement and display.** Use [states](#states) for changes in the screen, [slots](#slots) for content inside a shared frame and [scenarios](#preview-scenarios) for review cases.
- **Display choices.** Declare values in [View Context](#view-context) and name a [sample](#view-context-samples) for review.
- **Input and actions.** Group fields in [forms](#form-groups), define [checks](#field-and-cross-field-validations) and use [events](#events) for triggers such as page load.
- **References.** Check [scope](#reference-declarations-and-scope) to see which values survive a process step.

Start with the [section map](structure.md#sections). Write `## Layout: mobile` or another named viewport. A bare `## Layout` triggers a warning and its contents are ignored. See [Layout](./layout.md) for placement rules. The table after the excerpt gives the recommended order. Include only the sections you need.
For ordering warnings and missing fields, see [file diagnostics](./file-format.md#diagnostics).

<div id="syntax-you-can-write"></div>

## Section order with state and layout examples

```markdown markvspec-skip reason=requires-cross-section-context
## States

- idle*
- loading
- error

## Layout: mobile

### L-Page Page layout

- stack
- gap: md

#### Items

- E-Title
- E-Submit
```

MarkVSpec recognizes these top-level sections.

<!-- markvspec-generated:reference-sections:start -->
<!-- Generated from packages/core/src/grammar-definition.ts. Edit the definition and run npm run docs:reference. -->

| Section | Heading Pattern | Order |
| --- | --- | --- |
| `## States` | `"States"` | 1 |
| `## Layout` | `"Layout" \| "Layout:" viewport` | 2 |
| `## Slot` | `"Slot:" slot_name [":" viewport]` | 2 |
| `## Slots` | `"Slots"` | 3 |
| `## Elements` | `"Elements"` | 4 |
| `## Form Groups` | `"Form Groups"` | 5 |
| `## Entry Points` | `"Entry Points"` | 6 |
| `## Events` | `"Events"` | 6 |
| `## Actions` | `"Actions"` | 7 |
| `## Screen Data` | `"Screen Data"` | 8 |
| `## View Context` | `"View Context"` | 9 |
| `## View Context Samples` | `"View Context Samples"` | 10 |
| `## Preview Scenarios` | `"Preview Scenarios"` | 11 |
| `## Field Validations` | `"Field Validations"` | 12 |
| `## Cross-field Validations` | `"Cross-field Validations"` | 13 |
| `## Validations` | `"Validations"` | 14 |
| `## Business Rules` | `"Business Rules"` | 15 |
| `## Error Codes` | `"Error Codes"` | 16 |
| `## History Fields` | `"History Fields"` | 17 |
| `## History` | `"History"` | 18 |

Recommended section order: `States, Layout:<viewport>/Slot:<name>, Slots, Elements, Form Groups, Entry Points, Events, Actions, Screen Data, View Context, View Context Samples, Preview Scenarios, Field Validations, Cross-field Validations, Validations, Business Rules, Error Codes, History Fields, History`

`## Notes` and `## Open Questions` contain free-form prose. They appear as supplementary text in HTML, outside the wireframe.
<!-- markvspec-generated:reference-sections:end -->

## States

List state names under `## States`. Append markers only in the declaration. Use the plain names in action cases, [visibility conditions](./layout.md#conditions) and previews.

```markdown markvspec-fragment section=screen
## States

- before-load+
- loading*
- idle
- error
```

- **Initial state.** Mark one state with `*` for the first display. If you declare states but omit the marker, validation warns and the first state other than the pre-initial state becomes initial. Marking multiple states also triggers a warning.
- **Pre-initial state.** For a [`page.load` event](#events), mark the starting point before display with `+`. Omitting it triggers a warning only if you use `page.load`. Marking multiple states with `+` triggers a warning and only the first counts for entry checks.

Here the action called by `page.load` should include `before-load` in `From` and transition from there to `loading`. Each omission triggers a warning. See [when to split states](../guide/states.md).

## Form Groups

Use `## Form Groups` when several inputs are validated or submitted together.

```markdown markvspec-skip reason=requires-cross-section-context
## Form Groups

### F-LoginForm Login form

- fields:
  - E-EmailInput
  - E-PasswordInput
- submit: A-SubmitLogin
```

Use it for login, search, profile, and settings forms. See
[Login Basic](../../../examples/showcase/login-basic.html) and
[Form Submit Flow](../../../examples/showcase/form-submit-flow.html).
In Form Submit Flow, `F-SubmitRequest` lists the email and plan fields and
declares `submit: A-SubmitRequest`. To see which button calls that action,
check `action` on `E-SubmitButton`.

A non-input in `fields` raises a warning. A missing element or an undefined `submit` action is an error. If all listed fields exist but no layout contains them all, including descendants, the validator warns and the preview shows the group only in details. See [cross-field targets](validations.md#targets).

[Match groups to fields in the output](output.md#inputs)

## Events

Use `## Events` to trigger an action on a lifecycle event such as page load. Follow the [action heading](actions.md#action-heading) to its [outcome branches](actions.md#case-and-otherwise).

```markdown markvspec-skip reason=requires-cross-section-context
## Events

- page.load: A-LoadPreferences
```

Both supported names refer to [Actions](./actions.md#blocks) in the same document.

- **Initial page load.** In [Catalog](../../../examples/showcase/catalog.html), `page.load: A-Prepare` checks access in P1 from `before-load+`. Check the [state](#states) marked with `+`, its inclusion in From and a transition to the initial state. Omissions can trigger warnings. An [initial response boundary](./actions.md#initial-response-boundary) can also fail its own checks.
- **Partial rendering.** During a refresh requested by [Profile Home](../../../examples/showcase/profile-page-with-template.html), the [child document](../../../examples/showcase/profile-summary.partial.html) uses `- partial.render: A-BuildProfileSummary` under Events. Its P1 calls a service from `fetching`. The parent does not repeat initialization.

A missing action, an unsupported event like `page.blur` or a user operation like `E-Save.click` is an error. An unsupported name without a dot such as `blur` triggers a warning. Move clicks to the element’s `action`. See [Parallel Initial Load](../../../examples/showcase/parallel-initial-load.html) for multiple calls.

## View Context

Declare a display choice as `### name` under `## View Context`. Use `${view.name}` in conditions. See [Screen Data](../guide/screen-data.md) to distinguish display choices from action inputs.

- Both `type:` and a `values:` list with at least one option are required. Omitting either is an error.
- `type: boolean` accepts only `true` and `false`. Use `type: enum` for choices such as tab names. An enum with just the two options `true` and `false` triggers a warning.
- Append `*` to the default option. Without it the first option is the default. Marking multiple options in one declaration is an error.

## View Context Samples

Under `### sample-name`, write `- ${view.name}: value`. Set `view:` in an additional scenario to the sample name. An undeclared name, a value outside the list or a reference to a missing sample is an error.

In **State Views** for this screen, `idle` and `idle-help` share one state. Only `idle-help` selects `help-open`, so only that view shows the instructions.

```markdown markvspec
---
id: SCR-HELP
type: screen
title: Help
---

# SCR-HELP Help

## States

- idle*

## Layout: desktop

### L-Page Page

- stack

#### Items

- E-Title
- E-Help

## Elements

### E-Title Text

- value: Sign in

### E-Help Text

- value: Enter your email.
- visible when: ${view.open}

## View Context

### open

- type: boolean
- values:
  - false*
  - true

## View Context Samples

### help-open

- ${view.open}: true

## Preview Scenarios

### idle-help

- state: idle
- view: help-open
```

If you omit `view:`, the preview uses the sample named `default` if present. Choices absent from the selected sample use their declared defaults.

## Preview Scenarios

When [comparing views of one state](../guide/scenarios.md), use the `###` name to distinguish baseline data from an additional view. Scenarios do not execute actions.

- **Baseline data.** Match the state name (for example, `### idle`) and omit `state:`. Only `samples:` and `route:` are allowed. This adds no view. Repeating `state: idle` triggers a warning. Naming a different state is an error.
- **Additional view.** Choose a name distinct from all states (for example, `### idle-help`). Set `state:` to an existing state. Omitting it or naming an unknown state is an error. The view inherits baseline data and can override sample and route values.

Additional views also support these keys.

- `before:` places this view before the named state or scenario. A self-reference or unknown target is an error.
- `cases:` lists references of the form `ActionID.process-marker.case-name`. A missing target is an error. If a case transitions to another state on this screen, a mismatch between its destination and `state:` triggers a warning.
- `view:` names a [View Context sample](#view-context-samples).

In either form, a missing element ID referenced by `samples:` is an error. Use `rows:` for `Table` and `List` and a scalar value for other elements. Reversing these triggers a warning.

For example, the baseline below supplies the email address. The additional view overrides it and selects an error case. The route sample assumes a screen route with a `:token` parameter.

Preview Data is the umbrella term for values that MarkVSpec passes to
preview/export rendering. It includes scalar Element display values, Element
`sample rows:`, Preview Scenario `samples:`, Preview Scenario `route:`, and
`## View Context Samples`.

```markdown markvspec-skip reason=requires-cross-section-context
## Preview Scenarios

### idle

- samples:
  - E-EmailInput: alex@example.com

### idle-validation-error

- state: idle
- cases:
  - A-SubmitLogin.P1.invalid
- samples:
  - E-EmailInput: invalid@example
- route:
  - token: expired
```

Use it when a reviewer must see error, empty, dialog, toast, or direct-link
states. `samples:` is Scenario Preview Data for Element-specific values.
`route:` supplies route parameters and fragments. In [Tabs Settings](../../../examples/showcase/tabs-settings.html), the screen declares `route: /settings/tabs`. The scenario supplies `- hash: billing` for `${route.hash}`. A hash needs no `:hash` placeholder, but omitting the screen route triggers `screen route is not defined`. A named path parameter such as `memberId` needs `:memberId` in the path. Removing it can raise warnings for both the sample and expression. These warnings fail `validate --fail-on-warnings`.

See [Scenario Preview Data](../../../examples/showcase/scenario-samples.html)
and [Display Effects](../../../examples/showcase/display-effects.html).

## Field And Cross-Field Validations

Use `## Field Validations` for one input. Use `## Cross-field Validations` when
the check depends on multiple inputs or a form group.

```markdown markvspec-skip reason=requires-cross-section-context
## Field Validations

### V-EmailRules Email rules

- target: E-EmailInput
- constraints:
  - required:
    - message: Email is required.

## Cross-field Validations

### V-LoginForm Required login fields

- target: F-LoginForm
- inputs:
  - E-EmailInput
  - E-PasswordInput
- check: email and password are both present
```

See [Single Field Validation](../../../examples/showcase/single-field-validation.html)
and [Login Basic](../../../examples/showcase/login-basic.html).

Compare [validation targets and diagnostics](validations.md#targets) for groups and incoming parameters.

## Slots

Use `## Slots` in a template to declare the slot. Use `## Slot: name` in a page
or partial to provide content for that slot.

```markdown markvspec-skip reason=requires-cross-section-context
## Slots

### content Main content

- required
- default: E-EmptySlotMessage
```

In each template layout, such as `## Layout: mobile`, put `- slot: content` under the destination group’s `#### Items`. Supply the content in the [screen that references the frame](file-format.md#template).

```markdown markvspec-skip reason=requires-cross-section-context
## Slot: content

### L-AccountContent Account content

#### Items

- E-Title
```

Use `## Slot: name: viewport` for viewport-specific slot content. See
[Profile Page With Template](../../../examples/showcase/profile-page-with-template.html)
and [Responsive Slot Page](../../../examples/showcase/responsive-slot-page.html).

For the same name, an exact viewport match wins, followed by content without a viewport. Duplicate name and viewport pairs trigger a warning. Responsive Slot Page shows “Desktop overview” on `desktop` and the unqualified “Mobile overview” on `mobile`. If neither matches, the frame can supply a `default` element as in [Default Slot Page](../../../examples/showcase/default-slot-page.html). Check placement in the [composed tables](layout.md#composition).

A slot named by the screen’s `Slot` or the template’s `Items` must be declared in the template’s `Slots`. A viewport specified by a screen slot must match a layout in a template that defines viewports. A required slot needs applicable content or a valid `default`. Violations are errors. See [how to combine a template and a screen](../guide/templates.md).

## Error Codes

Use `## Error Codes` when the same error needs a stable code, target, and
display style.

```markdown markvspec-skip reason=requires-cross-section-context
## Error Codes

### ER1:ERR-EMAIL-ALREADY-REGISTERED Email already registered

- business rule: R-EmailMustBeUnique
- target: E-SubmitError
- message: Email is already registered.
- display: banner
```

See [Form Submit Flow](../../../examples/showcase/form-submit-flow.html).

See [required error code properties and display modes](rules.md#error-codes) for what to repeat in the action.

## History

For a first revision, append this to the file.

```markdown markvspec-fragment section=history
## History

### 0.1

- date: 2026-05-10
- author: Docs Team
- reason: Members need a separate entrance.

Added a login screen.
```

To add columns or rename Date, put [History Fields](history.md#history-fields) before History. Preserve `type: date` and `required: true` to keep both checks. See
[History And Errors](../../../examples/showcase/history-and-errors.html).

<div id="reference-scope-in-080"></div>

## Reference declarations and scope

A screen and template can declare the same data name without sharing values. Check the declaration and supplied value in the document containing the condition. An unknown value and an explicit `false` may look alike in a diagram.

| Reference | Declaration | Scope |
| --- | --- | --- |
| `${entry.restoreInput}` | Entry Points params | Entry and initialization. Use a target to retain a value after the initial response |
| `${model.profile.name}` | Screen Data or Action Data | Any action in the same document. `scope` describes availability and `source` records the origin |
| `${view.selectedTab}` | View Context | Display selection |
| `${input.hasErrors}` | Business Rule Inputs | Results of the same rule |
| `${rule.field}` | Business Rule Results | Unique name within the document. Check for collisions after composition |

External template expressions in `src` have separate semantics. See [Decisions](../../../examples/showcase/decisions.html) and [rule evaluation](./rules.md).

## Small Example

```markdown markvspec-skip reason=requires-cross-section-context
## Elements

### E-Message Paragraph

- text: Check your inbox.
- tone: info

## Open Questions

- Should the resend action be visible before 30 seconds?
```

**Find a layout in the output.** In [Hello Screen](../../../examples/showcase/hello-screen.html), look up `## Layout: mobile` in the **Layouts** table under **State Views**. Section order can differ. Match the three IDs in the `Items` list for `L1` to the Markdown.

![Items for L1 lists E-Title, E-Lead and E-ContinueButton in order](../../assets/walkthrough/ref-placement.png)

## Notes

- Use the fixed English section names, even in Japanese documents.
- Markdown headings declare objects. They are not visual heading decoration.
- Objects use `### ID Name` or marker-prefixed `### marker:ID Name` headings.
- Subsections such as `#### Items` belong to the previous object.
- Misspelled sections can appear as supplementary prose. Put private notes in [standalone comments](file-format.md#authoring-comments). Declare elements with a type (`### E-Email Input`) and actions with a name (`### A-Save Save`).

## Related Pages

- [File Format](file-format.md)
- [Elements](elements.md)
- [Actions](actions.md)
- [Business Rules](rules.md)
- [Hello Screen](../../../examples/showcase/hello-screen.html)
