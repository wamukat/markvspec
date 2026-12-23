# Partial Updates

Use a partial to refresh several related fields together, such as a name, role and email address. For a message or an existing banner, [choose a display payload](#common-patterns) without creating a child file.

- To display a [validation or business rule message](./validation.md), use `message: V-SubmitRequest.messages` or `message: R-EmailMustBeUnique.messages` at `E-EmailInput.error` in [Form Submit Flow](../../../examples/showcase/form-submit-flow.html).
- For [Login](../recipes/login-form.md), use `element: E-AuthErrorBanner` at `L-MessageArea` after a 401.

In [Profile Home](../../../examples/showcase/profile-page-with-template.html), compare the summary under **State Views → desktop**. To see which partial state each view uses, read the [state mapping](#map-a-host-state-to-a-partial-state) in `L-ProfileSummaryHost` (**L2**).

- In `idle`, the partial uses `loaded` and shows “Jane Doe”.
- In `fetching`, the partial also uses `fetching`. The name stays visible.
- In `fetch-error`, “Profile summary could not be loaded.” appears alongside the profile.

![The loaded summary shows Jane Doe, role and email](../../assets/walkthrough/profile-loaded.png) ![Profile summary could not be loaded. appears under the same details](../../assets/walkthrough/profile-failure.png)

To try it locally, copy `template-shell.vspec.md`, `profile-page-with-template.vspec.md` and `profile-summary.partial.vspec.md` into a new `account` folder. You can also keep the repository’s [`examples/05-reuse`](https://github.com/wamukat/markvspec/tree/main/examples/05-reuse) directory and its references together. In VS Code with the MarkVSpec extension, open `profile-page-with-template.vspec.md` and run `MarkVSpec: Open Preview`. The single-screen browser editor cannot compose these files.

To replace only the summary, specify the target and content in [`display`](../reference/actions.md#partial-update) and check the [host mapping](../reference/layout.md#partial-host). To open a different screen, use [`navigate`](../reference/actions.md#navigation). To record a fragment name or assignments, see [`update`, `model` and `view`](../reference/actions.md#update-model-and-view).

<div id="minimal-example"></div>

## Choose a target and content for each response

Success and failure call for different content. In the [action](./actions.md), give each outcome its own `case`. Put the region to update (`target`) and the content to show under that case’s `display`.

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
`./profile-summary.partial.vspec.md`. In that file, check `type: partial` and use `PRT-PROFILE-SUMMARY` in both the front matter and the first heading. Give the child its own `## States`, `## Layout: desktop` and `## Elements`. Here `L-ProfileSummary` places the name, role, email and error in order. Follow `partial.render` to `A-BuildProfileSummary` for the operation that supplies the content.

Return to the parent. This layout in `## Slot: content` selects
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
state (`*`), then first state.
The child also uses samples from its [baseline scenario](./scenarios.md)
when one shares the selected state's name.

### Check the parent and partial state names in VS Code

Even if you mistype `loaded` as `loadded` on the right, the preview still shows “Jane Doe”. The name alone cannot tell you whether the mapping is correct.

1. Save the parent, `profile-page-with-template.vspec.md`, and open **View → Problems**. Select the `missing partial state` warning to jump to the mapping in the parent.
2. Find `loaded*` under `## States` in `profile-summary.partial.vspec.md`. The asterisk marks the initial state.
3. Correct the parent to `idle: loaded` and save. Check that the warning disappears. In **State Views → desktop**, confirm that `idle` shows “Jane Doe” without the error message and `fetch-error` shows both.

If you use the [CLI](../reference/cli.md), `validate` also reports the warning.

## Check both errors after editing the child

1. Close the preview. In `account/profile-summary.partial.vspec.md`, change only `- sample: Jane Doe` on `E-ProfileName` to `- sample: Aki Mori` and save.
2. Reopen **the parent screen** and run `MarkVSpec: Open Preview`. Keep the desktop layout. The heading “Account workspace” and name “Aki Mori” should remain visible in `idle`, `fetching` and `fetch-error`. These are preview states. No request runs.
3. In `fetch-error`, look for “Profile summary could not be loaded.” below the name and “Profile summary could not be refreshed.” below Refresh profile. Check `E-ProfileError` in the child and `E-RefreshErrorBanner` in the parent respectively. Both use `visible when: fetch-error`. If the whole summary is missing, check the host in `L-ProfileContent` → `Items`, then the path, ID and state names in the mapping.

![Aki Mori remains visible with the child error below the profile and the parent error below Refresh profile](../../assets/walkthrough/reuse-error.png)

To save the comparison, use the [CLI](../reference/cli.md) from the parent of `account`. Restore Jane Doe first. Run the following commands, then repeat them after changing the name to Aki Mori, using `--out after` for the second export.

```bash
markvspec validate account --fail-on-warnings
markvspec export html account/profile-page-with-template.vspec.md --out before
```

Stop on a failed check. Open `profile-page-with-template.html` in each output directory and compare **State: idle initial** and **State: fetch-error** under **State Views**. In static HTML, scroll down to compare the diagrams.

<div id="common-patterns"></div>

## Choose a partial, an element or a message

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

<div id="concept"></div>

<div id="implementation-readings"></div>

## Compare HTML and data responses

The same specification can guide several implementations.

| Implementation style | How to read the MarkVSpec update |
| --- | --- |
| Thymeleaf / htmx | A request returns server-rendered content and the target region shows that result. |
| React / Vue / Svelte | State, store, or component data changes, and the target component subtree re-renders. |
| SSR + fetch | A fetch result updates the view model or HTML for the target region. |

In `display`, give the `target` and exactly one of `partial`, `element` or
`message`. The `display` block does not accept a `mode` field.

## Next Reading

- [Server partial updates](../recipes/server-partial-update.md)

- [Actions](./actions.md)
- [Layout](./layout.md)
- [Profile Home](../../../examples/showcase/profile-page-with-template.html)
- [Profile Summary Partial](../../../examples/showcase/profile-summary.partial.html)
- [Display targets and diagnostics](../reference/actions.md#partial-update)
- [Reference](../reference/index.md)
