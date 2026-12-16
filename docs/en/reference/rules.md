# Business Rules

<!-- markvspec-coverage:reference.page.rules -->

`## Business Rules` describes business rules and screen-specific decisions. Keep it separate from input validation, tool diagnostics, and implementation-level if statements.

Use Business Rules when the decision depends on product meaning: permissions, account status, plan restrictions, stock, or a business decision that reads multiple values. Do not use this section for basic input shape such as required, format, min, max, or simple field comparison. Use [Validations](./validations.md) for those checks.

## Syntax You Can Write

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

<!-- markvspec-generated:reference-rules:start -->
This block is generated from `packages/core/src/grammar-definition.ts`. Do not hand-edit it; update the grammar definition and regenerate the docs.

#### Business Rule Properties

| Item | Classification | Output | Diagnostic | Description |
| --- | --- | --- | --- | --- |
| `marker` | `canonical` | represented | - | Business Rule property. |
| `description` | `canonical` | represented | - | Business Rule property. |
| `when` | `canonical` | represented | - | Business Rule property. |
| `effect` | `canonical` | represented | - | Business Rule property. |
| `message` | `canonical` | represented | - | Business Rule property. |
| `messages` | `canonical` | represented | - | Business Rule property. |
| `appliesTo` | `canonical` | represented | - | Business Rule property. |
| `priority` | `canonical` | represented | - | Business Rule property. |

#### Error Code Properties

| Item | Classification | Output | Diagnostic | Description |
| --- | --- | --- | --- | --- |
| `marker` | `canonical` | represented | - | Error Code property. |
| `business rule` | `canonical` | represented | - | Error Code property. |
| `target` | `canonical` | represented | - | Error Code property. |
| `message` | `canonical` | represented | - | Error Code property. |
| `display` | `canonical` | represented | - | Error Code property. |
| `tone` | `canonical` | represented | - | Error Code property. |
| `description` | `canonical` | represented | - | Error Code property. |
<!-- markvspec-generated:reference-rules:end -->

## Small Example

```markdown markvspec-fragment section=business-rules
### R-EmptyResult Empty search result

- when: search returns no items
- effect: show E-EmptyMessage
- message: No matching results.
```

![History And Errors business rules preview](../../assets/vscode-previews/history-and-errors-vscode-preview.png)

## Action Result Cases

When an action result is a business rule violation, put `business rule:` under
`case: business-rule-violation`. Other case names with `business rule:` are
reported as non-canonical.

```markdown markvspec-skip reason=requires-rule-error-context
## Actions

### A-Submit Submit

#### P1: Process Submit request
- case: business-rule-violation
    - business rule: R-EmailMustBeUnique
    - error code: ERR-EMAIL-ALREADY-REGISTERED
    - display:
      - target: E-EmailInput.error
      - message: R-EmailMustBeUnique.messages
```

## Difference From Validator Diagnostics

Validator Diagnostics are tool output from parser / validator checks. `## Business Rules` is author-written specification content for screen decisions.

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

With `{"phase":"initial","query":"restoreInput=true","state":"editing","model":{"profile":{"errors":false}}}`, evaluate returns true for restore. Entry access expires for display (default) and confirm. State and phase are independent. Results, visibility and validation guards share the same snapshot.

Only declared enum members of the left result may appear unquoted on the right. Quote strings and use `${input.name}` for local aliases on either side.
