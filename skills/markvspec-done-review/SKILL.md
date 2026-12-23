---
name: markvspec-done-review
description: "Use for MarkVSpec Kanbalone todo implementation, independent review, handoff to acceptance, acceptance review, and user-authorized completion in done."
---

# MarkVSpec Done Review

[ページの担当範囲](../markvspec-docs-review/references/scope.md)を編集前に固定し、引き渡しと受入で題名、親見出し、子見出し、本文の順に独立して確認する。逸脱・欠落と移動先の再現結果を版別に残す。


Use this skill for implementation handoff and acceptance review on board 7.

Follow the [project guidance on roles and model selection](../../AGENTS.md#司令塔とモデルの選択).
Delegate implementation, test runs, and evidence collection to the appropriate roles.
The lead checks the diff and evidence for each decision. Assign the handoff
review and acceptance to separate independent sub-agents. Neither may have
worked on the implementation.

## Rule

When the user asks to process todo tickets, the lead selects eligible tickets,
coordinates implementation and commits, obtains independent review, and ensures
findings are resolved. Continue until the requested todo set is exhausted or blocked.

An independent sub-agent must review the completed changes before handoff to
`acceptance`. Verify that review again before final completion in `done`.

When accepting tickets from the `acceptance` lane, do not rely only on implementer
comments, passing tests, or a sub-agent's "no blocking findings" summary. The
acceptance reviewer must inspect the actual output that the user will see,
especially for preview, document, export, print, table, marker, chip, layout,
style, and i18n changes.

This applies to all tickets on:

- Board URL: `http://localhost:3470/boards/7`
- Board ID: `7`

## Evidence at each review

Apply the [project verification policy](../../AGENTS.md). At each gate, check the
latest criteria against the candidate SHA. For each criterion, identify the
original artifact or test record, what changed since it was produced, why it
still applies or what was rerun, and any gaps. A shared record may support
several tickets. Verify each ticket independently.

Use paths and focused diffs in review requests. Keep complete logs and findings
in the evidence directory. Inspect the actual outputs and make a fresh judgment
at each gate. Repeat all checks required at that gate, including fresh blind
trials and regeneration where specified. If a shared dependency changed, trace
its consumers and retest affected outputs across formats and languages.

## Generated screen specifications

For generated designs, follow the [block-level regression and blind mutation protocol](references/generated-document.md) at both handoff and acceptance. Keep recipient evidence separate from the automated checks.

## User documentation acceptance

For historical work, check [eligibility and evidence for reassessment](../markvspec-docs-review/references/retrospective.md)
at both gates. Only eligible missing historical baselines may use the current-version
tests in that procedure in place of the historical comparisons below. Require a
verdict for each original condition. Never infer improvement from a single version.
Apply all current checks and the normal comparison rules for new edits.
Consolidation or archival does not establish acceptance or satisfy a blocker.

At both gates verify [unprompted reading](../markvspec-docs-review/references/reading.md). Check the reader’s independence, search-free reading, locked observations before each reveal, final recall, navigation without search, site search and separate coverage audit. Compare each language against the first and previous versions. Hold missing, contaminated, failed, regressed or unresolved results regardless of scores. Require fresh readers after fixes.

For user-facing documentation, use `skills/markvspec-docs-review/SKILL.md` before editing and freeze the comparison tasks. Apply the editorial policy in `docs/ja/maintainers/documentation-editorial-policy.md` or its English counterpart. Check both languages, including replacement paths for moves and deletions. For a new goal without a predecessor, record its first assessment separately.

Before handoff to `acceptance` and again during acceptance review, verify the baseline and candidate commits, page coverage, independent assessments, scores by axis, lost answers against the initial and previous revisions, actual output and the resolution of each flag. Include the evidence location and decisions in the handoff comment. Missing evidence or unresolved findings block acceptance. Correct failed required tasks, technical errors and missing essential content without an equivalent replacement, then repeat the comparison.

For v3, verify that four independent readers locked their answers before seeing each anonymous revision’s navigation and related pages. Check placement again when the surrounding material changes. Keep v2 evidence separate. Inspect the three structural scores and the beginner’s question, answer and evidence before syntax appears. Check reasons for exemptions. Review any mean below 3, decline from either baseline or previous revision, range of 2 or more, disagreement or change in applicability, or failed motivation check regardless of the total. Block handoff and acceptance until missing evidence and unresolved findings are addressed.

At both gates, check the frozen user A–E, environment, exclusions, goal and success criteria per page against both languages. Exclude product developers and maintainers as readers. Apply the editorial policy’s sufficiency and relevance checks separately for each independent reader and editorial reviewer. Hold missing evidence, require correction and reassessment for candidate zeros or declines from the first or previous version, and independently resolve ones and disagreements with evidence. Never override unresolved issues with a total score.

Check opening, prerequisite order and navigation separately against the frozen document purpose. Include menu-only changes. Apply the editorial thresholds to each language and role. Require evidence for exemptions and independent resolution of low scores, declines, disagreement and split applicability. Hold missing or unresolved assessments at both gates.

For Japanese user documents, verify the prose assessment against rendered text, lists, headings, tables, alternative text and regenerated content. Confirm why literal UI and DSL terms remain. Require correction and reassessment of ambiguous instructions. Exclude English and maintainer materials from this localization check.

At both gates, require a [heading-only assessment](../markvspec-docs-review/references/headings.md) recorded before showing the body. Run `headings.mjs check` and independently compare the frozen scope, claim, sibling abstraction levels, actual outline and body across both languages and revisions. Trace each prerequisite from the entry point to the first decision that needs it. Check that readers can make that decision with the information encountered so far. Block missing or late explanations, omissions, failures, declines, misleading summaries and unresolved differences. Verify the rationale for exceptions and recheck corrections.

At handoff and acceptance, apply the [three workflow checks](../markvspec-docs-review/references/workflows.md) separately from reading scores. Verify the feature-to-task inventory, independent first-use evidence for all five applicable steps, and at least one previously unseen task per comparison. Check both languages against the frozen plan, initial and previous revisions, task history and actual artifacts. Missing coverage or evidence, required failures, declines and unresolved disagreements block both gates. Repeat after correction.

At both gates, check the [additional practical tasks](../markvspec-docs-review/references/probes.md) with `probes.py` and inspect the evidence independently. For affected paths, verify acceptance of a correct edit and rejection and repair of a plausible wrong one, or compare intended inputs and deliverables after repeated and failed runs. Test search changes using goals and feature names. Full audits and releases require all three checks in both languages. Judge search by task completion, record rank separately, and verify the frozen scope, exclusions and actual artifacts. Hold missing observations, failures, regressions and unresolved disagreements. Keep the 100-point score and five first-use checks unchanged.

## Lane Transitions

Use the `kanbalone-api` skill and HTTP API only. Before a move, read
`GET /api/boards/7` and check the destination's `isCompletionLane`. On this board
`backlog`, `todo`, `doing`, and `acceptance` are open lanes. Moving to `done`
resolves the ticket. If the settings conflict with the intended outcome,
report the mismatch and leave the ticket and board configuration unchanged.

Send `PATCH /api/tickets/:ticketId/transition` with the destination name,
for example `{"laneName":"acceptance"}`. Never send `isResolved` or
`isCompleted` in ticket writes. Read `GET /api/tickets/:ticketId` after the move
and verify the board, lane ID, and derived `isResolved` value. If a response is
ambiguous, check the current ticket before retrying.

## Todo Pickup Workflow

1. Use `kanbalone-api` to read board `7` and identify tickets in the `todo` lane.
2. Pick tickets in blocker order:
   - Do not start a ticket while any blocker is incomplete. A blocker in
     `acceptance` remains open.
   - Prefer the lowest todo position among currently unblocked tickets.
   - When a blocker is completed during the session, continue to newly unblocked dependent tickets.
3. If a ticket is blocked by an incomplete ticket outside the requested set, report it and continue other unblocked todo tickets.
4. Move the active ticket to `doing` before implementation.
5. Keep changes scoped to the active ticket unless two tickets are tightly coupled and the blocker order justifies a grouped commit.
6. Commit intentionally after each coherent ticket or tightly coupled ticket group.
7. Follow the implementation review and handoff workflow below for each ticket.

## Acceptance Review Workflow

Use this workflow when the user asks to accept tickets, review the `acceptance`
lane, or move completed work to `done`.

1. Read each candidate ticket and its latest implementation comments.
2. Confirm that an independent sub-agent review is recorded. If it is missing,
   do not accept the ticket.
3. Review the implementation diff, not only the comment summary.
4. Run verification in a separate git worktree when the user or workspace state
   requires isolation. Do not run tests in the main workspace if another agent is
   working there.
5. For UI, preview, generated document, export, PDF, print, style, marker/chip,
   table, i18n, or example changes, inspect generated output:
   - generate or open the relevant HTML preview/export
   - generate PDF/print artifacts when the ticket affects print or PDF behavior
   - inspect the affected sections directly, not only the existence of files
   - compare the result against the user's stated design intent and recent
     product decisions, not only the ticket's narrow acceptance criteria
6. Check at least one representative target example and any obvious related
   examples. If a change claims a cross-cutting rule, sample across the relevant
   table/section families.
7. Look for visual and semantic regressions the user would notice immediately:
   - unreadable wrapping or wasted column width
   - marker-only, ID-only, and Marker/ID chip representation mixed without a rule
   - table columns that contradict recent naming or display decisions
   - duplicated, missing, or stale localized text
   - hidden scrollbars, clipped content, overlapping labels, or print overflow
   - behavior that satisfies a CSS/string test but fails the actual preview
8. If the output is poor or inconsistent, create or update a follow-up ticket
   before moving anything to `done`. If the flaw invalidates the current ticket's
   acceptance, add a review comment and move the ticket back to `todo`.
9. If accepting the ticket, add a Kanbalone comment that states both:
   - commands/tests that passed
   - concrete generated outputs or sections inspected
10. Leave a passing ticket in `acceptance` for the user's final decision.
    Move it to `done` only if the user explicitly authorizes final completion
    or the move to `done`. Verify that the ticket is now resolved.

For visual tickets, "tests passed" is never enough by itself. If the reviewer did
not inspect the resulting preview/export/PDF, the ticket is not accepted.

## Implementation Review and Handoff

1. Finish the implementation and run relevant local verification.
2. Spawn a sub-agent for an independent review.
3. Ask the sub-agent to review the diff and focus on bugs, regressions, missing
   validation, missing tests, project convention violations, and Kanban acceptance
   criteria.
4. Give the sub-agent enough context:
   - ticket ID and title
   - acceptance criteria
   - changed file list
   - verification commands and results
   - `AGENTS.md` and the relevant specification or reference paths at the candidate SHA
5. Keep the reviewer independent of implementation. Send blocking findings to
   the implementation owner for correction.
6. Confirm that every blocking finding has been addressed.
7. If changes were made after the review, run verification again. For material
   changes, request another sub-agent review.
8. Add a Kanbalone comment summarizing:
   - commit SHA(s)
   - reviewer/sub-agent result
   - issues found, if any
   - fixes made after review
   - verification commands
9. Once verification passes and no blocking findings remain, move the ticket
   from `doing` to `acceptance` and verify that it remains unresolved.
   An implementation request ends at this handoff. Follow the acceptance
   review workflow separately for final completion.

## Review Prompt Template

Use a prompt like:

```text
Review MarkVSpec ticket <ID>: <title>.

Context:
- Project notes: read AGENTS.md.
- Relevant spec docs: <paths>.
- Acceptance criteria: <latest ticket and applicable requirements>.
- Candidate: <base and candidate SHAs, changed paths and affected consumers>.
- Evidence: <record paths, commands, results, changes and remaining gaps>.

Task:
Perform a code-review style check of the current local changes for this ticket.
Prioritize bugs, regressions, missing validation, missing tests, and mismatches
with AGENTS.md or the relevant docs. Do not edit files. Return findings ordered
by severity with file/line references where possible. If there are no blocking
findings, say so clearly and mention residual risks.
```

## Kanbalone Comment Template

```text
実装レビュー完了。コミット <SHA>

独立レビュー結果
- <指摘と判定>

レビュー後の修正
- <修正内容またはなし>

検証
- <利用者向け文書の場合は比較した版と対象、点数と設問別の差、警告への対応、比較記録の場所>

- <実行コマンドと結果>
- <確認した出力やセクション>
```

## If Sub-Agents Are Unavailable

If the required independent review cannot be obtained, leave implementation
work in `doing` and add a Kanbalone comment:

```text
独立レビューを実施できないため、受入への引き渡しを保留しています。
```

If a ticket already in `acceptance` lacks a recorded independent review,
record the missing evidence and withhold final completion.
