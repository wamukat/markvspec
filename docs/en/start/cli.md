# Check and export files with the CLI

Use Node.js 22 or later and npm. You can run the pinned commands below without installing a global CLI. For commands starting with `markvspec`, install with `npm install -g @markvspec/cli` and check `markvspec --version`. For all flags and exit codes see the [CLI reference](../reference/cli.md).

## Choose a command

Replace angle brackets and their contents with paths. Square brackets indicate optional arguments. An ellipsis means you can repeat the argument with a space between values. Omit the brackets and ellipsis themselves. The table uses the default classic output. Pass a directory to `--out` or `-o`.

| Arguments after `markvspec` | Result |
| --- | --- |
| `validate [<input> ...] [--fail-on-warnings]` | Diagnostics and counts |
| `export html [<input> ...] --out <dir> [--messages <file>]` | Browser documents |
| `export pdf [<input> ...] --out <dir> [--messages <file>]` | PDFs and intermediate HTML |
| `export document-list <index> --out <dir>` | `document-list.md` with screens, templates and referenced partials |
| `export project-summary <directory-or-pattern-or-index> --out <dir> [--fail-on-warnings]` | `project-summary.md` with transitions and diagnostics |
| `diagnose input <brief.md> [<brief.md> ...]` | Missing information and questions as JSON |
| `evaluate <screen> [<input.json>]` | Calculated values and proposed requests as JSON |

## Compare CLI versions

Save the [registration form source](https://github.com/wamukat/MarkVSpec/blob/v0.9.5/examples/03-actions/form-submit-flow.vspec.md) with **Download raw file** as `form-submit-flow.vspec.md`. Open a terminal in that folder. Check that the first command prints `0.9.5`. Run the next command and stop on errors or warnings. Export only after fixing and rechecking the source.

```bash
npx @markvspec/cli@0.9.5 --version
npx @markvspec/cli@0.9.5 validate form-submit-flow.vspec.md --fail-on-warnings &&
npx @markvspec/cli@0.9.5 export html form-submit-flow.vspec.md --out review-0.9.5
```

Open `review-0.9.5/form-submit-flow.html`. To compare another release, change all version numbers and the output folder. This leaves your installed CLI unchanged.

## Confirm the input set

Validation and classic HTML/PDF accept files, directories and quoted patterns together. Omitting the input selects the working directory. Check every required pattern separately. A combined run can succeed when some patterns match nothing. Compare [top-level and recursive matches](../reference/cli.md#inputs-and-outputs).

Start with a fresh output folder each time. `a/login.vspec.md` and `b/login.vspec.md` both produce `login.html` and cause `Export output collision` in a single batch. Export them separately into different folders.

## Check a planning document

Save these lines as `requirements.md` and run `markvspec diagnose input requirements.md > input.json` there.

```text
# Registration
Users submit their email address and chosen plan.
```

Expect `readinessLevel` to be `high-risk` and exit code 1. Read `missingInformation` and `questions` in `input.json`. Clarify eligibility and duplicate registrations before designing the form.

## Evaluate a decision

Save [Receipt](https://github.com/wamukat/MarkVSpec/blob/main/examples/08-contracts/receipt.vspec.md) as `receipt.vspec.md` and save this input beside it. Use `trial.json` here. If you choose another filename, use it in the command too.

```json
{
  "state": "ready",
  "phase": "display",
  "query": "",
  "view": {},
  "model": {
    "receipt": {
      "number": "A1",
      "mail": false,
      "social": false,
      "failed": false
    }
  }
}
```

```bash
markvspec evaluate receipt.vspec.md trial.json
```

For `trial.json`, expect `login` in both `results.notice.value` and the `result.value` for `E-Notice` under `display`. Change only `mail` to `true` and rerun. Both should read `email`. If they differ, compare the rule expression with the element reference.

Only `model.receipt` determines this decision. Optional top-level siblings include `state` (a name), `phase` (`initial`, `display` or `confirm`), `query` (string or object) and `view` (an object with string, number or boolean values). Omit the JSON argument and `results.notice.status` becomes `unknown`. Read its `reason` even if overall status is `ready`. Evaluation makes no network requests.

## Stop distribution after a failed check

For Bash CI, first install `npm install --save-dev @markvspec/cli` and commit `package.json` and `package-lock.json`. Put your two screens and their `site.vspec.project.md` index under `account` beside `package.json`. Run from the parent of `account`.

```bash
set -e
npm ci
npx markvspec validate account --fail-on-warnings
npx markvspec export project-summary account --out report --fail-on-warnings
npx markvspec export html account/site.vspec.project.md --out review
```

Publish only after all steps succeed. On failure inspect **File** and **Line** under Diagnostics in `report/project-summary.md` if present. Even on success check the export log for `warning:` and verify the expected `messages:` path if you used a dictionary. Resolve discrepancies and export again. Compare both entries in **Screens (2)** against `review/site.project.html` before [sharing it](export.md).
