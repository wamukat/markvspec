# Actions

Actions describe what happens when users interact with a screen or when the screen loads. Splitting callers, processes, and result cases makes UI and API behavior easier to review.

For older `- From` and `- Process P1` bullets, compare the diagnostics in the [migration example](./migration.md).

## Concept

An action describes one flow: where it is called from, what work runs, and how the screen changes as a result. Connect button and link clicks with `action: A-*` on the element. Put lifecycle events such as page load under `## Events`.

Put the work under `#### Pn: Process ...`. For an HTTP request, use `request:`;
for screen-local calculation or validation, use `sync:` or `receive:`. Use
`server:` only for a server-side service call that is not the HTTP request
itself. Put result branches under the process as `case:` entries, such as
success, failure, empty, and validation-error, then describe state changes,
navigation, display updates, or messages for each case.

## Minimal Example

This is an `## Actions` snippet. A complete screen file also defines the states,
layout, elements, and the button that calls the action.

```markdown markvspec-skip reason=requires-state-action-definitions
## Actions

### A-SubmitRequest Submit request

#### From
- idle
#### P1: Process Submit subscription
- case: sent
    - state: submitting
```

The button connection lives on `E-SubmitButton` with `action: A-SubmitRequest`. This example records the request start flow that needs review without depending on implementation function names.

## Common Patterns

- Connect user events with `action: A-*` on elements and lifecycle events with `## Events`.
- Put requests, calculations, and response handling in `#### Pn: Process ...`.
- Put success, failure, empty, and other branches under the relevant process as `case:`.
- Reference element values as request parameters, such as `email: E-EmailInput.value`.
- If work starts a loading view, put `state: loading` under the sending process `case: sent`.
- Split navigation, state changes, partial updates, and messages by result case.
- Do not overload one action with unrelated responsibilities. If the user operation is different, create a separate action.

## Example: Form Submit

This snippet focuses on action flow. The complete screen also defines the
referenced states, elements, layout groups, and validation result.

```markdown markvspec-skip reason=requires-validation-context
## Actions

### A-SubmitRequest Submit request

#### From
- idle
#### P1: Process Check validation
- receive:
    - validation: V-SubmitRequest.result
- case: invalid
    - display:
      - target: E-EmailInput.error
      - message: V-SubmitRequest.messages
    - stop
#### P2: Process Submit subscription
- case: sent
    - state: submitting

### A-HandleSubmitResponse Handle submit response

#### From
- submitting
#### P1: Process Handle server response
- receive:
    - response: A-SubmitRequest.P2.response
- case: success
    - navigate: SCR-THANK-YOU
- case: failure
    - state: idle
    - display:
      - target: L-MessageArea
      - element: E-SubmitError
```

This keeps validation, request start, response handling, and result-specific UI changes in one place. In VS Code preview, you can switch states and verify which case creates which UI.

![Form Submit Flow action preview](../../assets/vscode-previews/form-submit-flow-vscode-preview.png)

Use [Scenarios](./scenarios.md) when you want to pin a named preview case to one
of these action results, such as `A-SubmitRequest.P1.invalid` or a toast shown
after success.

## Where to write navigation and errors

In [Form Submit Flow](../../../examples/showcase/form-submit-flow.html),
process P1 of `A-HandleSubmitResponse` handles registration. These two cases
record what happens and use IDs to point to the rule and message.

```markdown markvspec-skip reason=requires-actions-context
- case: success
  - response: 201 created
  - navigate: SCR-THANK-YOU
- case: business-rule-violation
  - response: 409 duplicate email
  - business rule: R-EmailMustBeUnique
  - error code: ERR-EMAIL-ALREADY-REGISTERED
  - state: idle
  - display:
    - target: E-EmailInput.error
    - message: R-EmailMustBeUnique.messages
```

| Change | Where to edit |
| --- | --- |
| Destination after registration | Edit `navigate` in `success`. Keep the destination out of the business rule. |
| What counts as a duplicate | Describe the policy in `R-EmailMustBeUnique` under Business Rules. Check P1's `response` if the service signals a duplicate differently. |
| Error wording | Edit `messages` on that rule. The action reads `R-EmailMustBeUnique.messages`. |
| Error location | Edit `display.target` in `business-rule-violation`. Here `E-EmailInput.error` places the message on the email field. |

To make the Error Codes table readable on its own, `ERR-EMAIL-ALREADY-REGISTERED`
links the `business rule` and repeats the `message`, `target`, and `display` style.
The table in this example does not inherit the text or location automatically.
Update the row when either changes.

Compare the wireframes in VS Code preview, static HTML and PDF. Check the
message under the email field. The specification tables also list other outcomes.

| Scenario | Email field error | Source |
| --- | --- | --- |
| `idle-validation-error` | Email is required | `A-SubmitRequest.P1.invalid` → `V-SubmitRequest.messages` |
| `idle-duplicate-email` | Email is already registered | `A-HandleSubmitResponse.P1.business-rule-violation` → `R-EmailMustBeUnique.messages` |
| `idle`, `idle-submit-error`, `idle-submit-response-error` | Neither message | No field message specified |

In Action Details, find `409 duplicate email` under
`A-HandleSubmitResponse`. Match `E-EmailInput.error` and the rule in
`R-EmailMustBeUnique.messages` to ER1 in Error Codes to read the message.
The `cases` entry `A-HandleSubmitResponse.P1.business-rule-violation` selects an
outcome. A case reference cannot insert the value of `navigate` into other prose.

## Next Reading

- [States](./states.md)
- [Scenarios](./scenarios.md)
- [Partial Updates](./partial-updates.md)
- [Form Submit Flow](../../../examples/showcase/form-submit-flow.html)
- [Reference](../reference/index.md)
