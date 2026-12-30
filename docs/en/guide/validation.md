# Validation

Catching empty fields before submission avoids an unnecessary sign-in request. Even complete credentials can belong to a locked account. Use the server response to decide whether the user can sign in.

- **Before submission**, open [Login](../../../examples/showcase/login-basic.html) and follow the missing-input walkthrough below. Find the message for a missing email or password and check where the action stops the request.
- **After submission**, if the server checks multiple fields, [order checks to show the first error for each field](#submitted-field-checks).
- **After a tool upgrade**, if a check’s displayed location changed, [review and migrate checks with no stated location](migration.md#validation-run-migration).

## Trace a validation failure

### Check the missing-input message

1. In **Input Form Spec**, check **Required** for Email and Password. Each input declares `required: true`. Under `## Cross-field Validations`, `V-LoginForm` checks the two inputs together.
2. The [submit action](./actions.md) stops at `A-SubmitLogin.P1.invalid` and displays `E-ValidationMessage` in `L-MessageArea`.
3. In **State Views → mobile → idle → idle-validation-error**, look for “Enter both email and password.” above the email field. In **Display Content Spec**, match the text to `E-ValidationMessage`. The validation’s own `message` uses the same wording. If you edit the element, check both definitions.

Follow `invalid` in **Check validation** in the English example. Find the target and the instruction to stop before sending. Match the element ID to the message in the table row below.

![On invalid input the step displays E-ValidationMessage in L-MessageArea and stops](../../assets/walkthrough/login-invalid.png)

![E-ValidationMessage displays Enter both email and password.](../../assets/walkthrough/login-missing.png)

The preview uses a [scenario](./scenarios.md) to show that outcome. The application must implement the check on live input.

## Choose how to define a check and show its result

<div id="six-buckets"></div>

### Choose where to write a check

| Kind | Examples | Write it in |
| --- | --- | --- |
| Single-field input check | required, email format, text length, numeric range | `## Field Validations` |
| Input metadata | type, placeholder, min/max, browser-facing input hints | `## Elements` on the input |
| Cross-field input check | password confirmation, start date <= end date | `## Cross-field Validations` |
| Pre-submit decision | plan restriction before submit, other screen-level checks | `## Business Rules` or a pre-submit action |
| Feedback after a server response | duplicate email, unknown product code | `## Actions` response `case:` with the affected field |
| Server business check | stock shortage, missing permission, contract restriction | `## Actions` response `case:` and `## Business Rules` |

For a check that runs in the browser, add [`run: client`](../reference/validations.md#validation-run) to its definition. Use `run: server` for input checks performed after the server receives the request. The action specifies when to send or stop and what feedback to show. See the [password change exercise](#submitted-field-checks) to combine server checks with a separate order for each field.

Business Rules are for product decisions. They are not the place for basic input shape such as required, format, min, max, or simple field comparison.

<div id="specify-how-the-screen-responds-to-checks"></div>

<div id="error-display"></div>

### Choose where an error message appears

Validation is incomplete if the user-visible display is missing.

- Field-level message: `target: E-EmailInput.error`
- Form-level message: `E-FormMessage`
- Action result message: `display` with `target` and `message`
- Error state: `state: input-error` or `state: submit-error`

For a separate message, define a `Text`, `Paragraph` or `Banner` element with `tone: danger` in `## Elements`.

## Define input checks before submission

<div id="define-input-checks"></div>

The email, password and date examples below use different fields. Use the one that matches the input you need to check.

<div id="client-single-field-checks"></div>

### Check one field before submission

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
- run: client
- constraints:
  - required:
    - message: Email is required.
  - email:
    - message: Enter a valid email address.
```

The input’s own `type: email` sets the control type. The same line under `input rule` describes the field under **Constraints** in the **Spec** column of **Input Form Spec**. It doesn’t run a check or supply an error message. `V-EmailRules` defines both checks and their messages.

<div id="client-cross-field-checks"></div>

### Compare fields before submission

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
- run: client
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

#### Require an end date only when a start date is present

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

## Handle rejections from the server

<div id="server-field-checks"></div>

<div id="show-field-errors-after-a-server-response"></div>

### Map a server response to a field error

Describe the response and its visible effect in an action case. For an input check that runs on the server, use a validation definition with `run: server`. For a product decision, use a Business Rule.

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

<div id="server-business-checks"></div>

### Link a response case to a business rule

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

## Reuse a rule in visibility and validation

<div id="keep-visibility-and-required-checks-in-sync-in-080"></div>

### Share a decision between visibility and validation

In [Decisions](../../../examples/showcase/decisions.html), `R-Field` defines `field` under `#### Results` with `from: ${model.profile.code}` and a `map`. Compare `visible when: ${rule.field} != hidden` on `E-Name` with `when: confirm AND ${rule.field} = required` on `V-Name`.

| code | field | Name input | Required check in confirm |
| --- | --- | --- | --- |
| `"0"` | required | Visible | Run |
| `"1"` | optional | Visible | Skip |
| `"2"` or `"3"` | hidden | Hidden | Skip |

Here `optional` is an enum member defined by this screen. If the code is missing, check the unevaluated reason in Preview before deciding whether to hide the field.

In `R-Restore`, `#### Inputs` defines `hasErrors: ${model.profile.errors}`. Read it as `${input.hasErrors}` in the same rule’s Results. Keep the rationale in prose and express the test as a structured condition. See [rules](../reference/rules.md) and [validation guards](../reference/validations.md).

<div id="submitted-field-checks"></div>

<div id="show-the-first-error-for-each-field-after-submission"></div>

## Order checks for each field after submission

Try this when a screen already submits a request and you want to return input errors for more than one field. Save the [fictional password change source](../../../examples/08-contracts/password-change-checks.vspec.md). You can also check the original order in the [finished example in preview](../../../examples/showcase/password-change-checks.html).

All four steps require only VS Code and the MarkVSpec extension. The version number alone cannot tell you whether a build supports this exercise. Preview the original file and check that **Action Details** shows the check order for each field and the validation definitions include **Referenced by**. The 25-character input below is hypothetical. The preview does not submit values or run the checks. The diagram shows fixed values from `Preview Scenarios`, so changing only the check order leaves the same sample in the diagram.

1. In `A-SubmitChange`, find the POST in P1 and the `sent` case that continues to P2. P2 checks the received values separately for each field. The order under `first violation:` determines which check is first, and each field stops at its first violation.

   ```markdown markvspec-skip reason=requires-actions-context
   - validations for field: E-CurrentPassword
     - first violation:
       - V-CurrentPasswordRequiredAndLength
   - validations for field: E-NewPassword
     - first violation:
       - V-NewPasswordRequired
       - V-PasswordChanged
       - V-NewPasswordAllowedCharacters
       - V-NewPasswordCharacterKinds
       - V-NewPasswordLength
   ```

   In your own screen, [write the lists directly under the step that checks input](../reference/actions.md#field-validation-order) and set [`run: server`](../reference/validations.md#validation-run) on each referenced validation. Omitting `run` leaves the location unspecified. Read the `request:` and `case:` entries to tell whether the action sends a request and what happens next. The case also describes where the errors appear. Here, `validation-error` uses `E-CurrentPasswordError` for the current field and `E-NewPasswordError` for the new field.
2. Imagine a direct POST with the same 25-character value in both fields: `demo7` repeated five times. The current field exceeds 24 characters and fails with `DEMO-CURRENT-PASSWORD-LENGTH`. The new field matches the current password and exceeds 20 characters. `V-PasswordChanged` comes first, so its error is `DEMO-PASSWORD-REUSED`, “Choose a different password for the new password field.” A direct POST lets you reason about values reaching the server despite the browser input limit.
3. Make a copy and swap only `V-PasswordChanged` and `V-NewPasswordLength` in the new field’s list. For the same hypothetical input, the length check now comes first, so the new field gets `DEMO-NEW-PASSWORD-LENGTH`, “Use 10 to 20 characters for the new password.” The current field still gets `DEMO-CURRENT-PASSWORD-LENGTH`. Compare P1’s POST, the values received in P2, and the `validation-error` display targets in the two source files. Save the copy.
4. Open the original in VS Code and run **MarkVSpec: Open Preview** from the Command Palette. Check the three items below and note the positions and codes. Then open the edited copy and run the same command to switch the preview and compare.

   - In each preview, go to **Action Details** → **A2 Change password** → **P2 Check inputs** and find **Input validation**. In the new field’s list, compare V5 (`V-PasswordChanged`, `DEMO-PASSWORD-REUSED`) and V8 (`V-NewPasswordLength`, `DEMO-NEW-PASSWORD-LENGTH`) at positions 2 and 5. The two checks and their **Possible error codes** trade positions. The current field’s list stays the same.
   - Open the V5 and V8 links in turn. Under **Referenced by**, find the `A2.P2` entry for `E-NewPassword` and check its position. Click that entry to return to the same check in P2.
   - Under **State Views**, compare `same-overlength-password` in the two previews. To illustrate the new wording there as a separate change, update the `E-NewPasswordError` sample in that scenario, save, and reopen the preview.

<details>
<summary>Optional: use the CLI for strict validation and HTML export</summary>

[Set up the CLI](../start/cli.md) and use the same build for both files. Its HTML exports must show the check order for each field and the **Referenced by** links. Save the original as `before.vspec.md` and the copy as `after.vspec.md` in the folder where you run these commands.

```bash
markvspec validate before.vspec.md --fail-on-warnings &&
markvspec validate after.vspec.md --fail-on-warnings &&
markvspec export html before.vspec.md --out before &&
markvspec export html after.vspec.md --out after
```

Open `before/before.html` and `after/after.html` and repeat the comparison from step 4. Check the two positions and code candidates in `A2.P2`, follow the validation links and their **Referenced by** links, and compare the fixed sample in **State Views**. Check P1’s POST, P2’s received values, and the `validation-error` display targets against both source files.

</details>

[Return to the request and response walkthrough](actions.md#follow-a-request-and-its-response) · [Return to checking input before submission](#check-one-field-before-submission) · [Migrate checks with no stated location](migration.md#validation-run-migration)

## Find a pattern or reference

<div id="when-unsure"></div>

### Use the checklist to choose a section

- One field decides it: write it in `## Field Validations`.
- Multiple fields are compared: write it in `## Cross-field Validations`.
- A product condition decides it: write it in `## Business Rules`.
- A server response determines what the screen does: describe the outcome in an `## Actions` case.
- The user sees it: write a `display` target and message.
- Reviewers need to see the error case in preview: add a [Scenario](./scenarios.md) that points to the relevant `case:`.

<div id="next-reading"></div>

### Find related guides and rules

- [Elements](./elements.md)
- [Actions](./actions.md)
- [Scenarios](./scenarios.md)
- [Business Rules](../reference/rules.md)
- [Validation Reference](../reference/validations.md)
- [Single Field Validation](../../../examples/showcase/single-field-validation.html)
- [Login](../../../examples/showcase/login-basic.html)
