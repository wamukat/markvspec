# Reviewing state reachability and recovery

Run this #2248 experiment from the repository root. It uses the anonymous SCR-ASYNC-LOADING example in `examples/02-states/async-loading.vspec.md` at 0.8.0 candidate dd474b0.

```sh
npm run build -w @markvspec/core
node scripts/probe-state-recovery.mjs
```

The probe varies the example in memory. Each JSON line reports the expected and observed classification with evidence. Line numbers refer to the modified input. A mismatch stops the run. CLI `validate --fail-on-warnings` also returned zero errors and warnings for all nine inputs.

## Comparison

Assume idle is the only entry. Walk the existing parser's Action transitions from this initial state using actionTransitionCaseReference to identify cases. A navigate to another screen exits the local graph.

The experiment supplies separate requirements. Retry must lead directly from fetch-error via A-RefreshItems.P1.sent to fetching. Response failure must lead from fetching via A-HandleItemsResponse.P1.failure to fetch-error. A send-failed outcome cannot substitute for response failure. Both routes are required unless stated otherwise. These requirements are experiment inputs only.

| Variation | Expected and observed | Evidence |
| --- | --- | --- |
| Original | Pass | All five states reachable |
| Add orphan | Finding | No case reaches the declaration on line 19 |
| Remove retry from From | Finding | No sent edge from the destination of failure |
| Remove failure | Finding | success and empty remain without the required failure |
| Same removal without a failure requirement | Review | Check the API contract for required outcomes |
| Remove empty from From and designate it terminal | Pass | A-HandleItemsResponse.P1.empty ends there |
| Add leave | Exit | A-HandleItemsResponse.P1.leave navigates to SCR-DETAIL. Check the destination separately |
| Guard sending with free-text when | Review | Confirm when A-RefreshItems.P1.sent is allowed |
| Remove retry without a retry requirement | Review | Confirm whether recovery is necessary |

All nine classifications matched. There were 0/3 missed findings and 0/3 false positives among passes and exits. The 3/9 pending reviews were excluded from both denominators.

## Recommendation

Keep standard warnings and errors unchanged. Consider optional information for unreachable states when the entry is fixed and a review warning for missing routes backed by explicit requirements. Keep intentional ends and exits silent. Ask about unsupported assumptions.

The probe reports the first classification per isolated change. Any process guard defers the entire screen. It does not evaluate button visibility or operability, alternate entries, duplicate case names across processes or indirect recovery. Test these on other inputs before generalizing.
