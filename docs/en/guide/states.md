# States

Compare the form before and after a sign-in request. Open **State Views** in [Login](../../../examples/showcase/login-basic.html) and use the same viewport for both states.

<div id="concept"></div>

<div id="minimal-example"></div>

## Compare the sign-in button

These are the state names from the `States` section of Login.

```markdown markvspec-fragment section=screen
## States

- idle*
- authenticating
```

- `idle*` marks the initial state. The form has no authentication lock.
- In `authenticating`, “Signing in...” appears and the entire form, including **Sign in**, is disabled.

Find `disabled when: authenticating` on `L-LoginForm` and `visible when: authenticating` on `L-AuthProgress`. The button also has empty-field conditions. The preview leaves those unevaluated, so the button’s appearance in `idle` alone cannot tell you whether you can submit.

<div id="common-patterns"></div>

## Name the states

List the states under `## States` and mark only the initial one with `*`. Name each state for what the user can tell apart. An empty list can mean either zero results or a failed request.

[Async Fetching](../../../examples/showcase/async-loading.html) uses `fetching` while waiting, `empty` for zero results and `fetch-error` for a failure.

![List states in the preview](../../assets/vscode-previews/async-loading-vscode-preview.png)

<div id="example-connect-actions-to-states"></div>

## Connect an action to a state

This excerpt from `P2` of `A-SubmitLogin` shows what happens when the [login request](./actions.md) goes out.

```markdown markvspec-skip reason=requires-actions-context
- case: sent
  - state: authenticating
```

The `sent` case moves the screen from `idle` to `authenticating` while it waits for a reply. The response determines whether sign-in succeeded. If missing input stops submission, use a [scenario](./scenarios.md) to see the error in `idle`.

## Keep alternative outcomes separate

In [Redeem a Pass](../../../examples/showcase/redeem-pass.html), the visitor stays on one page.
Using `loaded` for every result would show a barcode alongside the confirmation.
Give each element a `visible when` condition and set `state` in each case of `A-Redeem` process P1.

| State | When | Only content below the heading |
| --- | --- | --- |
| `detail` | Before redemption | Pass details and the Redeem pass button |
| `barcode` | Valid pass at a staffed gate | Barcode placeholder text `PASS-042` |
| `complete` | Valid pass at a self-service gate | Admission confirmation |
| `failed` | Expired pass | Error banner |

Check each of the four wireframes separately. Under `## Preview Scenarios`, the
`### barcode` entry supplies a sample value for the matching state. The preview
cannot infer which branch applies from sample values or business rule prose.

Give an independently addressable receipt its own screen file and use `navigate`
to reach it. Use View Context for temporary UI such as an open help panel and
[scenarios](./scenarios.md) to vary the pass number within one state.

## Read visibility notes

In State Views, **[not evaluated in preview]** in the layout, input form, and display
content tables applies to the entire condition. A declared state such as `failed`
or a supported condition such as `${view.open}` has no note even when false.
For `failed AND the pass has expired`, the preview skips the whole line, including
the leading state name.

An unevaluated `visible when` allows display. An unevaluated `hidden when` does
not hide anything. Rows with the same key are alternatives, and hiding takes
precedence. To limit visibility to a state, use the state name alone and put
the business rule in the description.

## Next Reading

- [Layout](./layout.md)
- [Actions](./actions.md)
- [Scenarios](./scenarios.md)
- [Async Fetching](../../../examples/showcase/async-loading.html)
- [Reference](../reference/index.md)
