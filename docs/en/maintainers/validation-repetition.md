# Editing repeated validation policies

**Recommendation.** Name the button once in the action description and put shared behavior in a Business Rule. Keep targets, conditions, codes, substitutions and exceptions on each check. Where each printed row must stand alone, keep the full text and use scoped multi-edit.

## Small form

The anonymous example uses the existing `## Validations` section. All four checks say Press Confirm in `check`. The first three say Keep input and stop in `description`. Only the last says Show picker and stop.

| ID | Condition | Code | Message and substitutions |
| --- | --- | --- | --- |
| V-Check1 | Empty Name | ERR-Required | Enter {0}, {0}=Name |
| V-Check2 | Name over 12 characters | ERR-Length | Limit {0} to {1}, {0}=Name, {1}=12 |
| V-Check3 | Empty Region | ERR-Required | Enter {0}, {0}=Region |
| V-Check4 | Region over 4 characters | ERR-Length | Limit {0} to {1}, {0}=Region, {1}=4 |

The grouped variant uses `See R-Valid` for all four checks and the first three descriptions. R-Valid says `Press Confirm. Keep input and stop on failure except V-Check4.` The exception stays on the row. This is a prose reference without automatic inheritance.

## Results

Counts describe source locations, independent of editor keystrokes.

| Method | Rename button | Change shared behavior | One row shows | Diagnostics and generated document |
| --- | ---: | ---: | --- | --- |
| Full text | 4 | 3 | All conditions and behavior | Review each row for drift |
| Group under R-Valid | 1 | 1 | Condition and exception | Read the rule for shared behavior and verify the prose reference manually |
| Scoped multi-edit | 4 | 3 | All conditions and behavior | Same output and checks as full text. Inspect the diff to protect exceptions |

Both variants passed v0.7.1 `validate --fail-on-warnings` with zero warnings or errors. Both static HTML validation tables retained ERR-Length, the Region substitution {1}=4 and the exception. The grouped table displayed See R-Valid and the Business Rules section contained the shared behavior. Properties and details can repeat text, so HTML occurrence counts cannot measure edits.

This comparison covers four checks. Review time and missed references on longer forms remain unmeasured. Try exception-heavy forms before adding new syntax.
