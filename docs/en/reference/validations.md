# Validations

<!-- markvspec-coverage:reference.page.validations -->

Define the input to check, the requirement it must meet, and the [message to show on failure](#error-messages) in a validation with a `V-*` ID. When an action uses the check, specify the step that calls it and the destination for error messages in `## Actions`.

- **One field.** Use `## Field Validations` and choose a [constraint](#common-constraints).
- **Two or more fields checked together.** Use `## Cross-field Validations`.
- **An incoming URL parameter** or [a collection of submitted answers](#validate-repeated-answers). Use `## Validations` and specify the `target` and `check`.

In any of these sections, use [`when` to specify the condition](#validation-targets-and-conditions) if the check applies only in certain states. [URL parameter checks](actions.md#receiving-parameters) do not evaluate `when` on receipt. [Set the location of the check](#validation-run) to indicate the browser or server. Define permissions or contract restrictions in [Business Rules](rules.md).

Follow the same ID from definition to failure display in the [pickup code example](../../../examples/08-contracts/validation-locations.vspec.md).

1. **Define the check.** In `## Field Validations`, `V-CodeRequired` identifies the field with `target: E-Code`. Its `check` requires a pickup code and its `message` is “Enter the pickup code.” Use `when` to specify when the check applies and `run: client` to place it in the browser.
2. **Find the step that calls it.** In `## Actions`, open `A-QuickCheck` and find `validations for field: E-Code` in step `P1`. The list under `first violation:` names `V-CodeRequired`. Defining a check alone does not stop submission. The action specifies how to handle the result.
3. **Verify the destination and wording.** In the `display` block of `A-QuickCheck.P1.invalid`, `target: E-Code.error` selects the pickup code field’s error area and `message: V-CodeRequired.messages` supplies the validation’s wording. Check the destination in the action details and compare the displayed text with the entry for `V-CodeRequired` in the validation table.

In [classic output](output.md#rules), compare **Rules** and **Properties** for a validation. In the handoff format, match IDs and source lines in section 4 to the display branch in section 3.

For [feedback beside the email field](../guide/validation.md), set `target: E-EmailInput.error` inside `display` and use `V-*.messages` in `display.message` to supply the failure text. With `display.element`, the referenced element supplies the wording.

In [Login](../../../examples/showcase/login-basic.html), `V-LoginForm` checks email and password. In `A-SubmitLogin.P1`, `validation: V-LoginForm.result` under [`receive`](actions.md#receive-and-result) reads whether that check passed. The `invalid` case displays `E-ValidationMessage` in `L-MessageArea` and uses `stop`. The `valid` case uses `continue` to proceed to `P2`.

For the order of checks on URL parameters and when values are stored, see [receiving parameters](actions.md#receiving-parameters).

<div id="boundary"></div>

## Distinguish required indicators, input constraints and business decisions

| If the check is about... | Put it in |
| --- | --- |
| Required input metadata | The `Input` element `required` or `input rule` |
| Format, length, range, or pattern metadata | The `Input` element `input rule`, or `NumberInput` `min` / `max` / `step` |
| Single-field constraints and messages | `## Field Validations` |
| Compare two input values | `## Cross-field Validations`. Use `when` for the condition that activates the check and `check` for the requirement. See [start and end dates](../guide/validation.md#conditional-pair). |
| Incoming parameters or a collection of submitted answers | `target` and `check` in `## Validations` |
| Input checks on the server | [`run: server`](#validation-run) in the validation definition |
| A server response for one field | `## Actions` `case:` with `display` targeting the field error |
| A product decision such as permission, stock, or contract state | `## Business Rules`, then the server response `case:` |

<div id="targets"></div>

<div id="targets-and-diagnostics"></div>

### Diagnostics for validation targets

- **Single field** — Use `target: E-EmailInput` to identify the input and list its `constraints`.
- **Cross-field** — Use `target: F-LoginForm` from [Form Groups](sections.md#form-groups). List the fields to compare under `inputs` and describe the required relationship in `check`. Targeting an existing `L-*` in a composite check raises a warning.
- **General** — For [conditional checks and entry validation](#validation-targets-and-conditions), target a field or an incoming value such as `${entry.page}`. Set the feedback location separately in the action’s `display.target`.

Omitting `target` or targeting an undefined `E-*`, `F-*` or `L-*` is an error. A validation with no constraints, rules or `check` raises a warning.

<div id="validate-repeated-answers"></div>

<div id="check-submitted-answers-against-a-retained-definition"></div>

### Example: Check submitted answers against a retained definition

Use `## Validations` when a check compares the submitted collection with a definition retained on the server. In [Restoring questionnaire answers](../../../examples/08-contracts/repeated-question-errors.vspec.md), V3 checks the submitted version first. After it passes and the retained definition is nonempty, V2 checks every required question. An omitted required question still counts. A submitted selection counts only if its ID appears among that question’s submitted candidates. The retained definition determines which questions are required.

The `target: E-Answer` identifies the answer control definition. Write the scope of the check and what to record in `check` and `rules`. Use `messages` to define the shared wording once. Record each violating question ID separately. After the next GET, the case references `V-RequiredQuestion.messages` and uses [`match by: questionId`](actions.md#match-by) to find each display row. `run: server` records the location of the check. Read `request` and `case` to find what is sent and when control returns to the form.

<div id="validation-run"></div>

## Specify where a check runs

In `## Field Validations`, `## Cross-field Validations` and `## Validations`, you can write `run: client` or `run: server` once directly under a validation heading. Leave it out when the location is unspecified. The section describes what the check applies to, `when` describes its timing or condition, and `check` describes what must be true. The section, condition and presence of a request do not supply a location.

```markdown markvspec-skip reason=requires-validation-context
## Field Validations

### V-SubmittedPasswordLength Submitted password limit

- target: E-PasswordInput
- run: server
- when: After receiving the sign-in request
- check: At most 32 characters
```

If both the browser and server check the same field, define a separate `V-*` for each check. Use the element's `input rule` for the browser input limit. An element constraint does not create a validation definition.

Open the [validation locations example](../../../examples/08-contracts/validation-locations.vspec.md) to see Client, Server and Unspecified in the validation details. An empty or unknown value, multiple values, or a repeated `run` triggers an error. Describe what stops submission and the [check order for each field](actions.md#field-validation-order) in Actions. See [migration](../guide/migration.md#validation-run-migration) for behavior in older versions.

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

`target` is required. `when` and `message` are optional, but referencing a validation without wording from `display.message` raises a warning. The field and cross-field sections set `scope` to `field` and `cross-field`, respectively. The general section leaves it unset. In the table, `canonical` marks a standard key. Diagnostic covers the key itself, and Description covers checks on its use.

<!-- markvspec-generated:reference-validations:start -->
<!-- Generated from packages/core/src/grammar-definition.ts. Edit the definition and run npm run docs:reference. -->

| Item | Classification | Output | Diagnostic | Description |
| --- | --- | --- | --- | --- |
| `marker` | `canonical` | represented | - | Validation marker, e.g. `V1`. |
| `description` | `canonical` | represented | - | What this validation checks. |
| `target` | `canonical` | represented | - | A missing [target](#targets) is an error. |
| `scope` | `canonical` | represented | - | Derived from the section. Explicit use raises a warning. |
| `run` | `canonical` | represented | - | Optional check location. Use `client` or `server` once under a validation. Omit the property if unspecified. Empty, unknown, multiple or repeated values are errors. |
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

- **A shared message for the validation** goes in `message` directly under the `V-*` heading. List multiple shared messages under `messages:`. In the printable HTML validation table, a shared message such as the one in `V-CodeRequired` appears once on the row for the validation.
- **A message for an individual constraint** goes in `message` under that constraint in `## Field Validations`. In printable HTML it appears on that constraint’s row.

Compare the diagram that shows the action’s `V-*.messages` display with the shared and individual wording in the validation table.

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
