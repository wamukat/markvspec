# Limitations

<!-- markvspec-coverage:reference.page.limitations -->

If the preview differs from the running application, first check which conditions the tools can evaluate.

Check the `sent` case before concluding that a disabled form blocks repeat submissions. Its `state` must match the disabled view. Likewise, a scenario showing a duplicate email error cannot reveal whether a generic response condition also matches 409. Compare the response cases. Test actual receipt, persistence and retries in the implementation.

## Find the symptom

- **An empty field still appears to allow submission.** Compare `idle` and `authenticating` in [Login](../../../examples/showcase/login-basic.html). In idle the button can be pressed, but A1 step P1 stops incomplete input before dispatch. The form is disabled during authentication. Verify conditions marked as unevaluated, such as empty inputs, in the application.
- **A visible value does not settle a decision.** [Scenario samples](../guide/scenarios.md) illustrate a view. Supply inputs to [CLI evaluation](cli.md#evaluation), which sends no network requests.
- **Validation passes but the request has `ready: false`.** Validation checks [nested request keys](actions.md#nested-request-keys). Evaluation expands only one level. Check the affected parameter’s `reason`.
- **Tools report different warnings.** [Check the versions and recovery steps](../guide/migration.md).

<div id="syntax-you-can-write"></div>

<div id="express-the-purpose-of-a-control"></div>

<div id="what-not-to-write"></div>

## Styles the preview ignores

The preview ignores custom colors, CSS classes and pixel dimensions. Use `stack`, `row`, `gap` and `align` for layout. A semantic value such as `tone: danger` does not guarantee a particular color. See [why specifications capture priority and meaning](../concepts/index.md).

### Read input widths in existing files

The search field in [Event Triggers](../../../examples/showcase/event-triggers.html) uses `width: medium` as a relative size. Only [types supporting width](elements.md#width), such as `Input`, accept the four presets `short`, `medium`, `long` and `full`. A pixel value such as `width: 240px` is invalid.

Describe vertical groups with `stack` and horizontal groups with `row`. Leave the actual dimensions to the implementation.

<div id="small-example"></div>

### Diagnostics for unsupported widths

`width: 240px` on an `Input` produces a warning about the unsupported value. `width: medium` on a `Button` produces an informational diagnostic for an extension attribute because the type does not support width. Both values are retained but neither sets the width.

<div id="notes"></div>

## Formats that cannot define a screen

Use JSON for output and Markdown tables for explanatory text. Neither defines a screen. Use [headings and lists](./file-format.md) for elements and actions.

## Related Pages

- [File Format](./file-format.md)
- [Elements](./elements.md)
- [Actions](./actions.md)
- [Guide](../guide/index.md)
