# Validations

<!-- markvspec-coverage:reference.page.validations -->

Specify the input check separately from where its feedback appears. A `V-*` ID names the check.

- **One field.** Choose a [constraint](#common-constraints) and define its [error message](#error-messages).
- **Several fields.** In [Login](../../../examples/showcase/login-basic.html), `V-LoginForm` checks both email and password. The `A-SubmitLogin.P1.invalid` case shows `E-ValidationMessage` in `L-MessageArea`.
- **Conditional checks.** Set the [target and condition](#validation-targets-and-conditions). Define permissions or contract restrictions in [Business Rules](rules.md).

In [classic output](output.md#rules), compare **Rules** and **Properties** for a validation. In the handoff format, match IDs and source lines in section 4 to the display branch in section 3.

For [feedback beside the email field](../guide/validation.md), set `target: E-EmailInput.error` inside `display`. Use `display.message` with `V-*.messages` for the validation’s wording. With `display.element`, the referenced element supplies the wording.

For the order of checks on URL parameters and when values are stored, see [receiving parameters](actions.md#receiving-parameters).

<div id="boundary"></div>

## Distinguish required indicators, input constraints and business decisions

| If the check is about... | Put it in |
| --- | --- |
| Required input metadata | The `Input` element `required` or `input rule` |
| Format, length, range, or pattern metadata | The `Input` element `input rule`, or `NumberInput` `min` / `max` / `step` |
| Single-field constraints and messages | `## Field Validations` |
| Compare two input values | `## Cross-field Validations`. Use `when` for the condition that activates the check and `check` for the requirement. See [start and end dates](../guide/validation.md#conditional-pair). |
| Incoming parameters or a state-dependent check | `target` and `check` in `## Validations`, with `when` for the guard |
| A server response for one field | `## Actions` `case:` with `display` targeting the field error |
| A product decision such as permission, stock, or contract state | `## Business Rules`, then the server response `case:` |

<div id="targets"></div>

<div id="targets-and-diagnostics"></div>

### Diagnostics for validation targets

- **Single field** — Use `target: E-EmailInput` to identify the input and list its `constraints`.
- **Cross-field** — Use `target: F-LoginForm` from [Form Groups](sections.md#form-groups). List the fields to compare under `inputs` and describe the required relationship in `check`. Targeting an existing `L-*` in a composite check raises a warning.
- **General** — For [conditional checks and entry validation](#validation-targets-and-conditions), target a field or an incoming value such as `${entry.page}`. Set the feedback location separately in the action’s `display.target`.

Omitting `target` or targeting an undefined `E-*`, `F-*` or `L-*` is an error. A validation with no constraints, rules or `check` raises a warning.

## Syntax You Can Write

```markdown markvspec-skip reason=requires-validation-context
## Elements

### E-EmailInput Input

- label: Email
- value: email
- type: email
- input rule:
  - type: email

## Field Validations

### V-EmailRules Email rules

- target: E-EmailInput
- constraints:
  - required:
    - message: Email is required.
  - email:
    - message: Enter a valid email address.
```

### Structured Properties

`target` is required. `when` and `message` are optional, but referencing a validation without wording from `display.message` raises a warning. A dash in Diagnostic applies to the key alone. Field and cross-field sections supply `scope` and `run: client`, whereas the general section does not.

The table classifies recognized keys as `canonical`. Field and cross-field sections supply `scope` as `field` and `cross-field` respectively and set `run` to `client`. The general section supplies neither. Diagnostic covers the key itself. Description covers checks on its use.

<!-- markvspec-generated:reference-validations:start -->
<!-- Generated from packages/core/src/grammar-definition.ts. Edit the definition and run npm run docs:reference. -->

| Item | Classification | Output | Diagnostic | Description |
| --- | --- | --- | --- | --- |
| `marker` | `canonical` | represented | - | Validation marker, e.g. `V1`. |
| `description` | `canonical` | represented | - | What this validation checks. |
| `target` | `canonical` | represented | - | A missing [target](#targets) is an error. |
| `scope` | `canonical` | represented | - | Derived from the section. Explicit use raises a warning. |
| `run` | `canonical` | represented | - | Values other than `client` raise a warning. |
| `inputs` | `canonical` | represented | - | Field IDs to compare in a cross-field validation. |
| `rules` | `canonical` | represented | - | Rules included in this validation. |
| `constraints` | `canonical` | represented | - | Requirements such as `required` or `email`. |
| `check` | `canonical` | represented | - | Test, e.g. `check: digits, final 1..100`. |
| `when` | `canonical` | represented | - | Condition for running the check. |
| `message` | `canonical` | represented | - | Text to show on failure. |
| `messages` | `canonical` | represented | - | Messages on failure. Refer to them as `V-SubmitRequest.messages`. |
| `error code` | `canonical` | represented | - | Undefined [error code](rules.md#error-codes) references are errors. |
<!-- markvspec-generated:reference-validations:end -->

### Common Constraints

| Constraint | Example | Use |
| --- | --- | --- |
| `required` | `- required:` | Do not allow an empty value |
| `email` | `- email:` | Email format |
| `length: element` | `- length: element` | Use `input rule` `min length` / `max length` metadata |
| `range: element` | `- range: element` | Use `NumberInput` `min` or `max`, or both |
| `pattern` | `- pattern:` | Domain-specific input format |

### Numeric bounds and custom patterns

In [Single Field Validation](../../../examples/showcase/single-field-validation.html), `V-AgeRange` checks `E-AgeInput`. With `range: element`, `min: 13` or `max: 120` alone suffices. Keeping only `step: 1` triggers a warning. Update the message manually whenever the bounds change.

For a username, define the pattern under `input rule`, then put its message under the validation constraint.

```markdown markvspec-skip reason=requires-cross-section-context
## Elements

### 3:E-UsernameInput Input

- input rule:
  - pattern: [a-z0-9-]+

## Field Validations

### V-UsernameRules Username rules

- target: E-UsernameInput
- constraints:
  - pattern:
    - message: Username can contain lowercase letters, numbers, and hyphens.
```

Removing the input pattern while leaving the validation produces no warning. Compare the field and validation tables. Preview can show the message without checking a typed string. In the implemented screen, verify that `user-1` passes and `user_1` fails.

### Error Messages

Write error messages as `message` rows under each `## Field Validations` constraint.

```markdown markvspec-skip reason=requires-validation-context
- constraints:
  - required:
    - message: Password is required.
  - length: element
    - message: Use at least 8 characters.
```

## Small Example

```markdown markvspec-skip reason=requires-validation-context
### E-QuantityInput Input

- label: Quantity
- value: quantity
- input rule:
  - required

### E-AgeInput NumberInput

- label: Age
- min: 13
- max: 120

## Field Validations

### V-QuantityRules Quantity rules

- target: E-QuantityInput
- constraints:
  - required:
    - message: Quantity is required.

### V-AgeRange Age range

- target: E-AgeInput
- constraints:
  - range: element
    - message: Age must be between 13 and 120.
```

[Single Field Validation](../../../examples/showcase/single-field-validation.html) adds marker `V3` and `when: E-AgeInput.value is present` to the `V-AgeRange` example above. Find `V3` in the table. Check the range constraint and condition under `Rules`, then the target and message under `Properties`.

![V3 checks the range when E-AgeInput has a value and reports the 13 to 120 limit](../../assets/walkthrough/ref-field.png)

<div id="validation-guards-in-080"></div>

<div id="validation-targets-and-conditions"></div>

## Specify when to run a validation

In `## Validations` in [Decisions](../../../examples/showcase/decisions.html), `target: E-Name` identifies the field and `when: confirm AND ${rule.field} = required` selects when to check it. Use `check` for the test and `message` for the failure text. Specify visibility independently with `visible when`.

In [Listing](../../../examples/showcase/listing.html), `validation: V-Page` connects the incoming parameter to a check targeting `${entry.page}`. An input of `page=abc` is present and nonempty. It bypasses missing and blank defaults and fails integer conversion, so the incoming value is not stored. Use `send when` for [outgoing key selection](./actions.md#conditional-sending).

## Notes

- Element-level `constraints` and `error:` are not current MarkVSpec syntax.
- Write single-field constraints as `V-*` entries in `## Field Validations`.
- `## Business Rules` covers business rules and screen-specific conditions.
- Validator diagnostics are tool output, separate from validation requirements written in the source.
- Error display elements can be written in `## Elements` as `Paragraph` or `Text` with `tone: danger`.
- Server response errors are clearest when written in `## Actions` with `case:` and `display`.
- Define error text on the validation or business rule. Use `V-*.messages` or `R-*.messages` in `display.message` to reference it. Use `element` or `partial` for an existing element or partial.

## Related Pages

- [Guide: Validation](../guide/validation.md)
- [Elements](elements.md)
- [Actions](actions.md)
- [Business Rules](rules.md)
- [Single Field Validation](../../../examples/showcase/single-field-validation.html)
- [Login](../../../examples/showcase/login-basic.html)
