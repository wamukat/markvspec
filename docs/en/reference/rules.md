# Business Rules

<!-- markvspec-coverage:reference.page.rules -->

Use `## Business Rules` for policy decisions such as permissions, inventory and contract status. Use [Validations](validations.md) for required fields, formats and simple field comparisons.

- **Reuse a decision.** See [named results](#named-decisions) and [inputs and mappings](#inputs-expressions-and-mappings).
- **Handle a server decision.** Refer to the rule in a [response case](#action-result-cases). Distinguish user feedback from [source diagnostics](#difference-from-validator-diagnostics).

In [Decisions](../../../examples/showcase/decisions.html), `R-Field` classifies the name field as required, optional or hidden. Both `E-Name` and `V-Name` read `${rule.field}`, so an optional field stays visible without a required check. A preview sample cannot establish a result when the decision lacks input.

## Syntax You Can Write

See [how to declare an error code](sections.md#error-codes) alongside a rule.

```markdown markvspec-fragment section=business-rules
## Business Rules

### R-AccountLocked Locked account

- when: account.status is locked
- effect: disable E-SignInButton
- message: Account is locked.

### R-AccountRequiresMfa Account requires MFA

- when:
  - account.mfaRequired is true
  - device is not trusted
- effect: show E-MfaStep
- message: Additional verification is required.
```

### Rule Heading

Declare a rule with the `### R-* Name` form.

```markdown markvspec-fragment section=business-rules
### R-PasswordPolicy Password policy
```

### Common Properties

Rule properties in the table are optional. An error code requires four properties. A dash in Diagnostic only describes recognition of the key.

In classic static HTML, look in the Business Rules text for `appliesTo`, `priority`, `when` and `effect`. The [classic PDF Properties table](output.md#rules) also lists these four keys. They document intent. They neither schedule operations by priority nor disable inputs. In the preview, Rule Text favors `description` when present, and the Message column shows the effective wording.

In handoff HTML and PDF, look up rule and code IDs in section 4 and compare the source line numbers. Check section 3 for the branch that displays each error. In classic output, match markers such as `R1` and `ER1` to the source headings.

<!-- markvspec-generated:reference-rules:start -->
<!-- Generated from packages/core/src/grammar-definition.ts. Edit the definition and run npm run docs:reference. -->

#### Business Rule Properties

| Item | Classification | Output | Diagnostic | Description |
| --- | --- | --- | --- | --- |
| `marker` | `canonical` | represented | - | Rule marker, e.g. `R1`. |
| `description` | `canonical` | represented | - | Decision, e.g. `description: A registered email cannot be reused.` |
| `when` | `canonical` | represented | - | Condition, e.g. `when: account.status is locked`. |
| `effect` | `canonical` | represented | - | Effect, e.g. `effect: disable E-SignInButton`. |
| `message` | `canonical` | represented | - | Wording, e.g. `message: Account is locked.` |
| `messages` | `canonical` | represented | - | List of messages. Nonempty entries take precedence over `message`. |
| `appliesTo` | `canonical` | represented | - | Document the subject, e.g. `appliesTo: E-Name`. |
| `priority` | `canonical` | represented | - | Document priority, e.g. `priority: high`. |
| `first violation` | `canonical` | represented | - | Ordered list of local Business Rules. The first violation ends the check. |

#### Error Code Properties

| Item | Classification | Output | Diagnostic | Description |
| --- | --- | --- | --- | --- |
| `marker` | `canonical` | represented | - | Code marker, e.g. `ER1`. |
| `business rule` | `canonical` | represented | - | Required. ID of the violated rule. |
| `target` | `canonical` | represented | - | Required. Destination such as `E-EmailInput.error`. |
| `message` | `canonical` | represented | - | Required. Text for the error code table. |
| `display` | `canonical` | represented | - | Required. Display mode such as `inline`. |
| `tone` | `canonical` | represented | - | Intent of the message, e.g. `danger`. |
| `description` | `canonical` | represented | - | Cause or recovery instructions. |
<!-- markvspec-generated:reference-rules:end -->

Compare [the marker and code ID in the heading](sections.md#error-codes).

## Small Example

```markdown markvspec-fragment section=business-rules
### R-EmptyResult Empty search result

- when: search returns no items
- effect: show E-EmptyMessage
- message: No matching results.
```

**Trace a rule to an error code.** In [History And Errors](../../../examples/showcase/history-and-errors.html), find the heading beginning with `### R1:R-ACCOUNT-REQUIRED`. Row `R1` in Business Rules requires both the display name and the notification email.

![Business Rules lists required fields under R1 and save failure handling under R2](../../assets/walkthrough/ref-business.png)

Next, find `ER1` (`ERR-ACCOUNT-REQUIRED`) in **Error Codes**. Its `business rule` property refers to the ID `R-ACCOUNT-REQUIRED`.

![ER1 refers to R-ACCOUNT-REQUIRED and targets E-ValidationMessage](../../assets/walkthrough/ref-errors.png)

<div id="first-violation"></div>

## Stop checking at the first violation

At the fictional Lantern Ridge Observatory, list the wind rule first under `first violation:` to report high wind before a bright sky or a locked cover. Several actions can share this order.

```markdown markvspec-fragment section=business-rules
### R4:R-DomeReadiness Dome readiness
- first violation:
  - R-Wind
  - R-Twilight
  - R-Cover
- effect: Return the code of the first violation as the reason.

### R5:R-Wind High wind
- when: The highest gust recorded in the last minute is at least 12 metres per second.
- message: GUST

### R6:R-Twilight Sky too bright
- when: The Sun is less than 8 degrees below the horizon at the start of the session.
- message: GLOW

### R7:R-Cover Protective cover locked
- when: The sensor still reports the protective cover is locked.
- message: COVER
```

List at least one individual rule ID from the same document. `R5` is a display marker. Undefined IDs, duplicates, self-references and nested lists of checks are errors. The check passes if no rule is violated. A violation skips the remaining checks. Use `stop` in a case to end the action.

Read the decision table for order and conditions. Follow R7 through R4 to the [steps and receiving cases](actions.md#rule-check). Neither `priority` nor message availability changes the order. The table lists nonempty `messages` in source order, including duplicates. An empty list falls back to `message`. A rule without either can still end the check.

`R-DomeReadiness.messages` refers only to the parent’s own messages. The example specifies the return policy in `effect`. The table does not select a return value or display a message automatically. Specify the text to show with `display.message`.

## Named decisions

Add `#### Results` after descriptions and messages inside a rule such as `### R-Fields Field policy`.
Give each result a name, type and input.

```markdown markvspec-skip reason=requires-cross-section-context
#### Results

- 会員名区分: enum(required, optional, hidden)
  - from: ${model.profile.nameCode}
- 性別区分: enum(required, optional, hidden)
  - from: ${model.profile.genderCode}
- 確認可能: boolean
  - from: A reviewer has approved the profile.
```

The first two declarations can also share their type. Reversing the order preserves each explicit input binding.

```markdown markvspec-skip reason=requires-cross-section-context
#### Results

- each: enum(required, optional, hidden)
  - 性別区分: ${model.profile.genderCode}
  - 会員名区分: ${model.profile.nameCode}
```

Types are `boolean` and `enum(...)` with at least two distinct values. Names and enum values accept Unicode letters and numbers, hyphens and underscores. The result name `each` is reserved.
An individual result requires exactly one `from`. A batch needs at least one name and input pair.

Layout's `visible when: ${rule.会員名区分} != hidden` and the validation guard `when: ${rule.会員名区分} = required` share a result. Use the same syntax in Elements and Actions.
References stay stable across rule ID changes. Duplicate names across rules or after batch expansion and undefined names such as `${rule.unknown}` are errors.
Templates and partials resolve names within their own documents. The Results table shows the input, defining rule, definition line and use lines.
Declarations alone do not compute decisions. Prose remains descriptive and uncomputed values appear as unevaluated.

[Anonymous comparison example](../../../examples/showcase/rule-results.html)

## Inputs, expressions and mappings

Optional `#### Inputs` maps aliases to acquired model or entry paths. In the [decisions example](../../../examples/showcase/decisions.html), `hasErrors: ${model.profile.errors}` is local to the rule. Use `${input.hasErrors}` inside its Results. Aliases neither perform I/O nor extend lifetimes.

`from` accepts booleans, state names, double-quoted strings, integers, null and qualified references. Precedence is parentheses, `=` or `!=`, NOT, AND, OR. Bare enum labels are allowed on the right of comparisons. Evaluation short-circuits left to right. Missing data, type errors, unknown values, cycles and prose return an unevaluated reason when needed. Explicit null is a value. Under `map:` give one typed JSON key per result mapping, e.g. `"0": required`.

**To check which decision the rule returns**, pass the screen specification and a separate JSON file containing the values at that moment to [the CLI’s `evaluate` command](./cli.md#evaluation). Read the result in the terminal. Keep the JSON input separate from the Markdown specification.

With `{"phase":"initial","query":"restoreInput=true","state":"editing","model":{"profile":{"errors":false}}}`, evaluate returns true for restore. Entry access expires for display (default) and confirm. State and phase are independent. Results, visibility and validation guards share the same snapshot.

Only declared enum members of the left result may appear unquoted on the right. Quote strings and use `${input.name}` for local aliases on either side.

In [Decisions](../../../examples/showcase/decisions.html), `${rule.field} = required` works because the left result declares `required`. The comparison `${rule.field} = bogus` stays unevaluated. Even quoting the string leaves it outside the enum.

If you use `map`, supply one per result declaration. Empty maps, duplicate input keys and outputs outside the result type are errors. Keys are JSON strings, numbers, booleans or null. The inputs `"0"` and `0` are distinct. Different inputs can share an output. Check the Input column in Results for `from`, alias bindings and mappings.

[Compare rules and messages in the output](output.md#rules)

## Error Codes

In [Form Submit Flow](../../../examples/showcase/form-submit-flow.html), `ER1` is a marker. Actions and validations refer to the code `ERR-EMAIL-ALREADY-REGISTERED`. Each definition in `## Error Codes` requires all four properties below. Omitting any one is an error.

- `business rule: R-EmailMustBeUnique` identifies the rule.
- `target: E-EmailInput.error` records the destination. An undefined rule or a direct ID for a missing element or layout is an error.
- `message: This email address is already registered.` records the wording for the table.
- `display` accepts `inline`, `form`, `global`, `banner`, `toast`, `dialog` and `none`. Other values raise a warning. Even `none` requires the other three properties.

This example uses `inline`. The [Sections example](sections.md#error-codes) uses `banner` for the same code in a different specification. When you edit the action’s `display.target` or the rule’s `messages`, check and update the table’s `target`, `display` and `message` manually. Changes do not propagate automatically. See the [feedback walkthrough](../guide/actions.md).

### Check a target ending in `.error`

In Form Submit Flow, change only the code’s `target`. A bare `E-Missing` produces an error. Both `E-Missing.error` and `E-EmailInput.error` pass this check, but only the latter points to a defined field. Strip the suffix, find the input under Elements and compare the case’s `display.target`.

## Action Result Cases

[Choose between input validation and policy](../guide/validation.md), then follow the [response example in Actions](actions.md#receive-and-result) for a server decision.

When an action result is a business rule violation, put `business rule:` under
`case: business-rule-violation`. Other case names with `business rule:` are
reported as non-canonical.

In [Form Submit Flow](../../../examples/showcase/form-submit-flow.html), an empty address stops `A-SubmitRequest.P1` before submission. The field displays `V-SubmitRequest.messages`. With valid input, P2 sends the request. The `sent` case means the response is still pending. Only a 409 received in `A-HandleSubmitResponse.P1` displays `R-EmailMustBeUnique.messages` in the same field. Check `idle-duplicate-email` in State Views.

```markdown markvspec-skip reason=requires-rule-error-context
## Actions

### A1:A-SubmitRequest Submit request

#### P2: Process Submit subscription
- server:
  - SubscriptionService.create()
  - params:
    - email: E-EmailInput.value
    - plan: E-PlanSelect.value
- result:
  - subscription creation request
- case: sent
  - state: submitting

### A2:A-HandleSubmitResponse Handle submit response

#### From
- submitting
#### P1: Process Handle server response
- receive:
  - response: A-SubmitRequest.P2.response
- case: business-rule-violation
  - response: 409 duplicate email
  - business rule: R-EmailMustBeUnique
  - error code: ERR-EMAIL-ALREADY-REGISTERED
  - state: idle
  - display:
    - target: E-EmailInput.error
    - message: R-EmailMustBeUnique.messages
```

## Difference From Validator Diagnostics

A duplicate registration can produce `ERR-EMAIL-ALREADY-REGISTERED` in your application. A missing `target` in that code definition produces a diagnostic about your specification. Validator Diagnostics are tool output from parser / validator checks. `## Business Rules` is author-written specification content for screen decisions.

## Notes

- Put required fields, formats, and ranges in [Validations](./validations.md).
- Put simple multi-field comparisons in [Validations](./validations.md) as `## Cross-field Validations`.
- Put server response errors in [Actions](./actions.md) response `case:` entries with `display`.
- Put request/response branches in `case:` entries under [Actions](./actions.md).
- `## Business Rules` is human-authored specification content. It is not where Validator Diagnostics are written.
- Use stable IDs such as `E-*` and `A-*` when a rule refers to elements or actions.
- Write conditions that matter to the screen specification, not CSS or implementation branches.

## Related Pages

- [Actions](./actions.md)
- [Validations](./validations.md)
- [IDs](./ids.md)
- [Limitations](./limitations.md)
- [Account Settings](../../../examples/showcase/history-and-errors.html)
