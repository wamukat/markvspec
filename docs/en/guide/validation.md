# Validation

Catching empty fields before submission avoids an unnecessary sign-in request. Even complete credentials can belong to a locked account. Use the server response to decide whether the user can sign in.

In [Login](../../../examples/showcase/login-basic.html), find the message a user sees when either the email or password is missing.

## Check the missing-input message

1. In **Input Form Spec**, check **Required** for Email and Password. Each input declares `required: true`. Under `## Cross-field Validations`, `V-LoginForm` checks the two inputs together.
2. The [submit action](./actions.md) stops at `A-SubmitLogin.P1.invalid` and displays `E-ValidationMessage` in `L-MessageArea`.
3. In **State Views → mobile → idle → idle-validation-error**, look for “Enter both email and password.” above the email field. In **Display Content Spec**, match the text to `E-ValidationMessage`. The validation’s own `message` uses the same wording. If you edit the element, check both definitions.

Follow `invalid` in **Check validation** in the English example. Find the target and the instruction to stop before sending. Match the element ID to the message in the table row below.

![On invalid input the step displays E-ValidationMessage in L-MessageArea and stops](../../assets/walkthrough/login-invalid.png)

![E-ValidationMessage displays Enter both email and password.](../../assets/walkthrough/login-missing.png)

The preview uses a [scenario](./scenarios.md) to show that outcome. The application must implement the check on live input.

<div id="six-buckets"></div>

## Choose where to write a check

| Kind | Examples | Write it in |
| --- | --- | --- |
| Client single-field check | required, email format, text length, numeric range | `## Field Validations` |
| Input metadata | type, placeholder, min/max, browser-facing input hints | `## Elements` on the input |
| Client cross-field check | password confirmation, start date <= end date | `## Cross-field Validations` |
| Pre-submit decision | plan restriction before submit, other screen-level checks | `## Business Rules` or a pre-submit action |
| Server field check | duplicate email, unknown product code | `## Actions` response `case:` with the affected field |
| Server business check | stock shortage, missing permission, contract restriction | `## Actions` response `case:` and `## Business Rules` |

Business Rules are for product decisions. They are not the place for basic input shape such as required, format, min, max, or simple field comparison.

## Client Single-field Checks

Rules that can be decided from one input belong in `## Field Validations`. Keep UI metadata such as label, type, placeholder, and min/max on the input element.

```markdown markvspec-fragment section=screen
## Elements

### E-EmailInput Input

- label: Email
- type: email
- placeholder: user@example.com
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

The input’s own `type: email` sets the control type. The same line under `input rule` describes the field under **Constraints** in the **Spec** column of **Input Form Spec**. It doesn’t run a check or supply an error message. `V-EmailRules` defines both checks and their messages.

## Client Cross-field Checks

To compare a password with its confirmation, group the two inputs after `## Elements`. Put `## Cross-field Validations` after `## Actions`. The marker `V1` identifies the check in the specification.

```markdown markvspec-skip reason=requires-validation-context
## Form Groups

### F-PasswordForm Password form

- fields:
  - E-PasswordInput
  - E-PasswordConfirmInput

## Cross-field Validations

### V1:V-PasswordMatches Password matches

- target: F-PasswordForm
- inputs:
  - E-PasswordInput
  - E-PasswordConfirmInput
- check: E-PasswordInput.value equals E-PasswordConfirmInput.value
- message: Password confirmation does not match.
```

The validation’s `target` is the group `F-PasswordForm`. Its `inputs` name the two fields to compare. In `## Actions`, start the submit action with this step and put the request in the next step.

```markdown markvspec-skip reason=requires-actions-context
#### P1: Process Check password
- receive:
  - validation: V-PasswordMatches.result
- case: invalid
  - display:
    - target: E-PasswordConfirmInput.error
    - message: V-PasswordMatches.messages
  - stop
- case: valid
  - continue
```

If the passwords differ, the `invalid` case stops submission and shows “Password confirmation does not match.” below the confirmation field.

To move the message to the top of the form, place a `Text` element named `E-FormMessage` above both inputs in the layout. In `invalid`, change only the `target` under `display` to `E-FormMessage`. Check **Action Details** for the new destination and the unchanged `V-PasswordMatches.messages` reference. The validation still targets `F-PasswordForm`.

