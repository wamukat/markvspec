# Reviewing visible changes across revisions #2247

Use candidate dd474b0, CLI 0.8.0 and examples/05-reuse. Two shared documents and two screens initially extended by 60 fields each span 1,060 lines before and 1,055 after. Reviewing only the initial state misses error changes.

## Replication

Use a new directory. Git diff returns exit 1 when differences exist.

~~~sh
node scripts/revision-review-fixture.mjs trial
git diff --no-index -- trial/before trial/after
for v in before after
do
  markvspec validate "trial/$v" --fail-on-warnings
  markvspec export html "trial/$v" --out "trial/html-$v"
done
~~~

Find definitions and placements on both sides of each Git change. Recover deleted IDs from the old version. Expand parent conditions to descendants and search both revisions for consumers and host state mappings of shared files. Compare wireframes in HTML State Views for the same state across revisions. Count one screen/state/element ID tuple per text or visibility change.

| Predefined check | Screen | States | Count |
| --- | --- | --- | --- |
| E-Field18 text and E-Field37 removal | SCR-ALPHA | idle, fetching, fetch-error | 6 |
| E-Indicator under L-Details | SCR-ALPHA | disappears in idle, appears in fetching | 2 |
| Template E-HomeLink | Both | All three | 6 |
| Partial E-ProfileError | Both | fetch-error only | 2 |

## Results

On 2026-12-17 both versions passed strict validation. Two independent agents ran once each. One read all eight documents in 20 seconds. The other used Git changes and relevant sections in 23 seconds. Both had wireframe text extracted from HTML by state. Each found 16/16, with zero misses and zero extra findings. Timing ran from first material access through saving the findings, excluding preparation and export.

Shared changes affected all six screen states, with no demonstrated time savings. Human speed and visual defects were unmeasured. Use this method for local changes. Consider listing consumers and state mappings across revisions if shared changes repeatedly cause missed impacts at scale. Return to full review for unevaluable conditions.
