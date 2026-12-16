# MarkVSpec DSL Authoring Reference

Use this subset with the complete files in [examples](examples/). The snippets
below show sections or fragments. Keep the surrounding definitions when
adapting them.

## Document structure

Start with [hello-world.vspec.md](examples/hello-world.vspec.md). YAML front
matter supplies `id`, `type` and `title`, plus optional document metadata such
as `route` and `locale`. Follow it with a matching heading, e.g.
`# SCR-LOGIN Login`. Use `SCR-*` for a screen, `TPL-*` for a template and
`PRT-*` for a partial. A `.vspec.project.md` index lists documents separately.

Use the following section order, omitting sections that do not apply.

1. `## States`
2. `## Layout: desktop` or `## Slot: main`, then `## Slots` for slot declarations
3. `## Elements`, `## Form Groups`, `## Events`, `## Actions`
4. `## View Context`, `## View Context Samples`, `## Preview Scenarios`
5. `## Field Validations`, `## Cross-field Validations`, `## Validations`,
   `## Business Rules`, `## Error Codes`
6. `## History Fields`, `## History`

Keep unresolved decisions in prose under `## Open Questions`. Use stable IDs
in references. An optional prefix such as `L2:` in `### L2:L-Form Request form`
is a marker. Refer to the group as `L-Form`.

## States, layout and elements

Declare states as bullets and mark one initial state, e.g. `- idle*`.
Use different states for mutually exclusive results such as a barcode,
confirmation or failure. Set the corresponding `state:` in each action case
and put a matching `visible when:` on each result group or element. Check
each wireframe for exactly the intended result. A case description or sample
value alone cannot switch the active state.

```markdown
## Layout: desktop

### L-Form Request form

- stack
- description: Collect a contact address before sending the request.
- visible when: idle

#### Items

- "Email": E-EmailInput
- E-SubmitButton

## Elements

### E-EmailInput Input

- label: Email
- type: email
- description: Receives the confirmation link.

### E-SubmitButton Button

- label: Submit
- variant: primary
- action: A-SubmitRequest
```

Use `Heading` with `level: 1..6`, `Paragraph` for prose and `Text` for compact
values. Use `variant` for priority and `tone` for semantic intent. Put design
rationale in `description:` on the layout or element, separate from visible
labels and text. Check Layouts and Element Summary in State Views. Show
repeated content in VS Code when reviewing a later state's unchanged rows.

A shared `visible when` or `hidden when` belongs on the common parent. The
input and display tables list conditional ancestors by marker or ID under
Layouts, separately from the child's own conditions. Follow those references
in the same viewport and state. Keep field enablement separate.

Use declared state names or supported expressions such as `${view.open}`.
Repeated conditions with the same key are alternatives. Hiding takes precedence.
The **[not evaluated in preview]** note applies to the entire condition.
For example, `failed AND the pass has expired` does not test even the first
word. An unevaluated visibility condition permits display and an unevaluated
hiding condition has no effect. Write `visible when: failed` and explain the
policy in prose or a business rule. Preview cannot verify permissions.

## Actions and results

Connect an element with `action: A-SubmitRequest`. Use `action event: blur`
for a blur trigger, or `- page.load: A-Load` under `## Events` for initial load.
See [basic-form.vspec.md](examples/basic-form.vspec.md) and
[action-request.vspec.md](examples/action-request.vspec.md).

```markdown
## Actions

### A1:A-SubmitRequest Submit request

#### From
- idle
- submit-error

#### P1: Process Check request form
- receive:
  - validation: V-RequestForm.result
- case: invalid
  - display:
    - target: E-EmailInput.error
    - message: V-RequestForm.messages
  - stop
- case: valid
  - continue

#### P2: Process Submit request
- request:
  - method: POST
  - path: /request-access
  - params:
    - email: E-EmailInput.value
- case: sent
  - state: submitting
  - stop
- case: send-failed
  - state: submit-error
  - display:
    - target: L-MessageArea
    - element: E-SubmitErrorBanner
  - stop
```

Use fourth-level headings for source states and each numbered process.
Place `case:` at the process bullet level. Nest `response:`, `state:`,
`navigate:`, `display:`, `stop` and `continue` directly under the case as
needed. A deterministic step can contain `- navigate: SCR-SETTINGS` directly.
Avoid list-based process declarations, `Triggered` and `Effects` wrappers.

Use `request:` for HTTP, `server:` for a service call, `sync:` for synchronous
work and `receive:` for an existing result. For asynchronous submission, a
second action from `submitting` receives `response: A-SubmitRequest.P2.response`
under `receive:`. Separate failure to send from a rejected response.

### Validation, business rules and error codes

- Use `V-*` for checks on a field or group. Define a group with `### F-Request Request form`
  and `fields:` under `## Form Groups`. Reference the contract's `.result` and
  `.messages` in the action.
- Declare a rule such as `### R1:R-UniqueEmail Unique email` under
  `## Business Rules`. Give a referenced rule a marker such as `R1`, a policy
  description and a `messages:` list. The action owns the response classification,
  next state, destination and error location.
- Define `ERR-*` under `## Error Codes`. Keep its `business rule`, `target`,
  `message` and `display` style consistent with the action and rule. The row
  does not inherit text or location automatically.

Use the exact case name `business-rule-violation` in the response process.
For instance, distinguish a duplicate address from other request failures.

