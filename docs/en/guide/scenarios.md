# Scenarios

Use a separate [state](./states.md) when available operations change, as they do during authentication. Use `## Preview Scenarios` to compare errors or sample data while keeping the screen in the same state.

<div id="when-to-use"></div>

## Compare two sign-in errors

Open **State Views** in [Login](../../../examples/showcase/login-basic.html). Both of these scenarios use `idle`. Check **Display Content Spec** below each wireframe for the wording.

- `idle-validation-error` shows “Enter both email and password.” for missing input.
- `idle-auth-error` shows “The email address or password is incorrect.” after authentication fails.

These rows from **mobile** in the English example show missing input first, then rejected credentials. Compare the element IDs and text while the state stays the same.

![E-ValidationMessage displays Enter both email and password.](../../assets/walkthrough/login-missing.png)

![E-AuthErrorBanner displays The email address or password is incorrect.](../../assets/walkthrough/login-denied.png)

Here is the missing-input excerpt.

## Minimal Example

```markdown markvspec-skip reason=requires-preview-context
## Preview Scenarios

### idle-validation-error

- state: idle
- cases:
  - A-SubmitLogin.P1.invalid
```

The `cases` list selects a branch of the [submit action](./actions.md) without sending a request.

The message alone cannot tell you which response triggers it. Follow `idle-auth-error` to `A-HandleLoginResponse.P1.failure`. Check that the same branch specifies `response: 401` and displays `E-AuthErrorBanner`.

## Change the data in one state

Switch to [Scenario Preview Data](../../../examples/showcase/scenario-samples.html). Compare Sam Carter with no rows in `loaded-empty-account` to Alex Rivera with two rows in `loaded-renewal-risk`. Both stay in `loaded` and use `samples` to replace names and rows.

Try the change in a copy. [Download Scenario Preview Data](../../../examples/editor/scenario-samples.html), open the file in VS Code and run `MarkVSpec: Open Preview`. In **desktop**, the regular `loaded` view shows Workspace and Analytics.

1. Under `## Preview Scenarios` → `### loaded`, keep just the first `row:` in `E-SubscriptionTable`. Change `product: Workspace` to `product: Alice` and `seats: 8` to `seats: 12`. Save and look for a single row with Alice. The matching name `loaded` supplies baseline data, so omit `state:` here.
2. Under `### loaded-empty-account`, add `- before: loaded` directly below `- state: loaded` at the same indentation. Keep `rows: []`. Save and check that the empty view now appears just before Alice and the renewal example still follows. To restore the original order, remove the new line.
3. Follow `A-HandleAccountResponse.P1.empty` to see why the empty result still uses `loaded`. A failed request leads to `initialize-error`, where the row count is unknown.

## What Goes Where

| Need | Write |
| --- | --- |
| Which state to render | `state:` |
| Which Action case result to show, including validation-related cases | `cases:` |
| Element-specific preview values | `samples:` |
| Route parameters or hash fragments | `route:` |
| [View Context sample](../reference/sections.md#view-context-samples) to apply | `view:` |
| State or scenario that this scenario should appear before | `before:` |

Preview Scenarios are preview data. They do not create a new screen, new state,
or new action. Keep the real screen behavior in `## States`, `## Elements`, and
`## Actions`; use scenarios only to name useful review views.

## Baseline State Samples

The following excerpts use a separate screen with an `E-Title` element and an `E-Users` table with a `name` column. Keep the subscription example above intact.

When a scenario name is exactly the same as a state name and omits `state:`, it
adds sample data to that state's normal preview.

```markdown markvspec-skip reason=requires-preview-context
## States

- idle*
- loaded

## Preview Scenarios

### loaded

- samples:
  - E-Title: Loaded
  - E-Users:
    - rows:
      - row:
        - name: Alice
```

This `loaded` entry is not an additional scenario. It is baseline data for the
`loaded` State View. In this form, only `samples:` and `route:` are allowed.

If you need another review case for the same `loaded` state, give the scenario a
distinct name and write `state:`.

```markdown markvspec-skip reason=requires-preview-scenarios-context
### loaded-empty

- state: loaded
- samples:
  - E-Users:
    - rows: []
```

Check that Alice remains in the regular `loaded` view and only `loaded-empty` has no rows. If the extra view is missing, check the name and `state:` against the [baseline and scenario rules](../reference/sections.md#preview-scenarios).

## Sample Values

For ordinary elements, write the element ID and value.

```markdown markvspec-skip reason=requires-preview-scenario-heading
- samples:
  - E-EmailInput: invalid@example
```

For repeated content such as `Table` or `List`, use `rows:`. Use `rows: []` when
the scenario needs to show an empty result.

```markdown markvspec-skip reason=requires-preview-scenario-heading
- samples:
  - E-Users:
    - rows:
      - row:
        - name: Alice
        - role: Admin
```

## Cases And Routes

`cases:` references an Action result. Use the
`A-ActionId.P-marker.case-name` form.

```markdown markvspec-skip reason=requires-preview-scenario-heading
- cases:
  - A-SubmitLogin.P1.invalid
```

Declare a screen path such as `route: /members/:memberId` in the front matter for the following scenario. To test only `hash: details`, remove the `memberId` line and use a static path such as `route: /members`. Omitting the screen route altogether produces a warning even for a hash alone.

Inside the scenario, `route:` must be a block. Keys other than `hash` should match a `:param` in the
screen `route:`.

```markdown markvspec-skip reason=requires-preview-scenario-heading
- route:
  - memberId: M-100
  - hash: details
```

## Next Reading

- [States](./states.md)
- [Actions](./actions.md)
- [Validation](./validation.md)
- [Preview Scenarios Reference](../reference/sections.md#preview-scenarios)
- [Scenario Preview Data Example](../../../examples/showcase/scenario-samples.html)
