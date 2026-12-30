# Actions

A missing password should stop **Sign in** before it sends anything. A wrong password can reach the server and still be rejected. Separating the request from the response lets you decide when to show a progress indicator and which reply should open the home screen.

If you are adding checks after submission to an existing screen, [start with the first violation for each field](./validation.md#submitted-field-checks). If you are learning how requests and responses fit together, start with the Login walkthrough in the first section. For the registration example, [see how a 409 reply displays an error under the email field](#where-to-write-navigation-and-errors).

If you received a specification, see [how to read HTML and PDF files](../reference/output.md) to find the outcome of a request and where errors appear.

<div id="concept"></div>

<div id="minimal-example"></div>

<div id="example-form-submit"></div>

## Follow a request and its response

In the source for [Login](../../../examples/showcase/login-basic.html), start at `action: A-SubmitLogin` on `E-SignInButton`. The preview shows the flow and its outcomes without sending credentials.

1. **Check input.** `A-SubmitLogin` starts in `idle`. Step `P1` reads [the result of `V-LoginForm`](./validation.md). The `invalid` case displays a message and stops. The `valid` case continues to `P2`.
2. **Submit.** Step `P2` sends the email, password and remember-me choice to `POST /login`. A `send-failed` result returns to `idle`. The `sent` case starts [authentication](./states.md). The user is still waiting for a decision.
3. **Read the reply.** In `A-HandleLoginResponse`, step `P1` receives `A-SubmitLogin.P2.response`. A `200` response navigates to `SCR-HOME`. A `401` response returns to `idle` and displays `E-AuthErrorBanner` in `L-MessageArea`.

In Login, use **A1** beside **Sign in** to find the action details. In **P1 Check validation**, find **Validation result** above the `invalid` and `valid` branches. Both use the result of `V1` (`V-LoginForm`). The `invalid` branch ends at **stop process**.

![On invalid input the step displays E-ValidationMessage in L-MessageArea and stops](../../assets/walkthrough/login-invalid.png)

For valid input, find `sent` under **Dispatch results** in **P2 Submit login**. In **A2 → P1 Handle response**, the **Response** above the branches points back to `A1.P2`. Follow the response condition `200 authenticated` to the home screen.

![Submit login enters authenticating on sent and returns to idle on send-failed](../../assets/walkthrough/login-submit.png) ![Handle response navigates home on 200 and displays an error on 401](../../assets/walkthrough/login-response.png)

### Stop before sending an incomplete form

This excerpt from [Login](../../../examples/showcase/login-basic.html) shows the first step of `A-SubmitLogin`. Here `receive` reads the validation result.

```markdown markvspec-skip reason=requires-actions-context
#### P1: Process Check validation
- receive:
  - validation: V-LoginForm.result
- case: invalid
  - description: required field missing
  - display:
    - target: L-MessageArea
    - element: E-ValidationMessage
  - stop
- case: valid
  - description: all required fields are valid
  - continue
```

With missing input, `stop` ends the action. In **State Views**, find `idle-validation-error` and check **Display Content Spec** for the message in `L-MessageArea`. Only `continue` lets `P2` send the login request.

<div id="common-patterns"></div>

<div id="write-your-own-flow"></div>

## Define triggers, starting states, and process steps

Use `action` on a button or `## Events` for triggers such as page load. List allowed starting states under `#### From`. Describe the work under `#### P1: Process ...`. Use `request` to send, `receive` to read a result and `case` for each outcome.

Keep steps in sequence when one needs the previous result. To fetch a profile and points independently and decide what to show once both arrive, see [parallel steps and resolution](../reference/actions.md#parallel-and-resolve).

## Where to write navigation and errors

Login shows a banner above the form when the server replies with `401`. The rest of this section uses [Form Submit Flow](../../../examples/showcase/form-submit-flow.html) to show how a registration form handles a `409` reply. Compare [receipt and outcomes](../reference/actions.md#receive-and-result) in that example.
Process P1 of `A-HandleSubmitResponse` handles registration. These two cases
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

In **State Views → desktop → idle**, check **Input Form Spec**. Email is required and Plan is optional. Compare the wireframes in VS Code preview, static HTML and PDF. The plain `idle` view has no error.

| Outcome | Scenario | What to check |
| --- | --- | --- |
| Missing email | `idle-validation-error` | `A-SubmitRequest.P1.invalid` shows `V-SubmitRequest.messages` under Email and stops before sending. |
| Request could not be sent | `idle-submit-error` | `A-SubmitRequest.P2.send-failed` displays `E-SubmitError` below the form in `L-MessageArea`. |
| Duplicate email (409) | `idle-duplicate-email` | `A-HandleSubmitResponse.P1.business-rule-violation` shows `R-EmailMustBeUnique.messages` under Email only. The banner stays hidden. |
| Other 4xx or any 5xx | `idle-submit-response-error` | `A-HandleSubmitResponse.P1.failure` shows the same banner as a failed send. The email field has no error. |

A successful send puts the form in `submitting`, which disables it until the reply. Each failure leaves the form in `idle` for another attempt. For a `201` reply, follow `success` to `SCR-THANK-YOU` in Action Details.

In Action Details, find `409 duplicate email` under
`A-HandleSubmitResponse`. Check that the condition for `failure` reads
`4xx except 409, or 5xx` so only `business-rule-violation` handles a 409.
Match `E-EmailInput.error` and the rule in
`R-EmailMustBeUnique.messages` to ER1 in Error Codes to read the message.
The `cases` entry `A-HandleSubmitResponse.P1.business-rule-violation` selects an
outcome. A case reference cannot insert the value of `navigate` into other prose.

## Trace values across requests or screens

Use these separate examples when you need to trace request parameters or data carried over to another screen. The Login and Form Submit Flow walkthroughs above cover sending and handling a response.

<div id="separate-incoming-and-outgoing-values-in-080"></div>

### Separate incoming and outgoing values

<details>
<summary>Compare Catalog’s initial GET and another screen’s outgoing parameters</summary>

Open [Catalog](../../../examples/showcase/catalog.html) and count the requests as you follow the flow.

1. Read the incoming values in `GET route` under `## Entry Points`. Use `on missing` for an absent key and `on blank` for empty or whitespace-only input. In [Listing](../../../examples/showcase/listing.html), an absent page defaults to 1. A supplied 0 passes the input check and becomes 1 through `replace`.
2. Under `## Events`, `page.load: A-Prepare` starts an access check in `server`. The main GET has already arrived. Sending it again as a `request` would duplicate it.
3. Put `after initial display: A-Content` only on the allowed branch. Expect one extra fetch after the initial response if allowed and none if denied. Partial updates do not repeat initialization.
In the separate [Preferences](../../../examples/showcase/preferences.html) example, nest `send when: E-InterestCheckbox.checked` under `interestList[].interestFlg: "1"`. An unchecked row still sends its ID and name and omits just the flag key.

</details>

### Pass values between screens

<details>
<summary>Follow a saved draft from enrollment to receipt</summary>

In [Enroll](../../../examples/showcase/enroll.html), `next` runs `save: draft = ${model.draft}`. In [Review](../../../examples/showcase/review.html), `read` uses `restore: SCR-ENROLL.A-Go.P1.next.draft = ${model.draft}` to read the draft and keep it available. On success, save the completion data and `discard` the draft. Once `first` in [Receipt](../../../examples/showcase/receipt.html) runs `consume`, the same data cannot be consumed again.

Validate the related documents together. Verify storage and expiry in the application. See [requests and transfers](../reference/actions.md).

</details>

#### Trace entry and confirmation across tabs

<details>
<summary>Follow a separate points redemption example</summary>

Can the points still shown on a confirmation page be redeemed after someone enters a new amount in another tab? Open [Enter points for redemption](../../../examples/08-contracts/redemption-entry.vspec.md), [Review a points redemption](../../../examples/08-contracts/redemption-review.vspec.md), and [Points redemption receipt](../../../examples/08-contracts/redemption-receipt.vspec.md). In *Review a points redemption*, find **When another tab submits a new entry** at the end of Actions. Each example starts from the same setup.

When editing your own screen specification, compare `source` and `scope` in `Screen Data` with Actions to see what supplies a value, what reads it, and when it is removed. In the entry screen, find where `save` replaces the latest application at the same public path. In the review screen, find where `restore` reads the value and keeps it available. Compare the display details, the latest application, and the value bound to the identifier. Follow the first confirmation to see what it compares, what it reads and removes with `consume`, and what it removes with `discard`. Then find the saved result that a repeat submission looks up first. Use the notes to compare the branch, destination, redemption amount, and request count when the other tab's entry POST is followed by a confirmation GET, when that GET has yet to run, and when a confirmation is resubmitted.

[Handoff validation](../reference/actions.md#case-specific-handoff) checks public paths and field types. Compare the expected sequence, identifier validity, redemption outcome, and request count in the notes with Actions and the validation definitions, and verify those requirements in the application.

</details>

## Next Reading

- [States](./states.md)
- [Scenarios](./scenarios.md)
- [Partial Updates](./partial-updates.md)
- [Form Submit Flow](../../../examples/showcase/form-submit-flow.html)
- [Reference](../reference/index.md)

For older `- From` and `- Process P1` bullets, compare the diagnostics in the [migration example](./migration.md).
