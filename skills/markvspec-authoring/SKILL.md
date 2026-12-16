---
name: markvspec-authoring
description: Use when creating or editing MarkVSpec `.vspec.md` screen specifications, especially from requirements notes, screen ideas, or existing Markdown design material.
---

# MarkVSpec Authoring

Use this skill to turn requirements into reviewable screen specifications and to
edit existing screens, templates and partials. Read
[the bundled DSL reference](references/dsl-authoring-reference.md) and the
closest example in `references/examples/` before drafting. In a MarkVSpec
checkout, check the matching release's `docs/en/reference/` or
`docs/ja/reference/`, guides and parser-tested `examples/` for additional syntax.

## Establish the scope

- Follow the user's requested path and local naming conventions. For a new file
  without an explicit destination, use the existing specs directory or place it
  beside the source note. Preserve unrelated content, stable IDs and valid local style.
- Keep one screen per screen file. Read the referenced template and partials
  before changing shared content, slot names, state maps or actions. Check other
  consumers of shared files.
- Use the project's CLI when available. The commands below use `markvspec`.
  In a built repository, `node packages/cli/dist/index.js` can replace that
  executable. If a command is unavailable, report the command, failure and
  outstanding checks. Continue with source review where possible.

## Assess requirements

When converting a separate requirements, meeting or API note, run
`markvspec diagnose input requirements.md` on that note. For edits to an
existing specification, start with the spec and its diagnostics.

Read the `ai-input-diagnostics/v1` JSON, including `readinessLevel`,
`readinessScore`, `missingInformation`, `questions`, `findings` and `axes`.
Check each reported gap against the source note. The diagnostic can miss
explicit requirements in short prose. Preserve supplied facts and ask only
about decisions that remain open. Summarize gaps in the user's language.
If the CLI is unavailable and key requirements are missing, ask for the
missing decisions or label the result as a draft.

- `ready` allows drafting with remaining findings in mind.
- For `needs-clarification`, resolve decisions affecting structure or behavior
  first. Record other uncertainties in prose under `## Open Questions`.
- `high-risk` produces a nonzero exit. Read the report and ask focused
  questions or explicitly mark the result as a draft.

Never invent permissions, API contracts, failure outcomes, routes or validation
rules to silence diagnostics. Use anonymous sample values.

## Write the specification

1. Put document metadata in YAML front matter. Declare objects with Markdown
   headings and properties with bullets. Keep the source free of CSS, raw HTML,
   framework attributes and tables used as structured data.
2. Identify mutually exclusive results and give each a named state. Place
   shared visibility conditions on the nearest meaningful layout. Use
   `description:` to explain business intent. Check for unevaluated conditions.
3. Compose a common shell with Template and Slot. Use a referenced Partial for
   an independently specified region. Match each host state to a declared child
   state when the displayed content should vary.
4. Connect element `action:` or lifecycle events to `### A-*` actions. Use
   `#### From` for source states and `#### P1: Process ...` headings for steps.
   Nest outcomes under process-local `case:` bullets. Use `display:` for
   targeted results. Reference `V-*.messages` or `R-*.messages` in `display.message`.
   Keep policy in Business Rules and error mappings in Error Codes.
5. Add Preview Scenarios for representative outcomes and route samples. Keep
   sample data separate from the real state transitions and visibility rules.

## Verify the result

Run strict validation on the edited documents and affected hosts. Quote globs
so the CLI receives a single argument.

```bash
markvspec validate "screens/**/*.vspec.md" --fail-on-warnings
```

Correct syntax, duplicate IDs, unsupported properties and broken references
when the intended correction is clear. Re-run validation and report remaining
warnings, including their effect on readers.

For multiple screens, review navigation and cross-document diagnostics too.

```bash
markvspec export project-summary screens --out review --fail-on-warnings
```

A directory, quoted glob or project index selects the review scope. Read
`review/project-summary.md`, especially Transitions and Diagnostics. The
per-screen counts cover only each screen's own source. A zero count can
coexist with a missing partial state or a project navigation issue.

For visible changes, check actual State Views in VS Code or an HTML export.
Inspect PDF when print output matters. Verify one intended result at a time,
including loading and failure states, and compare the tables with the wireframe.

```bash
markvspec export html screens/profile.vspec.md --out review
markvspec export pdf screens/profile.vspec.md --out review
```

Report changed files, unresolved decisions, commands and results, and which
views or artifacts you inspected. Distinguish strict validation failures from
a successful export that still contains diagnostics.
