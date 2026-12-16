# Case comparison experiment #2249

This experiment covers comparison after evidence collection in the [manual review](outcome-review.md). Run `node scripts/outcome-comparison.mjs` from the repository root. Add `--json` for revision, screen, Action, Process, case, sources, expected value and observed evidence per decision. The script fails on divergence from the manual baseline.

## Scope and method

The anonymous cancellation example pins every source to booking-r1, SCR-BOOKING, A-Cancel.P1. The script models transcribed evidence in cases (specification), rules (business decisions), branches (implementation) and tests (assertions). Table names and symbols identify each source. The synthetic inputs simulate values read from documents. No application code is parsed or executed.

1. For each Action outcome, follow the three references individually under the same input conditions. Navigation always means a redirect without arguments. Compare next states by name and error displays by target only.
2. Compare verified values exactly. Hold prose, untraced branches and tests asserting only HTTP status. Use the Action as a reference without deciding which source is correct.
3. Each triplet lists rule, implementation and test verdicts in order. The symbols =, X and H mean match, conflict and hold.

| Effect | Cases and manual verdicts |
| --- | --- |
| Destination | accepted X=H, archived HX=, queued =HX |
| Next state | cancelled =XH, pending X=X, expired HH= |
| Error target | invalid H=X, locked =XH, denied XH= |

For pending, the Action specifies waiting, R-Wait says idle, branch pending returns waiting and pending_state expects done. The implementation match leaves two conflicts to investigate. For invalid, R-Code contains text resembling the target but remains on hold as prose.

## Observations and limits

On 2026-12-17 with Node.js 22.22.2, both methods yielded 9 matches, 9 conflicts and 9 holds across 27 checks. Relative to manual decisions the prototype detected 9/9 conflicts, with 0/9 false positives among matches and 0/9 missed conflicts. All nine holds remained unresolved, three each for prose, missing traces and status-only assertions.

The same agent took 4.63 seconds to read the inputs and record verdicts and 4.45 seconds to read the prototype output and record verdicts. A monotonic clock measured one trial each from just after display to the recording command. The comparison alone took about 0.76 ms excluding startup and output. Transcription time was excluded. The fixture author repeated the same order, so recall may influence results. These figures cannot establish human time savings or general accuracy.

Limit this aid to repeated comparisons of traced evidence under verified conditions. Review differences in conditions, unresolved constants and semantics manually. Keep prose interpretation out of standard diagnostics.
