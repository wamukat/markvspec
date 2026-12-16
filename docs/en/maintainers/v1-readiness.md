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
