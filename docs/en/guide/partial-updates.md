# Partial Updates

Partial updates describe targeted display changes as behavior, not framework
instructions. In MarkVSpec, write the request, result case, target, and
user-visible content change.

## Concept

A partial update changes part of the screen without navigating the whole page.
In MarkVSpec, describe which request or event runs, which region changes, and
whether the result is a message, an existing element, or a referenced partial.
Avoid framework-specific HTML attributes in the source.

This keeps the UI specification reviewable whether the implementation uses
server-rendered partials, SPA state updates, or a custom fetch flow. Preview can
show the target layout group or message area, and HTML/PDF export can still
explain the update intent.

![Profile Home partial update preview](../../assets/vscode-previews/profile-page-with-template-vscode-preview.png)

## Implementation Readings

The DSL stays the same across implementation styles:

| Implementation style | How to read the MarkVSpec update |
| --- | --- |
| Thymeleaf / htmx | A request returns server-rendered content and the target region shows that result. |
| React / Vue / Svelte | State, store, or component data changes, and the target component subtree re-renders. |
| SSR + fetch | A fetch result updates the view model or HTML for the target region. |

In `display`, give the `target` and exactly one of `partial`, `element` or
`message`. The `display` block does not accept a `mode` field.

## Minimal Example

This excerpt from Profile Home handles the response to `A-RefreshProfile`.
On success, the screen returns to `idle` and updates `L-ProfileSummaryHost`.

```markdown markvspec-skip reason=requires-partial-context
## Actions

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
```

## Map a host state to a partial state

In [Profile Home](../../../examples/showcase/profile-page-with-template.html),
`references.partials` in the front matter maps `PRT-PROFILE-SUMMARY` to
`./profile-summary.partial.vspec.md`. This layout in `## Slot: content` selects
the state to show inside the host.

```markdown markvspec-skip reason=requires-partial-context
### L2:L-ProfileSummaryHost Profile summary host

- stack
- partial:
  - id: PRT-PROFILE-SUMMARY
  - states:
    - idle: loaded
    - fetching: fetching
    - fetch-error: fetch-error
```

Read each entry from left to right. The key comes from the host's `## States`
and the value comes from the [partial's states](../../../examples/showcase/profile-summary.partial.html).
The host's `idle` shows the child's `loaded`. Map matching names explicitly too,
as in `fetching: fetching`. On success, `display` identifies the update target.
The mapping determines what to show in the resulting state.

Without a valid mapping, the preview tries the child's `default-state`, initial
state (`*`), then first state. A typo on the right can still produce a visible
preview. Check the mapping line with [CLI validation](../reference/cli.md).
The child also uses samples from its [baseline scenario](./scenarios.md)
when one shares the selected state's name.

## Common Patterns

- Put requests under `request:` inside `#### Pn: Process ...`.
- Put result-specific partial changes under process `case:` entries with `display`.
- Keep `target` and display payloads semantic.
- Use the ID of the updated layout group or message element as `target`.
- Use `partial: PRT-*` when the update uses a referenced partial document.
- Use `element: E-*` when the update shows an existing element.
- Use `message:` with a [validation or business rule](./validation.md) reference such as `V-SubmitRequest.messages` or `R-EmailMustBeUnique.messages`. Literal text produces a warning.
- Do not use `content:` as the canonical display payload. Use `message:`,
  `element:`, or `partial:` so the content remains semantic and reusable across
  frameworks.
- Do not use raw HTML, CSS selectors, or raw framework attributes as the payload.
- In failure cases, update a message area or state separately from the normal target.

## Example: Update Search Results

This snippet shows the relevant layout and action sections only. A complete
screen file also includes front matter, a screen heading, state definitions, and
the referenced elements.

```markdown markvspec-skip reason=requires-partial-context
## Layout: mobile

### L-SearchPanel Search Panel

- stack

#### Items

- "Query": E-SearchInput
- "Results": L-ResultList
- "Status": E-SearchMessage

## Actions

### A-SearchProducts Search products

#### P1: Process Search products
- request:
    - GET /products/search
    - params:
      - q: E-SearchInput.value
- case: sent
    - state: searching
- case: success
    - state: results
    - display:
      - target: L-ResultList
      - partial: PRT-PRODUCT-RESULTS
- case: empty
    - state: empty
    - display:
      - target: L-ResultList
      - element: E-EmptyResults
- case: failure
    - state: error
    - display:
      - target: E-SearchMessage
      - element: E-SearchError
```

Search results, empty results, and errors are separate cases. Writing update
targets by ID makes the relationship between layout, states, and actions easy to
trace in both Git diffs and preview.

## Next Reading

- [Actions](./actions.md)
- [Layout](./layout.md)
- [Profile Home](../../../examples/showcase/profile-page-with-template.html)
- [Profile Summary Partial](../../../examples/showcase/profile-summary.partial.html)
- [Reference](../reference/index.md)
