# Notation for reviewing screen specifications

Use these rules to explain a local proposal. For syntax beyond this reference,
consult the MarkVSpec reference for the same version as the target CLI.

## State and placement

In `## States`, list each state as a bullet and put `*` after the initial state.
In a condition or transition, write the name without the marker. Check the
state's meaning where it is declared and where actions enter it. The name alone
is insufficient evidence that a state means the same thing as a prose condition.

In `## Elements`, a heading such as `### E-Submit Button` defines an element.
Within `## Layout: mobile` or another named viewport, a layout's `#### Items`
places elements and child layouts by ID. Follow each placement to its parent
layouts. For composed screens, follow template slots and partial hosts and check
the mapping from the host state to the child state before deciding how a
condition applies. Screen front matter can declare template and partial references.

## Availability and visibility

Under `### E-Submit Button`, `- disabled when: submitting` keeps a visible
button in the wireframe and marks it disabled in the declared `submitting` state.
Check the button's `action:` and the action's `#### From` and result branches.
An action's `From` restricts where the action can start. A control's availability
in the wireframe comes from element and layout conditions. A disabled parent
already disables its descendants. Check every relevant placement before
suggesting the same control at the element.

Under an element or a regular layout, `- visible when: empty` limits visibility
to the declared `empty` state when this is its only visibility condition.
Multiple `visible when` bullets are alternatives. A matching `hidden when` or
hidden ancestor can still hide the element. Presentation panels (`P-*`) cannot
carry these conditions.

A condition such as `visible when: search returns no items` can be displayed as
unevaluated. Such a visibility check allows display unless another condition
hides the content. An unevaluated `disabled when` does not disable a control.
Supported expressions, for example a declared `${view.open}`, can already
evaluate. Replace free text with a plain state name only when the corresponding
declared state captures the same condition. Check the before and after states in
the same viewport and account for other conditions.

## Actions and transitions

Use `## Actions` and a heading such as `### A-Refresh Refresh requests` for an
action. `#### From` lists allowed source states. Within `#### P1: Process ...`,
nest `state: submitting` under the applicable `case: sent`. Inspect the case in
the actual process step, including whether it describes request dispatch or a
later response. If the prose and case transition disagree, identify the pair of
passages for the author to resolve.

## Business decisions and notes

Document a confirmed policy or eligibility decision in `## Business Rules`.
Use a `### R-* Title` heading and `description:` for a prose rule. Put a new
Business Rules section after Actions and any validation sections and before Error
Codes or supplementary prose. Append a rule to the existing section where there
is one. Reuse an existing rule's ID if it already documents the decision. If a
new rule heading is needed, suggest a fresh ID that follows project conventions.
Preserve established wording, limits, exceptions and messages. A descriptive rule
appears in the specification output. Computing a named result, enforcing a policy,
or displaying a rejection requires additional authored behavior. Propose those
links only where that behavior is already established.

`## Notes` carries background and rationale. `## Open Questions` carries
pending decisions. Both accept prose. Keep background and unresolved questions
in place, including when a neighboring statement warrants a rule of its own.

The upstream reference sections for these rules are States and section order
(`docs/en/reference/sections.md`), Layout conditions (`layout.md`), Elements
(`elements.md`), Actions (`actions.md`), Business Rules (`rules.md`) and CLI
(`cli.md`), all under `docs/en/reference/` in the corresponding MarkVSpec release.