See [Form Groups](../reference/sections.md#form-groups) for grouping fields and [Validations](../reference/validations.md#targets) for targets and warnings.

<div id="conditional-pair"></div>

### Require an end date only when a start date is present

Leave both dates blank and the check does not apply. Enter only a start date and the form should ask for an end date. Add these two sections to a screen with inputs named `E-Start` and `E-End`.

```markdown markvspec-skip reason=requires-validation-context
## Form Groups

### F-Dates Date range

- fields:
  - E-Start
  - E-End

## Cross-field Validations

### V-EndDate End date required

- target: F-Dates
- inputs:
  - E-Start
  - E-End
- when: E-Start.value is present
- check: E-End.value is present
- message: Enter an end date.
```

Find `V-EndDate` in the validation table. Check the group in `target` and both fields in `inputs`. Read `when` to see when the check applies and `check` to see what must be true. The preview documents the rule. Test its behavior in the running application.

## Server Field Checks

Errors that only the server can decide belong to response cases.

In the [form submission example](./actions.md), the response handler detects
a duplicate email on a `409` response. Here are the relevant case and rule.

```markdown markvspec-skip reason=requires-validation-context
- case: business-rule-violation
  - response: 409 duplicate email
  - business rule: R-EmailMustBeUnique
  - error code: ERR-EMAIL-ALREADY-REGISTERED
  - state: idle
  - display:
    - target: E-EmailInput.error
    - message: R-EmailMustBeUnique.messages

## Business Rules

### R1:R-EmailMustBeUnique Email must be unique

- description: Subscription email must not already be registered.
- messages:
  - This email address is already registered.
```

To list the same error in the specification, check the [required Error Codes properties](../reference/rules.md#error-codes).

Literal text in `display.message` produces a warning. For a required field
error, use `V-SubmitRequest.messages` with the same `E-EmailInput.error` target.

## Server Business Checks

Stock, permission, contract, or plan restrictions usually need both a rule and a response case.

```markdown markvspec-skip reason=requires-rule-error-context
## Actions

### A-HandleExportResponse Handle export response

#### P1: Process Check export result
- receive:
  - response: A-ExportPdf.P1.response
- case: business-rule-violation
  - response: 403 export not available
  - business rule: R-PlanAllowsExport
  - state: export-error
  - display:
    - target: E-ExportMessage
    - message: R-PlanAllowsExport.messages

## Business Rules

### R2:R-PlanAllowsExport Plan allows export

- description: The current plan must allow PDF export.
- messages:
  - Your current plan cannot export PDF.
```

The Business Rule explains why the action is not allowed. The Action case explains what the screen does with the server result.

## Error Display

Validation is incomplete if the user-visible display is missing.

- Field-level message: `target: E-EmailInput.error`
- Form-level message: `E-FormMessage`
- Action result message: `display` with `target` and `message`
- Error state: `state: input-error` or `state: submit-error`

For a separate message, define a `Text`, `Paragraph` or `Banner` element with `tone: danger` in `## Elements`.

<div id="keep-visibility-and-required-checks-in-sync-in-080"></div>

## Share a decision between visibility and validation

In [Decisions](../../../examples/showcase/decisions.html), `R-Field` defines `field` under `#### Results` with `from: ${model.profile.code}` and a `map`. Compare `visible when: ${rule.field} != hidden` on `E-Name` with `when: confirm AND ${rule.field} = required` on `V-Name`.

| code | field | Name input | Required check in confirm |
| --- | --- | --- | --- |
| `"0"` | required | Visible | Run |
| `"1"` | optional | Visible | Skip |
| `"2"` or `"3"` | hidden | Hidden | Skip |

Here `optional` is an enum member defined by this screen. If the code is missing, check the unevaluated reason in Preview before deciding whether to hide the field.

In `R-Restore`, `#### Inputs` defines `hasErrors: ${model.profile.errors}`. Read it as `${input.hasErrors}` in the same rule’s Results. Keep the rationale in prose and express the test as a structured condition. See [rules](../reference/rules.md) and [validation guards](../reference/validations.md).

## When Unsure

- One field decides it: write it in `## Field Validations`.
- Multiple fields are compared: write it in `## Cross-field Validations`.
- A product condition decides it: write it in `## Business Rules`.
- A server response decides it: write it in `## Actions` as a `case:`.
- The user sees it: write a `display` target and message.
- Reviewers need to see the error case in preview: add a [Scenario](./scenarios.md) that points to the relevant `case:`.

## Next Reading

- [Elements](./elements.md)
- [Actions](./actions.md)
- [Scenarios](./scenarios.md)
- [Business Rules](../reference/rules.md)
- [Validation Reference](../reference/validations.md)
- [Single Field Validation](../../../examples/showcase/single-field-validation.html)
- [Login](../../../examples/showcase/login-basic.html)
