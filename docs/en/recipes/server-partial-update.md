# Server Partial Update

## When To Use

Use this recipe when a server-rendered HTML partial, such as a Thymeleaf
fragment, updates one region of the screen instead of replacing the full page.
Do not write raw framework attributes in MarkVSpec. Describe which user action
sends the request and which region shows which meaningful content.

For React, Vue, Svelte, or SSR + fetch, read the same `display` structure as a
targeted display update contract: state, store, view model, or fetched content
changes the target region. The server-rendered partial is one implementation
example, not a DSL limit.

## Target Result

Selecting Refresh profile updates `L-ProfileSummaryHost` on success. On failure the screen shows `E-RefreshErrorBanner`.

## Actions in Profile Home

Read these actions with the [host state mapping](../guide/partial-updates.md). Both a failed request and a failed response lead to `fetch-error`.

```markdown markvspec-skip reason=requires-partial-context
## Actions

### A1:A-RefreshProfile Refresh profile partial

#### From
- idle
- fetch-error
#### P1: Process Refresh partial content
- request:
  - method: GET
  - path: /members/:memberId/profile-summary
  - params:
    - memberId: ${route.memberId}
- case: sent
  - description: request accepted
  - state: fetching
  - stop
- case: send-failed
  - description: network error
  - state: fetch-error
  - stop

### A2:A-HandleProfileSummaryResponse Handle profile summary response

#### From
- fetching
#### P1: Process PartialResponse
- receive:
  - response: A-RefreshProfile.P1.response
- case: success
  - response: 200 partial HTML
  - state: idle
  - display:
    - target: L-ProfileSummaryHost
    - partial: PRT-PROFILE-SUMMARY
  - stop
- case: failure
  - response: 5xx or timeout
  - state: fetch-error
  - stop
```

## Authoring Notes

- Put the request under `request:` inside `#### Pn: Process ...`.
- Use a layout ID as the `target`.
- Use `partial: PRT-*` when the returned content corresponds to a referenced partial document.
- Use `element: E-*` only when an existing element is the replacement content.
- Reference `V-*.messages` or `R-*.messages` with `message:`. Define fixed feedback text on an element.
- Include an error case so the reader understands what happens when the partial update fails.

## Common Pitfalls

- Do not write raw attributes such as `hx-get`, `hx-target`, or `hx-swap`. MarkVSpec specifies screen behavior, not implementation attributes.
- Do not use CSS selectors such as `target: #summary`. Use a MarkVSpec ID such as `L-ProfileSummaryHost`.
- Success-only partial updates leave failure feedback undefined.
- Raw HTML is too vague. Reference the partial document, element, or message meaning.
- One `case:` describes one display target. If a user-visible result needs several independent replacements, split them into separate process cases or separate actions so each target/content pair stays explicit.

## Related Example

- [Profile Home](../../../examples/showcase/profile-page-with-template.html): Host screen with partial refresh behavior.
- [Profile Summary Partial](../../../examples/showcase/profile-summary.partial.html): Partial document structure.

## Related Reference

- [Partial Updates Guide](../guide/partial-updates.md)
- [Actions Guide](../guide/actions.md)
- [Layout Guide](../guide/layout.md)
- [Actions Reference](../reference/actions.md)
- [Sections Reference](../reference/sections.md)

## Verify

- Request method, path, and required parameters are visible.
- The update target is traceable through a MarkVSpec layout ID.
- Replacement content is described through `partial`, `element`, or `message`.
- Success and failure have separate user-visible results.
- The spec reads as semantic action / display change, not as htmx or framework attributes.
- Reviewers can check the behavior as a `semantic action/display change`, not as implementation attributes.
