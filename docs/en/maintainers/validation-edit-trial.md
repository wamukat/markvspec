# Changing validation policy in an exception-heavy form

This extends the [four-check comparison](validation-repetition.md) to 48 synthetic required fields. Move checks from field exit to before submission. On failure, switch from keeping input to focusing the first error. Both stop processing. Every fourth field opens a picker instead. Change only V-Code48 among these 12 exceptions to open a lookup.

## Results

Candidate 0.8.0 at dd474b0, Node 22.22.2. Each value is the median of 31 batches averaging 100 automated in-memory operations each, in microseconds per document after one separate warm-up batch. File I/O, CLI and agent inspection are excluded. Human editing and review times and human oversight rates were not measured.

| Method | Replacement commands | Edit | Review | Damaged exceptions | Rows sufficient for timing and failure behavior |
| --- | ---: | ---: | ---: | ---: | ---: |
| Edit full text by ID | 85 | 937.74 | 105.59 | 0/12 | 48/48 |
| Match exact lines inside Validations and edit the exception separately | 3 | 50.07 | 103.30 | 0/12 | 48/48 |
| Edit two phrases in R-Valid and one exception | 3 | 21.68 | 107.38 | 0/12 | 0/48 |

Full and bulk edits changed 48 timings, 36 common responses and one exception. Final sources and HTML matched byte for byte. All methods retained historical Notes, targets and messages. The checker caught one deliberately corrupted exception per method. Following R-Valid in the complete document left 0/84 references unchecked. Reading only the validation table would miss 48 timings and 36 responses. Renaming the rule definition also flagged all 84. The 12 exception responses remain local. This checker is fixture-specific. See R-Valid is prose and has no DSL inheritance semantics.

All six documents passed strict validation without errors or warnings. In HTML all 48 validation rows showed Before submission for full and bulk, or See R-Valid for the rule approach. The two distinct variants produced 28-page PDFs. Page 27 contained Open lookup and stop for V-Code48 and page 28 of the rule variant supplied the common policy. Count row IDs because cells repeat text.

**Decision** Use scoped bulk edits for standalone table excerpts. Edit by ID when wording varies. Consider a shared rule for frequent policy changes if reviewers can always consult it in the same document. Small differences in automated review times cannot predict human performance.

## Reproduction

Use a fresh output path with the CLI and a compatible PDF browser installed. Treat files as independent revisions of one screen.

```bash
node scripts/measure-validation-edits.mjs trial
markvspec validate "trial/**/*.vspec.md" --fail-on-warnings
for mode in full bulk rule; do
  markvspec export html "trial/$mode/after.vspec.md" --out "trial/$mode/html"
done
for mode in full rule; do
  markvspec export pdf "trial/$mode/after.vspec.md" --out "trial/$mode/pdf"
done
```
