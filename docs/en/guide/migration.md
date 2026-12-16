# Compatibility and migration

Before upgrading, save the source and its dependencies, current diagnostics and
a reference HTML export. Compare the same files across versions to separate a
syntax change from a tool mismatch.

## Assess the impact

| Change | What to check on existing screens |
| --- | --- |
| Compatible | Supported syntax keeps its meaning, expected output, transitions and validation results. An optional property with unchanged defaults is one example. |
| New warning | An export may still succeed while CI using `--fail-on-warnings` fails. Check whether the affected line appears in the output. |
| Breaking | A new requirement or removed syntax rejects existing input, or accepted input changes the meaning of a state, process or display. |

Check the [release notes](https://github.com/wamukat/markvspec/releases) for each version
you cross. Look for affected versions, replacement syntax, migration examples and
any announced removal. Deprecation means avoiding a form in new work. A warning
describes a finding in a particular file and does not establish a removal date.
Check the target release's announcement and [grammar](../reference/grammar.md)
against its output. Some older forms are recognized only for diagnostics.
This guide sets no fixed grace period or future support guarantee.

Before announcing an upgrade to your team, verify that the replacement syntax
reproduces the intended result. Share affected lines and fixes while legacy
uses remain. Retire the old form in your project once the affected files pass
strict validation and output comparison and you have recorded a working
rollback version.

## Record the versions in use

These commands assume `markvspec` runs your project's chosen [CLI](../reference/cli.md).

```bash
markvspec --version
code --list-extensions --show-versions
```

- **CLI** — Record the command and version locally and in CI. Pin the version
  during comparison so fetching `@latest` cannot change the baseline.
- **VS Code** — Find `wamukat.markvspec@version` in the list. For a remote
  workspace or another profile, check the enabled version in the Extensions
  view of the window you actually use.
- **Authoring skill** — If `markvspec-authoring` has no independent version,
  record the source and commit SHA at installation. Run `git rev-parse HEAD`
  in the source checkout. Compare the installed `SKILL.md` and `references/`
  with `skills/markvspec-authoring/` at that commit. Treat an untraceable
  copy as unverified.

A development build can share a version number with a published package.
Record the build's source SHA too. If the release does not specify a compatible
combination, check it with the example below and your own screens.

## Migrate a legacy action

### 1. Create a comparison screen

Save this complete migrated example as `review.vspec.md` in an empty working folder.

```markdown markvspec
---
id: SCR-REVIEW
type: screen
title: Review
locale: en
---

# SCR-REVIEW Review

## States

- idle*
- ready

## Layout: desktop

### L-Main Main

- stack

#### Items

- E-Prepare
- E-Result

## Elements

### E-Prepare Button

- label: Prepare
- action: A-Prepare
- visible when: idle

### E-Result Text

- value: Ready for review
- visible when: ready

## Actions

### A-Prepare Prepare

#### From
- idle

#### P1: Process Prepare review
- case: success
  - state: ready
```

### 2. Reproduce the original diagnostics

Replace everything from `#### From` through the end of the file with these legacy lines.

```markdown markvspec-skip reason=noncanonical-example
- From
  - idle
- Process P1: Prepare review
  - case: success
    - state: ready
```

```bash
markvspec validate review.vspec.md
markvspec validate review.vspec.md --fail-on-warnings
```

Expect `legacy list-based From syntax` on line 43 and
`legacy list-based Process syntax` on line 45. With zero errors and two
warnings, ordinary validation exits with 0 and strict validation exits with 1.
A visible button alone cannot confirm that the starting state and process were read.

### 3. Restore the headings and compare output

Change `- From` back to `#### From` and `- Process P1: Prepare review` to
`#### P1: Process Prepare review`. Move `- idle` and `- case: success` to the
left margin. Indent `- state: ready` two spaces under its case. Keep
`action: A-Prepare` on the button and preserve the process number.
See [Actions](./actions.md).

```bash
markvspec validate review.vspec.md --fail-on-warnings
markvspec export html review.vspec.md --out review-html
```

Expect zero errors, zero warnings and exit code 0 from strict validation.
Compare `MarkVSpec: Open Preview` in VS Code with `review-html/review.html`.

- **State Views** shows the Prepare button in the `idle` wireframe. Only
  “Ready for review” appears in the `ready` wireframe.
- **Action Details** shows `E-Prepare.click`, the starting state `idle`,
  process `P1` and case `success`. **State Transitions** shows `idle` to `ready`.

## Recover from mixed versions

1. Use the same saved file and dependencies. Record the first difference
   between CLI and preview. If only your real screen fails, compare its
   templates, partials and settings too.
2. Starting from a working combination, change one tool version at a time.
   Reload the window after switching the extension and export to a fresh
   folder. If only AI edits use legacy syntax, check which skill and bundled
   examples were loaded and verify their source SHA.
3. If the mismatch persists, preserve your edits. Restore the last working
   CLI, extension, skill and source together in a separate workspace.
   Repeat strict validation and visual comparison before resuming migration.
   Include an anonymous reproducer, versions, SHAs, diagnostic lines and
   expected versus actual output when reporting the problem.
