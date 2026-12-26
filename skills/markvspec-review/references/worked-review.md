# Worked review

Use [reserve.vspec.md](examples/reserve.vspec.md) as review input. It intentionally
leaves some confirmed intent in prose. If you prepared the CLI using
`npx @markvspec/cli@0.9.5` as shown in the guide, run the commands below even if
`markvspec` is absent from your PATH. The options keep the review offline and
prevent npm from installing a missing CLI. If you have a matching `markvspec`
executable, you can use it in place of the npx prefix.

```sh
npx --offline --yes=false @markvspec/cli@0.9.5 --version
npx --offline --yes=false @markvspec/cli@0.9.5 validate "reserve.vspec.md" --fail-on-warnings
```

Run this from the directory containing the input. Report the actual diagnostics
or the reason validation could not run. The examples below describe notation
findings independently of that outcome.

## Optional notation suggestions

**Disable Reserve while the request is pending.** In `reserve.vspec.md` under
`## Notes`, “The Reserve button is disabled while the reservation request is
pending.” `A-Reserve.P1` enters `submitting` in `case: sent`. `E-Reserve` is
placed in `L-Page`, whose properties leave the button available in that state.
`#### From` already limits the action to `idle`. To represent the button's
availability in the wireframe too, add this bullet within `### E-Reserve Button`
after `- action: A-Reserve`.

```markdown
- disabled when: submitting
```

In mobile State Views, expect Reserve to be enabled in `idle` and visible but
disabled in `submitting`. If `L-Page` already had `disabled when: submitting`,
its existing condition would cover that placement.

**Show the message in the empty state.** `E-NoRooms` under `## Elements` uses
`visible when: there are no rooms available`. This free text is unevaluated,
so the message can appear in other states. `## States` describes `empty` as
“There are no rooms available” and the empty response in `A-Receive.P1` enters
it. Replace just the visibility bullet within `### E-NoRooms Paragraph`.

```markdown
- visible when: empty
```

In mobile State Views, expect the paragraph to appear in `empty` and be absent
in `idle`. Without a declared state or a supported condition expressing the
same meaning, report the unevaluated text and ask what existing condition should
drive the display.

**Give the eligibility policy a rule ID.** “Only patrons with an active library
card may reserve a room” in `## Notes` is a confirmed policy. Move that sentence
to a new `## Business Rules` section after Actions and before Notes.

```markdown
## Business Rules

### R-ActiveLibraryCard Reservation eligibility

- description: Only patrons with an active library card may reserve a room.
```

Expect the rule to appear in the Business Rules output. This description records
the decision. The review has no source evidence for how the application rejects
an ineligible request. Keep the pilot background in Notes and the question about
evenings in Open Questions.

## Verify on a copy

Make a copy in a separate directory, run strict validation on the copy after
applying the fragments, then export it and open the result.

```sh
npx --offline --yes=false @markvspec/cli@0.9.5 validate "reserve.vspec.md" --fail-on-warnings
npx --offline --yes=false @markvspec/cli@0.9.5 export html "reserve.vspec.md" --out "review-output"
```

Compare `idle`, `submitting` and `empty` in the mobile State Views. Check the
button's disabled state, the message's visibility and the rule in the Business
Rules output.

## When the input is incomplete or contradictory

For a draft with heading `## Reservation policy` and only the sentence “Only
patrons with an active library card may reserve a room,” suggest just the Business
Rules fragment above in the screen's policy section. The rest of the screen can
remain a draft. If instead a note explicitly says that a sent request stays in
`idle`, quote it alongside `case: sent` → `state: submitting` under `A-Reserve.P1`
and ask which transition is intended. Leave its correction pending that answer.
