# Assessing v1 stability

Working criteria frozen on 2026-12-17 for #2252. Release decisions and support periods are separate. Development checks provide context. Use evidence tied to one candidate SHA and its tool versions.

| Required area | Pass condition | Informational metrics |
| --- | --- | --- |
| Migration #2245 | Legacy Action warns, migrated input passes strict validation and retains visible states and operations. Version checks and recovery are reproducible in both languages. | Lines changed |
| Distribution #2242 | Release checks pass. Clean install and upgrade from the previous version work with matching versions and behavior for both CLI and VSIX. Both upgrades preserve settings. | Install time |
| Diagnostics and output #2243 #2244 #2242 | Skill and example audits pass, with zero false positives and misses on the bilingual prose and list set. Preview, HTML and PDF retain required content and destinations in each state of the shared example. | Duration, page count |
| AI authoring #2246 | At least two independent trials each for single, multiple and edited documents. All finals pass strict validation with no omissions, invented decisions or lost invariants. | First pass rate, human correction time |
| Other project #2251 | Complete authoring, modification and review on at least one other authorized project. Users confirm no missing requirements or remaining blockers. | Corrections, time spent |

Mark an observed violation as failed, missing evidence as unverified and full satisfaction as passed. Recommend moving to v1 only if every area passes. Otherwise hold, collect missing evidence and repeat failed checks after fixes. Refresh affected results on candidate changes.

## Provisional decision on 2026-12-17

**Hold v1.** Criteria frozen at e884fc3. The last release was v0.7.1. Development builds below also report 0.7.1. The next candidate version and SHA are unspecified. Candidate totals are zero passed, zero failed and five unverified.

| Area | Candidate | Evidence and reassessment |
| --- | --- | --- |
| Migration | Unverified | The [migration example](../guide/migration.md) at 538acba and a99bb74 produced two legacy warnings and none after migration. The extension renderer, HTML and PDF showed idle → ready and success. Repeat with recovery steps on the candidate. |
| Distribution | Unverified | #2242 awaits a candidate. No measurements for either clean install or either upgrade. Fix the version and record previous artifact origins, preserved settings and release checks. |
| Diagnostics and output | Unverified | Seven checks at e876dad and the examples audit passed. Across 60 bilingual inputs at 6c1a815, 22c2871 and c1a5f3f, false positives were 0/184 and misses 0/56. Repeat with state-specific output comparisons from #2242. |
| AI authoring | Unverified | The [trials](ai-authoring-evaluation.md) at 3a4f6ad used CLI and new skill 61bc7ef. Final passes 6/6, omissions 0/26, invented open decisions 0/6, preserved 10/10. Repeat on the candidate and verify whether disabling search while busy is justified. |
| Other project | Unverified | #2251 has no project or version selected and no measurements. Secure permission and a comparison baseline. Record differences from prior practice, user confirmation and outstanding issues. Exclude simulations. |
