# Limitations

<!-- markvspec-coverage:reference.page.limitations -->

If the preview differs from the running application, first check which conditions the tools can evaluate.

## Find the symptom

- **An empty field still appears to allow submission.** Compare `idle` and `authenticating` in [Login](../../../examples/showcase/login-basic.html). The preview applies the named state. Verify conditions marked as unevaluated, such as empty inputs, in the application.
- **A visible value does not settle a decision.** [Scenario samples](../guide/scenarios.md) illustrate a view. Supply inputs to [CLI evaluation](cli.md#evaluation), which sends no network requests.
- **Validation passes but the request has `ready: false`.** Validation checks [nested request keys](actions.md#nested-request-keys). Evaluation expands only one level. Check the affected parameter’s `reason`.
- **Tools report different warnings.** [Check the versions and recovery steps](../guide/migration.md).

<div id="syntax-you-can-write"></div>

## Express the purpose of a control

Write semantic DSL instead of implementation details.

```markdown markvspec-skip reason=requires-elements-context
### E-Submit Button

- label: Submit
- variant: primary
- tone: neutral
- action: A-Submit
```

### What Not To Write

- **Colors and CSS classes** depend on the theme and implementation. Specify type, priority and intent such as `tone: danger`.
- **Exact dimensions** depend on the implementation. Express layout with `stack`, `row`, `gap` and `align`.
- **JSON and Markdown tables** serve export and explanation respectively. Author with headings, bullets and subsections.
- **Component implementation** belongs in application code. Define screens, layout groups, elements and actions.

### Read input widths in existing files

The search field in [Event Triggers](../../../examples/showcase/event-triggers.html) uses `width: medium` as a relative size. Only [types supporting width](elements.md#width), such as `Input`, accept the four presets `short`, `medium`, `long` and `full`. A pixel value such as `width: 240px` is invalid.

Describe vertical groups with `stack` and horizontal groups with `row`. Leave the actual dimensions to the implementation.

## Small Example

Avoid:

```markdown markvspec-skip reason=noncanonical-example
### E-Submit Button

- class: btn btn-blue w-240
- color: #0066ff
- width: 240px
```

Prefer:

```markdown markvspec-skip reason=requires-elements-context
### E-Submit Button

- label: Submit
- variant: primary
- action: A-Submit
```

![Source Kind Metadata semantic DSL preview](../../assets/vscode-previews/source-kind-metadata-vscode-preview.png)

## Notes

- MarkVSpec is suited to low-fidelity wireframes and specification review.
- Pixel-perfect visual design belongs in a design system or UI implementation.
- JSON may exist as parser/export internals, but users should not write JSON as source.
- Markdown tables can explain content, but should not be canonical source for elements, actions, or rules.
- Componentization is an implementation concern. MarkVSpec's primary authoring model is screen-first.

## Related Pages

- [File Format](./file-format.md)
- [Elements](./elements.md)
- [Actions](./actions.md)
- [Guide](../guide/index.md)
