# Actions

<!-- markvspec-coverage:reference.page.actions -->

A button’s `action` or a trigger in [`## Events`](./sections.md#events) calls an action. Define its starting conditions and outcomes in `## Actions`.

- **Trigger and timing.** Look up the [heading](#action-heading) and [starting states and steps](#blocks). Separate [Entry Points](#entry-points) from [later requests](#initial-response-boundary).
- **Request data and concurrency.** Check [HTTP requests](#http-request), [competing requests](#request-supersession), [conditional sending](#conditional-sending) and [nested request keys](#nested-request-keys).
- **Check inputs in order.** [Stop at the first violation for each field](#field-validation-order).
- **Trace a failure.** [Link a check to a receiving case](#rule-check) when several causes share one failure message.
- **Results.** Check [receipt and outcomes](#receive-and-result). Choose [navigation](#navigation), [updates and assignments](#update-model-and-view), a [partial update](#partial-update), [Screen Data](#screen-data) or a [handoff](#case-specific-handoff).

## Syntax You Can Write

In [Login](../../../examples/showcase/login-basic.html), `E-SignInButton` calls `A-SubmitLogin`. This excerpt starts after validation in `P1`. The `sent` case in `P2` starts the wait for a reply. The next action receives `A-SubmitLogin.P2.response`. For a `401` response, `target` identifies the destination and `element` supplies the content of the error.

```markdown markvspec-skip reason=requires-actions-context
#### P2: Process Submit login
- request:
  - method: POST
  - path: /login
  - params:
    - email: E-EmailInput.value
    - password: E-PasswordInput.value
    - rememberMe: E-RememberMe.value
- result:
  - login submission request
- case: sent
  - state: authenticating
- case: send-failed
  - state: idle
  - display:
    - target: L-MessageArea
    - element: E-RequestErrorBanner

### A2:A-HandleLoginResponse Handle login response

#### From
- authenticating
#### P1: Process Handle response
- receive:
  - response: A-SubmitLogin.P2.response
- case: success
  - response: 200 authenticated
  - navigate: SCR-HOME
- case: failure
  - response: 401 invalid credentials
  - state: idle
  - display:
    - target: L-MessageArea
    - element: E-AuthErrorBanner
```

### Action Heading

Declare an action with `### A-* Name`. When you want the preview to show an
action marker, write `### marker:A-* Name`.

These are heading snippets only.

```markdown markvspec-skip reason=requires-actions-context
### A-RefreshList Refresh list

### A1:A-RefreshList Refresh list
```

### Blocks

List allowed starting states under `#### From`. Split work into steps starting with `#### P1: Process ...`. Reusing `P1` within an action is an error. A missing trigger (`action.missingTrigger`) or an unrecognized one (`action.invalidTrigger`) triggers a warning. Check the element’s `action`, [Events](./sections.md#events) or receipt of a sending step’s response.

- Use `request` for an HTTP request, `server` for a service call within an incoming request and `sync` for a synchronous calculation. For example, nest `- calculate()` under `sync:`. See [Sync Diagnostics](./grammar.md#sync-diagnostics) for entries without values.
- Combining `request` and `sync` in one step triggers a warning. Separate calculation and dispatch.
- A step can contain immediate effects alone, such as `state`. Direct effects mixed with execution details or with result classification (`receive`, `result` or `case`) trigger warnings. Move conditional effects into their `case`.
- A `case` with `response` in a step that receives no response triggers a warning. Use `description` for explanations such as request sent.

#### Case and Otherwise

In [Login validation](../guide/actions.md), `invalid` ends the action with `stop` and `valid` advances to the next step with `continue`. If used, put just one directive last, directly under `case`. Using both, adding `state` after `stop` or wrapping the directive in `Effects` triggers warnings.

Use a step’s `case` for a named outcome and `#### Otherwise` for the action’s fallback. This excerpt belongs inside an action. Both `stop` and `continue` trigger warnings in Otherwise.

```markdown markvspec-skip reason=requires-action-heading
#### P1: Process Open settings
- case: allowed
  - navigate: SCR-SETTINGS

#### Otherwise
- state: idle
```

#### Process conditions

Put `when` or `skip when` directly under the step to control the entire request. The step skips the request if `when: idle` is false or `skip when: idle` is true. A false [`send when`](#conditional-sending) omits only its key.

<details>
<summary>Check whether a step sends a request with the CLI</summary>

Pass the screen specification and a separate JSON file with the values at that moment to [`evaluate`](./cli.md#evaluation). Keep the JSON input separate from the Markdown specification. Read the result in the terminal. If the step condition is unknown, `evaluate` blocks the request.

</details>

#### Parallel and Resolve

Give independent steps the same `parallel` name. Begin the collecting step’s name with `Resolve` and set `resolve` to a group in that action. Naming a group that does not exist is an error. Using `stop`, `state` or `navigate` in a parallel step’s `case` triggers a warning. Use `continue` and decide the final transition after collection.

```markdown markvspec-skip reason=requires-action-heading
#### P1: Process Read profile
- parallel: load
- sync:
  - loadProfile()
- case: ok
  - description: ready
  - continue

#### P2: Process Read points
- parallel: load
- sync:
  - loadPoints()

#### P3: Process Resolve load
- resolve: load
- case: ready
  - state: idle
```

[Parallel Initial Load](../../../examples/showcase/parallel-initial-load.html) uses `group: initial-load`, which acts like `parallel` in ordinary steps. In steps starting with `Resolve`, `group` acts like `resolve`. In `A-HandleInitialLoadResponse.P1`, check both the profile (`A-InitialLoad.P1.response`) and points (`A-InitialLoad.P2.response`). Two successes lead to `ready` and `idle`. Either failure leads to `failed` and `initialize-error`. Preview does not run the calls in parallel.

[Data under an action](#action-data) follows the [Screen Data](#screen-data) declaration rules.

<!-- markvspec-generated:reference-actions:start -->
<!-- Generated from packages/core/src/grammar-definition.ts. Edit the definition and run npm run docs:reference. -->

### Action Top-Level Structured Items

| Item | Classification | Output | Diagnostic | Description |
| --- | --- | --- | --- | --- |
| `#### Data` | `canonical` | represented | - | Screen data declarations. |
| `#### From` | `canonical` | represented | - | Action source states subsection. |
| `#### Pn: Process` | `canonical` | represented | - | Marked process step subsection. |
| `#### Otherwise` | `canonical` | represented | - | Fallback outcome subsection. |
| `Triggered` | `non-canonical` | not represented | `warning` | Legacy trigger wrapper. Use Element action or Events. |

### Process Structured Items

| Item | Classification | Output | Diagnostic | Description |
| --- | --- | --- | --- | --- |
| `request` | `canonical` | represented | - | HTTP request block. |
| `supersede requests in` | `canonical` | represented | - | Optional Layout ID for requests that supersede one another. Write it directly under `request`, once per block. |
| `receive` | `canonical` | represented | - | External result block. |
| `sync` | `canonical` | represented | - | Synchronous service or calculation detail. |
| `server` | `canonical` | represented | - | Server-side service call detail. HTTP method/path belongs under request. |
| `response` | `canonical` | represented | - | Source under `receive` or response condition under `case`. |
| `validation` | `canonical` | represented | - | Read a result such as `V-LoginForm.result` under `receive`. |
| `validations for field` | `canonical` | represented | - | Input element ID (E-*) with an independent validation list directly under a Process. Specify each field once per Process. |
| `when` | `canonical` | represented | - | Process guard. |
| `skip when` | `canonical` | represented | - | Skip guard. |
| `row from` | `canonical` | represented | - | One triggering Element ID (E-*) placed in a repeated Layout. Declare it directly under the Process that uses the clicked row. |
| `check` | `canonical` | represented | - | Reference to a local Business Rule directly under a Process or case. |
| `parallel` | `canonical` | represented | - | Parallel process group. |
| `resolve` | `canonical` | represented | - | Resolve process group. |
| `case` | `canonical` | represented | - | Process result branch. |
| `includes violation` | `canonical` | represented | - | Reference to a Business Rule violation as one possible cause of a receiving case. |
| `state` | `canonical` | represented | - | Immediate state transition effect. |
| `navigate` | `canonical` | represented | - | Immediate navigation effect. |
| `display` | `canonical` | represented | - | Display effect block. |
| `update` | `canonical` | represented | - | Partial update effect block. |
| `model` | `canonical` | represented | - | Structured model side effect. |
| `view` | `canonical` | represented | - | Structured view side effect. |
| `stop` | `canonical` | represented | - | End the case with this directive to stop processing. |
| `save` | `canonical` | represented | - | Case transfer. |
| `restore` | `canonical` | represented | - | Case transfer. |
| `consume` | `canonical` | represented | - | Case transfer. |
| `discard` | `canonical` | represented | - | Case transfer. |
| `send when` | `canonical` | represented | - | Use once under an individual `request` parameter in `params`. |
| `after initial display` | `canonical` | represented | - | End the initial display case with this directive to start a follow-up action once. |
| `continue` | `canonical` | represented | - | End the case with this directive to advance to the next step. |
| `Effects` | `non-canonical` | not represented | `warning` | Legacy effect wrapper. |
| `input` | `non-canonical` | not represented | `warning` | Old process wrapper label. |
| `inputs` | `non-canonical` | not represented | `warning` | Old process wrapper label. |
| `condition` | `non-canonical` | not represented | `warning` | Old process wrapper label. |
| `conditions` | `non-canonical` | not represented | `warning` | Old process wrapper label. |
| `cases` | `non-canonical` | not represented | `warning` | Old process wrapper label. |

#### Field Validation Items

| Item | Classification | Output | Diagnostic | Description |
| --- | --- | --- | --- | --- |
| `first violation` | `canonical` | represented | - | Value-less list of local Validation IDs (V-*) in order. The first violation ends the checks for this field. |

#### Display Items

| Item | Classification | Output | Diagnostic | Description |
| --- | --- | --- | --- | --- |
| `target` | `canonical` | represented | - | Element, field error or region receiving the content. |
| `element` | `canonical` | represented | - | ID of the element to display. |
| `message` | `canonical` | represented | - | Reference wording defined in a validation with `V-*.messages` or in a business rule with `R-*.messages`. Literal text produces a warning and causes validation with `--fail-on-warnings` to fail. |
| `partial` | `canonical` | represented | - | ID of the partial to display. |
| `match by` | `canonical` | represented | - | [Row property used to match repeated fields](#match-by). Requires a `V-*.messages` reference in `message`. |
<!-- markvspec-generated:reference-actions:end -->

These rows cover both step-level and nested keys. A step with both a direct effect and a `case` triggers a warning. [Move the effect into the branch](#blocks).

### HTTP Request

Put HTTP request details under `request:` inside a `#### Pn: Process ...`
subsection, then write the method/path and request parameters. Use `server:`
only when you need to describe a server-side service call that is not the HTTP
request itself.

This is a `Process` snippet inside an action.

For `${route.userId}` to resolve, declare `route: /users/:userId` in the screen’s front matter.

```markdown markvspec-skip reason=requires-action-heading
#### P1: Process Load profile
- request:
  - method: GET
  - path: /profile
  - params:
    - userId: ${route.userId}
```

<div id="request-supersession"></div>

**Competing requests and their responses**

Use `supersede requests in: L-ListRegion` when a new request should cancel an earlier request for the same list. Write it directly under `request`, at the same depth as `method`, `path` and `params`. In these excerpts, filtering and reloading compete. Initial load requests the same URL and omits the declaration, so it runs independently.

A step that declares a scope can contain only one `request:` block. Keep the method, path and parameters for one request in the same block. For separate requests, give each its own `Process` step and update the receiving `receive.response` references to those steps.

<details>
<summary>Check the request limit when exporting a handoff with the CLI</summary>

With `--format handoff`, use one `request:` block per sending step even when you omit the scope.

</details>

```markdown markvspec-skip reason=requires-cross-section-context
### A-Filter Filter list
#### P1: Process Request filtered items
- request:
  - method: GET
  - path: /items
  - supersede requests in: L-ListRegion
  - params:
    - category: "books"

### A-Reload Reload list
#### P1: Process Request fresh items
- request:
  - method: GET
  - path: /items
  - supersede requests in: L-ListRegion

### A-HandleListResponse Apply list response
#### P1: Process Read response
- receive:
  - response: A-Filter.P1.response
  - response: A-Reload.P1.response
  - response: A-InitialLoad.P1.response
```

Each `receive.response` identifies a sending action and step. The receiving step follows each reference back to its request and groups only the senders that declare the same scope. A request competes with repeated sends of its own step as well as sends from other steps in that scope. Different screens and separate placements of a partial have independent scopes. A request defined in a template references a Layout in that template and is independent of requests that use the same Layout ID in the screen. A button outside the layout can participate. An undeclared request inside it runs independently. The URL, source control, waiting area, receiving step and `display.target` or `update.target` do not determine the scope.

When the app starts sending a newer request in the same scope, it cancels the earlier request in flight and ignores all later notifications from it before matching any HTTP case. A filter click that fails validation before sending leaves the earlier request active. For example, if filtering sends first and reloading sends next, the reload result is the only result that can be applied. A late filter success cannot replace a reload failure. Any old success, failure or cancellation notification leaves the display, state, loading indicator, URL, history and scroll position as they are, whether the reload is pending or has already finished. Apply the latest result to end its wait. The declaration does not undo an already-applied result or server-side work.

Use [starting states and steps](#blocks) to describe when another operation can start, States and Layout to describe what remains visible while waiting, and the receiving cases to describe where the result goes and what follows. MarkVSpec validates and displays the declared scope and linked steps. The app implements sending, cancellation and result ordering.

The declaration is optional and takes one defined Layout ID per request. See [Action Grammar](./grammar.md#action-grammar) for line-level errors. A key named `supersede requests in` inside `request.params` is an HTTP parameter and has no effect on competition.

#### Conditional sending

**Screen specification syntax**

Nest one `send when` guard directly below a `request.params` item. Use [process conditions](#process-conditions) to control the whole request. The examples come from [Preferences](../../../examples/showcase/preferences.html) and [Catalog](../../../examples/showcase/catalog.html).

```markdown
- interestList[].interestFlg: "1"
  - send when: E-InterestCheckbox.checked
- usageStatus: ${model.検索条件.利用状態}
  - send when: ${model.検索条件.利用状態} != null
```

A false guard skips only its key before reading its value. The control’s `src` pattern `${data.interestList[].field}` identifies the collection. Even a compound guard such as `send when: E-InterestCheckbox.checked AND true` checks every declaration and row binding statically.

Check the service contract separately for nullable arguments and whether a subsequent request omits a value.

<details>
<summary>Preview which keys a request sends with the CLI</summary>

Pass ordered rows such as `{"E-Id":{"value":0},"E-Name":{"value":""},"E-InterestCheckbox":{"checked":false}}` in `rows.interestList` to `evaluate`. Use `elements` for standalone controls. Evaluation uses the `src` pattern without executing external expressions and reads only the same-row values needed after short-circuiting.

With no guard or a true guard, strings, integers and booleans retain their values. Unknowns, missing values, non-boolean guards and null without a wire representation block the request. `requests` reports per-step projections without running actions or sending traffic.

</details>

#### Nested request keys

In `request.params`, repeat `name[].` at any depth before the final field name. In [Question options](../../../examples/showcase/question-options.html), `questions[].id` identifies each question and `questions[].options[].id` identifies each option within that question. Within a step, use unique keys and avoid mixing `[]` with explicit indexes such as `[0]` on the same collection.

`validate` checks the entire collection path in the `src` of controls used in values and `send when` conditions. For example, a Checkbox guarding `questions[].options[].selected` can use `${data.questions[].options[].selected}`. A control under `questions[].choices[]` belongs to a different row.

<details>
<summary>Check how the CLI expands nested request keys</summary>

`evaluate` expands only one level of indexes from `rows`. For an active step, nested keys retain their original names and report `blocked` with a reason, even for constant values. The request has `ready: false`. Supplying only the outer rows never results in partial expansion. Skipping the step still yields `skipped`.

</details>

<div id="repeated-request-sources"></div>

<div id="match-a-submitted-control-to-its-repeated-list"></div>

#### Request arrays for repeated controls

If `L-Question` repeats over `${data.questionList}`, put the answer control inside its Items and use `questionList[].chosenOptionIds: E-Answer.value` under `request.params`.

MarkVSpec traces the control to its repeated Layout after composition. A different array, an inconsistent explicit `src`, multiple placements in a viewport or a repeat source it cannot resolve can trigger a diagnostic. Use a matching `${data.listName}` or describe the mapping in the parameter value as prose when it cannot be expressed as a supported reference.

[Restoring questionnaire answers](../../../examples/08-contracts/repeated-question-errors.vspec.md) shows what the request sends for each list.

- **Selected IDs.** Choosing both “Gym” options sends `C1` and `C2` as two `chosenOptionIds` values for the same question. Clearing the selection omits those entries. Selecting an option with an empty ID sends one entry with an empty string.
- **All options.** Use `questionList[].answerOptions[].answerId` and `questionList[].answerOptions[].answerContent` to send the ID and label of every option in that question, including unselected options.
- **Interests.** The separate `interestList[]` sends `attrId` and `attrName` even for unchecked rows. The condition `send when: E-InterestCheckbox.checked` applies only to `interestList[].interestFlg`. Only checked rows send the flag value `"1"`.

Declare each parameter key once, even when `chosenOptionIds` sends multiple values. Keep fixed indexes out of the same list as `[]`. The request indexes describe the submitted order.

Use the question ID (`match by: questionId`) to [match errors after reloading](#match-by).

### Receive and result

In the [Login walkthrough](../guide/actions.md), input validation and the HTTP response have different sources.

| Location | Meaning in Login |
| --- | --- |
| `validation: V-LoginForm.result` under `receive` in P1 | Read the input check. Stop before sending if `invalid`. |
| `result:` directly in P2 | Describe the step’s output. Its child `- login submission request` names the request. |
| `response: A-SubmitLogin.P2.response` under `receive` in the handler | Identify the sending action and step. A missing action or a nonexistent marker such as `P9` is an error. |
| `response: 401 invalid credentials` under a `case` in that step | Classify the response received. |

Keep `result:` aligned with `request:`. Nesting it under `case: sent` raises a warning. Use `description:` to explain the branch.

Use `.result` to read a validation outcome. Directly under a step, `validation: V-LoginForm` triggers a warning and an undefined ID such as `validation: V-Missing.result` is an error. Under `receive` as below, the current validator reports neither issue. Compare the ID with the [validation declaration](./validations.md).

```markdown markvspec-skip reason=requires-actions-context
#### P1: Process Check validation
- receive:
  - validation: V-LoginForm.result
```

For a registration `409`, put the [`business rule`](./rules.md#action-result-cases) and [`error code`](./rules.md#error-codes) under `case: business-rule-violation`. Putting `business rule` under `receive` or `result` triggers a warning.

<div id="row-from"></div>

<div id="use-the-row-that-started-the-action"></div>

### Triggering row (`row from`)

In the step that uses the clicked row, put `row from: E-DetailLink` directly under `#### P1: Process …`. The element must trigger this action and have an actual placement inside a [repeated Layout](layout.md#row-placement). `From` still lists the screen states in which the action can start.

```markdown markvspec-skip reason=requires-actions-context
#### P1: Process Open the message detail
- row from: E-DetailLink
- case: selected
  - navigate: /messages/{messageNo}
  - params:
    - messageNo: ${row.messageNo}
  - stop
```

Clicking or pressing Enter selects that instance of the row. The step uses it even if a newer response replaces the list. Use a simple reference such as `${row.messageNo}` in the step’s case parameters. The selected row is available only to this step. A later step, a response receiver and the destination page need their own inputs. The braces in `navigate` show where the parameter belongs in the designed URL. Preview and export document the route and its parameters. Use the case description for decisions such as opening an external URL in another tab.

In [Messages](../../../examples/showcase/message-row-navigation.html), open the mobile view and follow the second “Inquiry” to `/messages/MSG02`. The desktop Table documents the column as text. In [Notices](../../../examples/showcase/notice-row-navigation.html), the two “New opening” links take different paths based on the row. ID 7 opens `/demo/bulletins/view?7` in the same tab. ID 8 uses the normalized external URL in a new tab, keeping the list state. Inspect the origin, repeated layout and case details for `A3.P1`.

<div id="field-validation-order"></div>

<div id="stop-at-the-first-violation-in-each-field"></div>

### Validation order within each field

When a step checks the current and new passwords and can report errors in both fields, write one `validations for field:` item per field directly under the step. Use the ID of an editable input such as `E-CurrentPassword`. Nest one `first violation:` item with no value and then list one validation ID per line. The validations can come from different validation sections in the same file.

```markdown markvspec-skip reason=requires-actions-context
#### P2: Process Check submitted input
- validations for field: E-CurrentPassword
  - first violation:
    - V-CurrentRequired
- validations for field: E-NewPassword
  - first violation:
    - V-NewRequired
    - V-PasswordsDiffer
    - V-NewFormat
- case: invalid
  - description: Show an error for each field with a violation.
  - stop
- case: valid
  - continue
```

An empty new password fails `V-NewRequired` and skips the comparison and format checks in that field. The current password is still checked. Each field keeps its own violation even when the codes match. The order of fields implies neither sequential nor parallel execution. Within each field, the order of references takes precedence over the order of definitions, their display markers, or whether they carry messages.

`validations for field` identifies the input the violation belongs to. A validation's `inputs` specifies the values it compares and its `target` specifies what it validates. The case's `display.target` specifies where to show the error. Set the location of each check with [`run`](validations.md#validation-run). Write the branch, display effect and whether to continue in the applicable `case:`. The list supplies no implicit branch, display, stop or message payload.

Declaring the same field twice in a step or repeating a validation in one list is an error. Use an input element ID for the field. Submission names, display-only elements, `F-*` and `L-*` are invalid there. Each list needs at least one defined `V-*` ID. Display markers such as `V5` and `R-*` IDs are invalid. To share an ordered business decision, use [`first violation` in Business Rules](rules.md#first-violation).

Open the [sign-in](../../../examples/08-contracts/sign-in-checks.vspec.md) or [fictional password change](../../../examples/08-contracts/password-change-checks.vspec.md) example in VS Code. Follow the step details to a validation and its reverse link to the original action, step, field and position. The HTML and print versions also show the cases and possible error codes.

<div id="rule-check"></div>

<div id="trace-a-check-to-a-possible-failure-case"></div>

### Business rule checks and failure cases

This example applies [R-DomeReadiness](rules.md#first-violation) when observing is active. To apply the check to the whole step, move `check` and its children out one level so that `check` aligns with `request`.

```text
### A-Reserve Reserve the session

#### P1: Process Request reservation
- request:
  - method: POST
  - path: /observatory/sessions/reserve
- case: live
  - check: R-DomeReadiness
    - when: When the new sensor snapshot arrives, before writing the reservation.
    - passed: Record the reservation while the dome controller permits observing.
    - violation: Return the first readiness failure and leave the schedule available.
  - continue
- case: paused
  - description: If staff have suspended observing for the night, return PAUSE before reading the sensors.
  - continue

#### P2: Process Read reservation result
- receive:
  - response: A-Reserve.P1.response
- case: failure
  - includes violation: R-DomeReadiness
  - description: A missing sensor snapshot (SIGNAL) or an observing suspension (PAUSE) also reaches this case.
  - stop
```

The optional children describe timing (`when`), success (`passed`) and failure (`violation`). They supply no step guards or request arguments.

<details>
<summary>How the CLI handles decision descriptions</summary>

The CLI does not execute these descriptions.

</details>

Define the check order only in the parent rule’s `first violation` list. Use `passed` to describe what happens after all checks pass.

Use `includes violation` in a receiving case for one possible cause. Reserve `business rule` for a dedicated violation case. A failure proves neither that the check ran nor that it found a violation.

Use a rule ID defined in this document for `includes violation`. An undefined ID is an error.

Even when another action sends the request, MarkVSpec looks for a `check` with the exact same ID only in the sending step named by `receive.response`. Parent and child IDs are distinct. With exactly one match, you can trace the receiving case from the rule’s references. With zero or multiple matches, MarkVSpec issues a warning and leaves the receiving case unlinked to any check.

Match the action ID and step number in `receive.response` to the sending step. Here that is `P1` in `A-Reserve`. Review that reference when you renumber the sending step. If the response changes the screen state, also check `state` on the receiving `case`.

### Navigation

Use `state: idle` to change state on the current screen. Use `navigate: SCR-HOME` for another screen or a path like `navigate: /signin` in [Catalog](../../../examples/showcase/catalog.html).

Put navigation arguments in `params` under the same `case`. Substituting `E-Missing.value` below causes a missing source error if that element is undefined. Use [`request.params`](#http-request) for a request payload and a [handoff](#case-specific-handoff) to save values for another screen.

```markdown markvspec-skip reason=requires-actions-context
- case: selected
  - navigate: SCR-DETAIL
  - params:
    - id: E-Id.value
```

In [project reports](../guide/project-documents.md), inspect Transitions from `export project-summary`. Navigate retains the source value and Target shows the resolution.

1. A screen ID identifies the screen directly. Only paths beginning with a single `/` participate in `route` matching. Absolute URLs and `//host/path` stay external.
2. Strip the query and fragment on both sides. Match exactly, including case and trailing slashes. `/account/settings?tab=name#test` matches `/account/settings`. Neither `/account/settings/` nor `/Account/settings` matches it. `/members/42` does not match `/members/:memberId`.
3. A unique match links to the screen. Zero or multiple matches stay `external`. For multiple matches, choose the intended ID from the warning in Diagnostics and use it in `navigate`.

### Partial Update

A presentation panel `P-*` or FormGroup `F-*` as `display.target` is an error. Give the target region an `L-*` ID. Using `.error` on a non-input element such as `E-SignInButton.error` triggers a warning. For parent and child state mapping, see [Partial Host](./layout.md#partial-host).

Describe targeted display updates with `display` inside a result case. This is
an implementation-neutral contract: write the user-visible result, not raw
framework attributes.

This is a `Process` snippet inside an action.

```markdown markvspec-skip reason=requires-action-heading
#### P1: Process Apply profile response
- receive:
  - response: A-RefreshProfile.P1.response
- case: success
  - response: 200 profile partial
  - state: idle
  - display:
    - target: L-ProfileSummaryHost
    - partial: PRT-PROFILE-SUMMARY
```

Leave the `display:` line empty. Indent `- target:` and exactly one content bullet below it. An inline value or a missing list marker before `element:` triggers a warning. If `element:` is inside `update:`, move it next to `target:` in `display:` to clear the warning.

Use `display` fields consistently:

- `target`: the layout or element ID to update, or a field error target such as `E-EmailInput.error`.
- `message`: a `V-*.messages` or `R-*.messages` reference. Literal text produces a warning. See the [field error example](../guide/actions.md).
- `element`: an existing element or layout ID (`E-*` or `L-*`).
- `partial`: `PRT-*` document ID when the update replaces the target with a
  referenced partial file.
- `content`: recognized for diagnostics only. Replace raw inline content with one of the three references above.
- `display` does not accept a `mode` field. The [partial update example](../guide/partial-updates.md) uses `target` and `partial`.

Do not write raw HTML, CSS selectors, or raw framework attributes in `display`.
Describe the user-visible content result with MarkVSpec IDs and semantic
messages.

<div id="match-by"></div>

<div id="show-errors-under-matching-rows-after-reloading"></div>

### Field error matching after reload (`match by`)

In the case that restores field errors after a GET, use the error target, the validation’s shared message and a key present on both the violation and display rows.

```markdown markvspec-skip reason=requires-actions-context
- case: questions-error
  - state: questions-error
  - display:
    - target: E-Answer.error
    - message: V-RequiredQuestion.messages
    - match by: questionId
  - stop
```

`match by` names one property, here `questionId`. Compare the [scenario’s violation rows and display rows](sections.md#matched-error-samples) for the selected case. If you change only the property name in the case and a violation row lacks that property, static validation reports an error. A display row without the property cannot be evaluated for a match.

If you change only the value in a violation row, every display row that matches the new value and type gets the message. A different value or type is not a validation error. If no matching row remains, the message has no target. Matching by question text can put the message on several different questions with identical wording.

Open [Restoring questionnaire answers](../../../examples/showcase/repeated-question-errors.html). In `reordered-after-error`, Q1 and Q2 are violations, but only Q2 remains on screen. Find Q2’s message below its answer control and Q1’s missing target in the action details. In `duplicate-question-after-error`, both occurrences of Q2 get the same message. See [how to write the check itself](validations.md#validate-repeated-answers).

### Update, model and view

Use [`display`](#partial-update) to specify what the user sees. To record a target and fragment name, group them under `update`. This example assumes a layout `L-MessageArea`, an integer Screen Data value `count` and a boolean View Context `busy`.

```markdown markvspec-skip reason=requires-action-heading
#### P1: Process Apply immediate effect
- update:
  - target: L-MessageArea
  - mode: replace
  - fragment: notice
- model: ${model.count} = 1
- view: ${view.busy} = false
```

The HTML action details show `update L-MessageArea`, `mode replace` and `fragment notice`. Modes other than `replace` trigger a warning. Each assignment uses its corresponding namespace, `model` or `view`. Preview neither fetches the fragment nor executes the assignments.

## Small Example

This is a single-action snippet. In an actual screen, also define the caller
element and any valid states.

```markdown markvspec-skip reason=requires-actions-context
### A-OpenSettings Open settings

#### P1: Process Navigate to settings
- navigate: SCR-SETTINGS
```

**Find a branch.** In the action details for [Form Submit Flow](../../../examples/showcase/form-submit-flow.html), find `P1 Check validation` under `A-SubmitRequest`. The `invalid` branch corresponds to `- case: invalid`. It displays `V-SubmitRequest.messages` at `E-EmailInput.error` and stops. The `valid` branch continues.

![P1 shows stop process for invalid and continue process for valid](../../assets/walkthrough/ref-invalid.png)

<div id="declaring-screen-data"></div>

## Screen Data

Declare values shared across actions in `## Screen Data` after Actions. For data associated with one action, you can also use [Action Data](#action-data). Both locations follow the same rules.

- Root names are unique per document. Types are `string`, `integer`, `boolean` and `object`. Both `source` (provider) and `scope` (availability) are required descriptions.
- Under `fields` of an `object`, declare only direct children used by this screen. Cite an external authority with `source: external Profile contract`. Embedded identifiers need no new declarations. External fields that cannot be verified at the source of a handoff yield an `info` diagnostic.
- Duplicate declarations, undeclared `${model.customer}` and unknown children such as `${model.登録入力.typo}` are errors. Templates and partials resolve their own names.

See [the count assignment](#update-model-and-view) for an example of updating a declared value.

### Action Data

`scope` documents intended availability. It cannot restrict another action in the same document from referencing a declared name.

In [Registration](../../../examples/showcase/screen-data.html), the form input declaration sits directly under `### A-Send Submit registration`.

```markdown markvspec-skip reason=requires-action-heading
#### Data

- 登録入力: object
  - source: Registration form
  - scope: ready
  - fields:
    - mailAddressPc: string
    - consent: boolean
```

In `request.params`, `email: ${model.登録入力.mailAddressPc}` reads a string. Moving the bullets to [Screen Data](#screen-data) preserves the reference and `scope: ready`. Compare the shared search criteria in the [Screen Data guide](../guide/screen-data.md).

### Null and conditional supply

These fields from `## Screen Data` in [Receipt](../../../examples/showcase/receipt.html) are checked during a [handoff](#case-specific-handoff).

```markdown markvspec-skip reason=requires-cross-section-context
## Screen Data

- receipt: object
  - source: Registration outcome
  - scope: Until first completion display
  - fields:
    - number: string?
    - mail: boolean
      - required when: ${model.receipt.number} != null
```

A trailing `?` on a direct field type allows explicit `null`. Omitting `number` is an error. The `required when` condition compares an unconditional sibling to `null` using `!=`. You can omit `mail` when `number` is null and must supply it when `number` is a string. Supplied values are always type-checked.

### Preview and value lookup

Declarations supply no values. Action `model:` effects, View Context selections and external `src` expressions retain their separate roles.
The Screen Data table links definition and use line numbers with an arrow. Preview marks unavailable information as unevaluated.
A declaration under an action can be referenced by other actions in the same document. A screen and its template do not share values merely because the names match. Screen Data has no `optional` property.

<details>
<summary>Distinguish missing and unknown values with the CLI</summary>

In [evaluation](cli.md#evaluation), distinguish unknown input from a missing field and explicit values such as null, false and zero.

</details>

## Entry Points

Place `## Entry Points` between Form Groups and Events to receive parameters as in [Listing](../../../examples/showcase/listing.html). No request is sent. Omit the section if the screen receives no parameters.

- **Headings** accept only GET and POST. `### GET route` requires `route` in front matter. For an explicit path, use `### GET /listing` or `### POST /search`.
- **Duplicates** are checked by method and resolved path. With `route: /listing`, declaring both `### GET route` and `### GET /listing` produces an `entry.invalid` error. Duplicate keys or targets within one entry are also errors.

Choose exactly one option per key under `params:`. Supported types are `string`, `integer` and `boolean`.

- `target: ${model.検索条件.ページ番号}` takes its type from [Screen Data](#screen-data) and stores the value for later use.
- `type: boolean` declares a value local to the entry. You can read `${entry.restoreInput}` during initialization. It expires at the [initial response boundary](#initial-response-boundary). Writes and ambiguous references are errors.

### Receiving parameters

For `page` in the [Screen Data guide](../guide/screen-data.md), link `validation: V-Page` to `target: ${entry.page}` in [Validations](./validations.md#validation-targets-and-conditions).

1. Classify decoded keys once. Use `on missing` for absence and `on blank` for empty or Unicode White_Space-only strings. Double-quote string constants. Defaults and explicit null go directly to final checks.
2. Explicit string `trim: true` removes that whitespace at both ends. Parse ASCII digits as safe integers and true/false as booleans. In `check: digits, input 0..2147483647, final 1..2147483647`, `input` sets the input range.
3. Apply at most one exact same-type `replace:` mapping such as `0: 1`. No chaining. Check the final range or a constraint such as `nullable, one of 0|1` (null or one of the two strings). Store targets only if every parameter passes.

Repeated `input`, `final` or `one of` clauses in a check must all hold at their respective stage, regardless of order. Defaults and replacement outputs must satisfy every final constraint.

## Initial response boundary

In [Catalog](../../../examples/showcase/catalog.html), [page.load](./sections.md#events) starts server work within the accepted GET. End the case returning the shell with `after initial display: A-Content`. Transition from [`before-load+`](./sections.md#states) to loading* there. Include loading in the next From. The original entry expires when committing the response. Do not combine with stop, continue or navigate. No display is required.

Omit the boundary for server-only or post-display request-only flows. Static screens need no dummy action.

The parent receives and displays the response. Child partial.render uses server work inside that request. Updates never restart initialization. Reload creates a new run.

Starting an action does not guarantee dispatch. Check the [process conditions](#process-conditions). False `when` or true `skip when` skips a request. An unknown guard blocks it.

<details>
<summary>Check the request after the initial display with the CLI</summary>

In `evaluate`, `{"query":"","branch":"P1.allowed"}` counts one request to `/content`. With `P1.denied` or `discarded=true`, the count is zero. Unspecified branches remain unknown. Only ready requests appear in `initialization.requests`. Even with initial phase selected, request guards and values use a fresh post-display evaluation without entry values or cached initial decisions.

</details>

## Case-specific handoff

Validate [enrollment](../../../examples/showcase/enroll.html), [review](../../../examples/showcase/review.html) and [receipt](../../../examples/showcase/receipt.html) together. Within a case, `save: completion = ${model.receipt}` publishes a root under the screen, action, process, case and public name. `restore: SCR-REVIEW.A-Go.P1.accepted.completion = ${model.receipt}` copies it to the receiving model. Use consume to remove after reading or discard with just the public path. Operations follow source order. Returning uses draft, rejection uses attempt. Redisplay never resubmits.

- Exactly one source screen and one `save` at the public path must exist. Duplicate screen IDs or a missing publication cause errors.
- Match the root type and every receiving field’s type. Receiving `number: string?` as `string` or `mail: boolean` as `string` is an error. If the sender supplies `mail` under `required when`, the receiver must use the same condition after substituting the receiving root name. Demanding it unconditionally is an error.
- A field missing at the source is an error. An unverifiable field in an external declaration such as `source: external Profile contract` yields `info`.

Declare types, explicit nulls and conditional supply in [Screen Data](#screen-data).

Persistence, expiration, locking and external correctness remain outside this contract.

For an example of writing to the same public path again and keeping outcomes by identifier, see [entry and confirmation across tabs](../guide/actions.md#trace-entry-and-confirmation-across-tabs).

<details>
<summary>Validate screen handoffs and try a case with the CLI</summary>

Pass all participating screens to `validate`. To try a case with `evaluate`, select a `transferCase` such as `A-Go.P1.first` and copy the previous `transfer.handoffs` into the next snapshot’s `handoffs`.

</details>

## Notes

- Use the `A-*` prefix for action IDs.
- Element events such as click are connected with `action: A-*` on the element.
- Lifecycle events such as page load are written in `## Events`.
- State names should match names written in `## States`.
- `partial` describes referenced replacement content; it is not an instruction
  to write `hx-*` attributes.
- The canonical display payload keys are `message`, `element`, and `partial`.
- Request parameters are easiest to review when written as references to element values.
- Write result branches as `case:` entries under the relevant `#### Pn: Process ...`.

## Related Pages

- [Elements](./elements.md)
- [Business Rules](./rules.md)
- [Validations](./validations.md)
- [IDs](./ids.md)
- [Form Submit Flow](../../../examples/showcase/form-submit-flow.html)
