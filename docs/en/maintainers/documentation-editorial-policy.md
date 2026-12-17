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