```markdown
- case: business-rule-violation
  - response: 409 duplicate email
  - business rule: R-UniqueEmail
  - error code: ERR-DUPLICATE
  - state: idle
  - display:
    - target: E-EmailInput.error
    - message: R-UniqueEmail.messages
```

### Targeted updates

Use one payload under `display:` with an existing `target:`.

- `element:` shows an existing `E-*` or `L-*`. A Dialog or Toast can omit the target.
- `message:` takes a `V-*.messages` or `R-*.messages` reference. Free text
  here causes a warning. Put standalone copy on a defined element and use
  `element:`. Use `E-EmailInput.error` for that field's error.
- `partial:` shows a referenced `PRT-*` in a matching layout host.

Describe the visible replacement. Omit `mode:` and `content:` inside
`display:`. Keep raw HTML, `hx-*` and CSS selectors out of the specification.

## Template, Slot and Partial

For a shared shell, define `- slot: main` in a template's layout items and
declare `### main Main` under `## Slots`. In the screen's front matter use
`template:` with nested `id: TPL-SHELL` and `src: ./shell.vspec.md`.
Place screen layouts in `## Slot: main`, or `## Slot: main: desktop` for a
viewport-specific version. Avoid ID collisions between the screen and template.
State Views combine visible shell and slot layouts, inputs and display content.
Basic Info and History describe the screen alone.

For a separately specified region, keep
[partial-update.vspec.md](examples/partial-update.vspec.md) beside
[summary.partial.vspec.md](examples/summary.partial.vspec.md). Declare the
relative path in the host document's YAML front matter.

```yaml
references:
  partials:
    PRT-SUMMARY: ./summary.partial.vspec.md
```

Use the same ID in the layout host. Each mapping goes from a screen state
on the left to a declared partial state on the right.

```markdown
### L2:L-ResultArea Result area

- stack
- partial:
  - id: PRT-SUMMARY
  - states:
    - idle: empty
    - loading: refreshing
    - loaded: ready
    - load-error: failed
```

The success case sets `state: loaded` and uses `display:` with nested
`target: L-ResultArea` and `partial: PRT-SUMMARY`. Inspect the actual
`ready` content inside that host and the `failed` content on error. A
fallback preview can obscure a missing mapping. Check the child file too.

## Preview Scenarios and routes

```markdown
## Preview Scenarios

### submit-error-after-send

- state: submit-error
- cases:
  - A-SubmitRequest.P2.send-failed
- samples:
  - E-EmailInput: morgan@example.com
```

A distinct scenario name with `state:` adds a variant. Use `cases:` here to
select `ActionID.ProcessMarker.case-name`. Use `view:` for a View Context
sample and `before:` for ordering. A heading matching a state name without
`state:` supplies baseline data for that state and accepts only `samples:`
and `route:`. For a list or table use `rows:` with nested `row:` entries
under its sample ID, or `rows: []` for empty results. For a `List` named
`E-Notices` with `source: data`, this baseline scenario shows one item in
the declared `ready` state.

```markdown
## Preview Scenarios

### ready

- samples:
  - E-Notices:
    - rows:
      - row:
        - label: The library will open at noon on Friday.
```

Give each screen a unique root-relative route when known. For
`route: /members/:memberId`, refer to `${route.memberId}` in the screen.
A scenario's `- route:` block can supply `- memberId: M-100` and
`- hash: details`. Other keys must match declared path parameters.

Prefer `navigate: SCR-*` for known screens. The project graph resolves a
path beginning with a single `/` only when exactly one selected screen matches
after removing the query and fragment from both sides. Case and trailing
slashes matter. Thus `/profile?tab=info#top` can resolve
to `/profile`. It does not expand `/members/42` to `/members/:memberId` or
match absolute URLs to screens. Multiple matches generate a warning. Check
the Transitions table for external or ambiguous paths and missing screen IDs.
Compare the resolved Target with the original Navigate value.

## Review commands

Use `diagnose input` on requirements and `validate` on authored specifications.
Check the host and its dependencies. For a multi-screen review, also run
`export project-summary` with a directory, quoted glob or project index.
Check the report's Diagnostics section for composition and reference problems
even when Screen diagnostics counts are zero. See the [skill workflow](../SKILL.md)
for complete commands.

## Screen contracts

Use [Catalog](examples/catalog.vspec.md) for received keys, explicit targets, Unicode whitespace, typed replacement and the boundary between page.load and a later request. Preserve the first response. Keep partial.render from fetching the same content again. Read [Preferences](examples/preferences.vspec.md) for per-row guards. Check a false guard before reading its value. Keep sibling keys and original indexes.

Follow [Decisions](examples/decisions.vspec.md) for screen data, rule-local inputs and named results. Declare data under an Action (`#### Data`) or separately (`## Screen Data`). A declaration supplies no value. Read only explicit namespaces. Entry-only inputs expire after initial response, including through aliases. Transfer durable values explicitly per case using save, restore, consume or discard. Keep draft, retry and completion separate. Validate related documents together.

Use value for control values, text for copy and label for names. A whole model or rule reference identifies its origin. Preserve localization and opaque external src expressions. Ask for missing mask or transformation rules. Distinguish unknown, missing, null and false. Never implement a sample as the result. Check the evaluated JSON and the visibility conditions of ancestor layouts.
