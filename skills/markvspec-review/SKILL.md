---
name: markvspec-review
description: Review existing MarkVSpec .vspec.md screens, unfinished Markdown intended as MarkVSpec, or pasted excerpts. Suggest local notation changes that preserve the author's decisions and explain what validation and preview can confirm. Use markvspec-authoring for creating specifications and markvspec-docs-review for evaluating the user manual.
---

# MarkVSpec Review

Help the author see how their confirmed intent can appear in MarkVSpec validation
and preview. Focus on notation and its effect on these tools. Preserve the original
files unless the user explicitly asks for edits. Keep existing IDs, decisions and
scope. Leave open requirements and design decisions with the author.

Read the [bundled notation reference](references/notation.md). For an example of
how to trace the source and present findings, see the [worked review](references/worked-review.md).
All bundled material works outside the MarkVSpec repository.

## Review the source

1. Identify the input and the target MarkVSpec version from the request or project
   configuration. For a specification file, check the available CLI version with
   `markvspec --version`. Use the target version when specified and report the
   version used when the project leaves it open. Run
   `markvspec validate "path/to/screen.vspec.md" --fail-on-warnings`.
   Record the version, command, exit status and diagnostics. Treat a missing CLI,
   version mismatch without a matching executable, or a run that checked no input
   as an unverified CLI check. In a built MarkVSpec checkout, the matching
   `node packages/cli/dist/index.js` can stand in for `markvspec`.
2. For pasted excerpts or unfinished Markdown drafts, review the supplied
   text and identify the surrounding context you can establish. If there is no
   specification file to validate, record that limitation. Use section headings
   and quoted phrases when source line numbers are unavailable. Suggest only local
   fragments and their insertion points for intent the text already establishes.
3. Trace each applicable statement to state declarations, the element and its
   placements, the action and its source/result branches, and existing business
   rules. Check ancestor layouts in the relevant viewports. Read referenced
   templates and partials, their placements and state mappings when relevant.
   If a reference or preview is unavailable, say what remains unverified and
   continue with the readable source. A zero-diagnostic result can leave a gap
   between prose and preview.
4. Offer the smallest change that expresses the same intent. Skip a proposal when
   existing notation already covers it, including an equivalent parent condition.
   When two passages disagree, quote and locate both and ask which is intended.
   When context is missing, state what must be confirmed. In either case, leave
   that point without a proposed behavioral change. Keep rationale and undecided
   items as prose.
5. When checking a suggested change, use a disposable copy that retains the
   necessary project context and relative references. Run strict validation on
   the copy. For visibility and availability, compare affected states and
   viewports in VS Code State Views or an actual HTML export. Report the checks
   you performed and the expected result of checks still pending. For a fragment,
   context supplied for a verification fixture stays outside the review proposal.

## Report the review

- **CLI diagnostics** — Report the actual severity, location and message, or
  state that the run produced none. If validation could not run, say so here and
  give the reason.
- **Optional notation suggestions** — For each finding, cite the file and line
  or section, quote the source, describe its current interpretation and effect,
  name the relevant notation rule, show a minimal snippet and where it goes, and
  give a check with the expected result. If no suggestions apply, say so plainly.
- **Questions and unverified checks** — Include contradictory passages, missing
  context and unavailable checks. State which conclusion depends on the answer or
  check. Answer in the user's language.
