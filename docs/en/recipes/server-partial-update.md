# Server Partial Update

<div id="when-to-use"></div>

<div id="target-result"></div>

## Refresh the profile summary

Start with **Refresh profile** in [Profile Home](../../../examples/showcase/profile-page-with-template.html). Success updates the summary. Failure adds an error while keeping the name visible.

The summary is a partial inside the parent screen. The parent’s `references.partials` identifies the file, and the layout uses the partial ID to place it. [Map the parent and partial states](../guide/partial-updates.md) so an idle parent can show an already loaded summary. Changing only the endpoint leaves the IDs intact.

1. Keep `profile-page-with-template.vspec.md`, `template-shell.vspec.md` and `profile-summary.partial.vspec.md` together from [`examples/05-reuse`](https://github.com/wamukat/markvspec/tree/main/examples/05-reuse). Open the parent screen in VS Code.
2. Adapt the endpoint in `A-RefreshProfile`. In the excerpt below, `target` identifies the region and `partial` identifies the document to show. Keep renamed IDs in sync with `references.partials` and the layout.
3. Run `MarkVSpec: Open Preview`. Check that the parent’s `idle` selects the child’s `loaded`. In `fetch-error`, look for “Profile summary could not be loaded.” in the child and “Profile summary could not be refreshed.” in the parent.

Compare the same summary in the English example before refresh and after failure. The name stays visible and an error appears below it. The preview does not send a live request.

![The loaded summary shows Jane Doe, role and email](../../assets/walkthrough/profile-loaded.png) ![Profile summary could not be loaded. appears under the same details](../../assets/walkthrough/profile-failure.png)

The same specification works for server-rendered HTML and for a view redrawn from fresh data.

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

## Verify

- Request method, path, and required parameters are visible.
- The update target is traceable through a MarkVSpec layout ID.
- Replacement content is described through `partial`, `element`, or `message`.
- Success and failure have separate user-visible results.
- The spec reads as semantic action / display change, not as htmx or framework attributes.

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
