# Editing user documentation

A new reader should be able to use the current release without knowing its history. Before documenting a feature, write down the task the reader wants to complete. Use that task to choose a destination.

## Choose a page by the reader’s question

| Question | Destination | What to include |
| --- | --- | --- |
| What do I write and what will I see? | [Guide](../guide/index.md) | Prerequisites, a minimal example, the expected preview and then variations |
| Where can I use this syntax? | [Reference](../reference/index.md) | Syntax, scope, constraints and expected results alongside related entries |
| Which example fits my screen? | [Examples](../examples/index.md) | Use case, steps to try and details to compare in the source and design document |
| How do I update existing files? | [Migration guide](../guide/migration.md) | Affected versions, impact, edits and steps to verify the result |
| What changed in this release? | [Release notes](./release-notes-0.9.0.md) | Changes by version with links to details and migration steps |

Extend the relevant section first. Add a section only if a distinct question remains. Keep prerequisites, constraints, outcomes and example destinations consistent across Japanese and English. Phrase each explanation naturally in its language.

## Example of heading and placement

Opening Elements with “Choose display values in 0.8.0” asks beginners to read expressions before defining an element. Show a minimal element with a fixed label first. Then use “Bind labels and values to data” to supply data to that element. Introduce a shared decision for visibility and required checks after the basics of validation.

Name ordinary headings after the task or subject. Updating the number alone leaves the reading order unchanged. Keep version numbers where they help readers decide compatibility, reproduce a CLI result with a pinned command or follow a brief migration link. Explain why the version matters. Identify the affected versions in migration guides and release notes.

## Compare revisions before acceptance

1. Follow `skills/markvspec-docs-review/SKILL.md` before editing. Record the baseline commit and the Japanese and English pages in scope. Freeze the reader goal, five questions (the first is required), answer criteria and weights. If the scope or criteria change, evaluate all versions again under the same conditions.
2. Have four independent reviewers read the sources without version labels. Cover the beginner, practitioner, technical reviewer and technical writer perspectives. A question passes with at least three correct answers. Check answers against the quoted source. Verify the rendered tables, diagrams, destinations and example behavior separately.
3. Compare totals, individual dimensions and correct answers per question against both the original and the preceding revision. Investigate any lower total, a drop of 20 percentage points or more on a dimension, a lost answer, a split vote or a gap of 15 points or more between reviewers on the same version. Keep the original questions even when the total rises.
4. Fix and reassess any failed required question, technical error or loss of essential diagrams, examples or steps without an equivalent replacement. For other flags, have an independent reviewer check the correction or follow the alternate path and document the impact. Hold acceptance while findings or missing evidence remain. An average score alone cannot establish readiness.
5. Before handoff, record the commits, pages, scoring conditions, location of results, disposition of each flag, output checks and independent review in the ticket or change record. At acceptance, compare that evidence with the actual output.

For a new page, compare the previous path to the same goal. If none existed, record an initial score and mark the change as unavailable. For deletions, moves, splits and merges, map old destinations to new ones and verify that readers can still complete the same tasks. Check the counterpart even for a single-language edit.

## Before tagging

Run these commands at the repository root. Set the variable to the previous public tag. The diff compares the working tree with that tag. The searches cover tracked files and a historical example respectively.

```sh
previous=v0.9.0
git diff "$previous" -- docs/ja docs/en examples/README.md
git grep -nE '^#{1,6}[[:space:]]+.*[0-9]+\.[0-9]+\.[0-9]+' -- docs/ja docs/en examples/README.md
git grep -nE '^#{1,6}[[:space:]]+.*[0-9]+\.[0-9]+\.[0-9]+' v0.9.0 -- docs/ja docs/en examples/README.md
```

1. Review the diff and any new files. Classify matches by destination. The search finds candidates, including code samples and maintenance records. In the historical example, revise “Trace an input to the screen in 0.8.0” in the guide and keep “Upgrade from 0.8.0 to 0.9.0” in migration.
2. Read both introductions through the first example. Check that each advanced topic follows its prerequisites and the examples produce the described results in both languages.
3. Run `npm run check:docs-links` and `npm run check:docs-site`. Open the generated tables of contents, body links and examples in both languages. For renamed headings, test the published URL fragments too. Preserve old links or record the impact.
4. In the [release checklist](./release-checklist.md) verification record, include the comparison tag, pages read, changes to reading order, retained versions with reasons and link results. Include the same evidence in a Kanbalone comment when a ticket applies.
