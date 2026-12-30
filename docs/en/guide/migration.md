# Compatibility and migration

Before upgrading, save the source and its dependencies, current diagnostics and
a reference HTML export. Compare the same files across versions to separate a
syntax change from a tool mismatch.

## Plan an upgrade

<div id="start-with-your-version-or-symptom"></div>

<div id="choose-an-upgrade-path-by-version-or-symptom"></div>

### Find instructions for your version or symptom

[Record the CLI and VS Code extension versions in use](#record-the-versions-in-use) before choosing a version-specific path. If you are investigating a symptom, use the matching link below.

- **On 0.8.0?** [Check rendering and repeated keys in 0.9.0](#upgrade-from-080-to-090).
- **On 0.7.1?** Start with [the upgrade to 0.8.0](#upgrade-from-071-to-080) and check each subsequent upgrade.
- **Seeing a `legacy list-based` warning?** [Convert the action to headings](#migrate-a-legacy-action).
- **CLI and VS Code disagree?** [Record the versions](#record-the-versions-in-use), then [resolve mixed versions](#recover-from-mixed-versions).
- **Upgrading from 0.9.6 to 0.10.0, or seeing an unspecified validation location?** [Review omitted locations](#validation-run-migration).
- **Values or request counts changed?** [Review data, decisions and initial requests](#migrate-screen-data-and-decisions).

For each path, [assess the impact](#assess-the-impact). Run `validate --fail-on-warnings` on the same source and compare the outputs before and after the upgrade.

## Check how changes affect existing files

<div id="validation-run-migration"></div>

### Review validations with no stated location

The published 0.9.6 release defaults field and cross-field checks to `client` when the source omits `run`. In 0.10.0, those same definitions have an unspecified location, shown as **Unspecified** in the **Rules** column of HTML exports. To preserve the intended client-side location, set `run: client` explicitly.

**Compare your installations.** Keep the unedited source and its dependencies together with the old HTML exported from that source.

1. Check `markvspec --version` with the CLI you actually used and with the one you plan to use. Different builds can report the same version. Record each source commit or the package and its integrity hash.
2. Use both CLIs to run `validate` with `--fail-on-warnings` on the same file. Run `export html` with each CLI in turn, writing to separate empty output folders. If a command fails, stop and check the source and CLI before comparing outputs.
3. Under **Validation**, compare the same check. Current exports show **Unspecified** in **Rules** when `run` is omitted. In older exports without a location label, check **Properties**. Record the `run` value or its absence, and use the recorded build identifiers to identify the exports. To determine when the design sends a request, follow the branches in **Action Details** that reach `request` or stop earlier. The `sent` case describes the outcome of dispatch.

**If the old CLI is unavailable**, validate and export the same source with the target CLI. Compare only what you can verify in both the saved HTML and the new export. Record that you did not repeat strict validation with the old CLI. If you cannot match an old export to that source, leave the cause of the difference open.

Review each validation and its action steps. Add `run: client` for a check intended to run in the browser or `run: server` for a server check. Leave the property out when the location is undecided.

<details>
<summary>Optional comparison with releases v0.9.6 and v0.10.0</summary>

Use Node.js 22 or later and npm. The commands below pin the published npm packages by version. Check that the first two commands report 0.9.6 and 0.10.0 in that order.

**Compare the same file.** Save the example below as `location-check.vspec.md` in a new, empty folder and run the commands there. The example uses a fictional request. Validation and HTML export work locally without sending it.

```markdown markvspec
---
id: SCR-LOCATION-CHECK
type: screen
title: Location check
locale: en
---

# SCR-LOCATION-CHECK Location check

## States

- idle*
- submitting

## Layout: desktop

### L-Main Main

- stack

#### Items

- E-Name
- E-Send

## Elements

### E-Name Input

- label: Name

### E-Send Button

- label: Send
- action: A-Send

## Actions

### A-Send Send

#### From
- idle

#### P1: Process Check name
- receive:
  - validation: V-Name.result
- case: invalid
  - stop
- case: valid
  - continue

#### P2: Process Send example
- request:
  - method: POST
  - path: /example
  - params:
    - name: E-Name.value
- case: sent
  - state: submitting

## Field Validations

### V-Name Require name

- target: E-Name
- constraints:
  - required:
    - message: Enter a name.
```

```bash
npx @markvspec/cli@0.9.6 --version &&
  npx @markvspec/cli@0.10.0 --version &&
  npx @markvspec/cli@0.9.6 validate location-check.vspec.md --fail-on-warnings &&
  npx @markvspec/cli@0.10.0 validate location-check.vspec.md --fail-on-warnings &&
  npx @markvspec/cli@0.9.6 export html location-check.vspec.md --out old &&
  npx @markvspec/cli@0.10.0 export html location-check.vspec.md --out new
```

If validation fails, check the diagnostics, source and CLI version before comparing output. Once both exports succeed, open `old/location-check.html` and `new/location-check.html`. Find **Require name** (`V-Name`) under **Validation**. Look for `run: client` in **Properties** in 0.9.6 and **Unspecified** in **Rules** in 0.10.0.

In **Action Details**, follow `A-Send`. An empty name takes P1’s `invalid` branch and stops. When the name passes the check, P1 continues to P2, which defines `POST /example`. Compare the stopping branch and the branch that reaches the request in both exports. The `run` property describes where to perform the check. Read `request` and the preceding branches to determine when the design calls for sending, and read `sent` as the outcome of dispatch. The comparison shows the design without running the check or contacting an endpoint.

</details>

<details>
<summary>For consumers of the public API and JSON</summary>

The public API type `ValidationRunKind` is `"client" | "server"`. When the source omits the location, `validationRun()` and `ValidationDomain.run()` return `undefined` and the validation properties in JSON omit the `run` key. Update consumer code that assumed a client-only value to handle the server and omitted cases.

</details>

See the [validation reference](../reference/validations.md#validation-run) for placement and supported values. To add a check order to the updated file, return to [showing the first error for each field after submission](validation.md#submitted-field-checks).

<div id="assess-the-impact"></div>

<div id="compare-compatibility-warnings-and-breaking-changes"></div>

### Classify changes in syntax, diagnostics and output

| Change | What to check on existing screens |
| --- | --- |
| Compatible | Supported syntax keeps its meaning, expected output, transitions and validation results. An optional property with unchanged defaults is one example. |
| New warning | An export may still succeed while CI using `--fail-on-warnings` fails. Check whether the affected line appears in the output. |
| Breaking | A new requirement or removed syntax rejects existing input, or accepted input changes the meaning of a state, process or display. |

Check the [release notes](https://github.com/wamukat/markvspec/releases) for each version
you cross. Look for affected versions, replacement syntax, migration examples and
any announced removal. Deprecation means avoiding a form in new work. A warning
describes a finding in a particular file and does not establish a removal date.
Check the target release's announcement and [grammar](../reference/grammar.md)
against its output. Some older forms are recognized only for diagnostics.
This guide sets no fixed grace period or future support guarantee.

Before announcing an upgrade to your team, verify that the replacement syntax
reproduces the intended result. Share affected lines and fixes while legacy
uses remain. Retire the old form in your project once the affected files pass
strict validation and output comparison and you have recorded a working
rollback version.

## Identify the versions in use

<div id="record-the-versions-in-use"></div>

### Check the CLI and VS Code versions

These commands assume `markvspec` runs your project's chosen [CLI](../reference/cli.md).

```bash
markvspec --version
code --list-extensions --show-versions
```

- **CLI** — Record the command and version locally and in CI. Pin the version
  during comparison so fetching `@latest` cannot change the baseline.
- **VS Code** — Find `wamukat.markvspec@version` in the list. For a remote
  workspace or another profile, check the enabled version in the Extensions
  view of the window you actually use.

If the release does not specify a compatible combination, check it with the example below and your own screens.

#### If you use the AI authoring skill

If only AI edits use legacy syntax, check which skill and bundled examples were loaded.
If `markvspec-authoring` has no independent version, record the source and commit SHA at installation. Run `git rev-parse HEAD` in the source checkout. Compare the installed `SKILL.md` and `references/` with `skills/markvspec-authoring/` at that commit. Treat an untraceable copy as unverified. Restore the previous skill version if you roll back.

## Fix syntax and tool version problems

### Migrate a legacy action

#### 1. Create a comparison screen

Save this complete migrated example as `review.vspec.md` in an empty working folder.

```markdown markvspec
---
id: SCR-REVIEW
type: screen
title: Review
locale: en
---

# SCR-REVIEW Review

## States

- idle*
- ready

## Layout: desktop

### L-Main Main

- stack

#### Items

- E-Prepare
- E-Result

## Elements

### E-Prepare Button

- label: Prepare
- action: A-Prepare
- visible when: idle

### E-Result Text

- value: Ready for review
- visible when: ready

## Actions

### A-Prepare Prepare

#### From
- idle

#### P1: Process Prepare review
- case: success
  - state: ready
```

#### 2. Reproduce the original diagnostics

Replace everything from `#### From` through the end of the file with these legacy lines.

```markdown markvspec-skip reason=noncanonical-example
- From
  - idle
- Process P1: Prepare review
  - case: success
    - state: ready
```

```bash
markvspec validate review.vspec.md
markvspec validate review.vspec.md --fail-on-warnings
```

Expect `legacy list-based From syntax` on line 43 and
`legacy list-based Process syntax` on line 45. With zero errors and two
warnings, ordinary validation exits with 0 and strict validation exits with 1.
A visible button alone cannot confirm that the starting state and process were read.

#### 3. Restore the headings and compare output

Change `- From` back to `#### From` and `- Process P1: Prepare review` to
`#### P1: Process Prepare review`. Move `- idle` and `- case: success` to the
left margin. Indent `- state: ready` two spaces under its case. Keep
`action: A-Prepare` on the button and preserve the process number.
See the [Actions guide](./actions.md) and the [syntax for From and Process](../reference/actions.md#blocks).

```bash
markvspec validate review.vspec.md --fail-on-warnings
markvspec export html review.vspec.md --out review-html
```

Expect zero errors, zero warnings and exit code 0 from strict validation.
Compare `MarkVSpec: Open Preview` in VS Code with `review-html/review.html`.

- **State Views** shows the Prepare button in the `idle` wireframe. Only
  “Ready for review” appears in the `ready` wireframe.
- **Action Details** shows `E-Prepare.click`, the starting state `idle`,
  process `P1` and case `success`. **State Transitions** shows `idle` to `ready`.

### Recover from mixed versions

1. Use the same saved file and dependencies. Record the first difference
   between CLI and preview. If only your real screen fails, compare its
   templates, partials and settings too.
2. Starting from a working combination, change one tool version at a time.
   Reload the window after switching the extension and export to a fresh
   folder.
3. If the mismatch persists, preserve your edits. Restore the last working
   CLI, extension and source together in a separate workspace.
   Repeat strict validation and visual comparison before resuming migration.
   Include an anonymous reproducer, versions, available SHAs, diagnostic lines and
   expected versus actual output when reporting the problem.

## Update screen data and request definitions

### Migrate screen data and decisions

Use the same version of the CLI and the VS Code extension. There is no legacy mode. Record the original inputs, rendered states and request counts for comparison.

#### 1. Trace displayed values

Keep `src: ${view.response.name}` if it describes an external expression. For screen data, declare `profile: object` under [Action Data](../reference/actions.md#action-data) in `#### Data`, with source, scope and a `name: string` field. For shared declarations move the list to `## Screen Data` and remove the original.

[Decisions](../../../examples/showcase/decisions.html) reads `value: ${model.profile.name}` and `label: ${model.profile.caption}` independently. Keep `kind: i18n` for translated labels. Omit `source` when the origin is clear. Specify masking, concatenation and code conversions at the supplier. Save edits through an Action. Declare display choices like `${view.selectedTab}` in View Context.

#### 2. Extract shared decisions from prose

Keep the explanation “show login instructions for a number without email.” In [Receipt](../../../examples/showcase/receipt.html), Inputs gives `number: ${model.receipt.number}` a local name. [Named results](../reference/rules.md#named-decisions) use `from: ${input.number} != null AND NOT (${model.receipt.mail} OR ${model.receipt.social})` and map true and false to login and email. Read `text: ${rule.notice}`. Prose and unavailable inputs remain unevaluated. Samples provide no evidence. An explicit null number requires no email fields.

Keep the [enrollment](../../../examples/showcase/enroll.html) draft separate from a rejected [review](../../../examples/showcase/review.html) attempt. Save completion only on success. Consume it once, then redisplay without resubmission.

#### 3. Separate the initial GET from later requests

In [Catalog](../../../examples/showcase/catalog.html), remove the redundant request to the current URL together with its sent case and stale receive.

Entry Points GET route accepts keys and stores explicit targets. Authenticate in the server step of `page.load`. Only the allowed case links to `after initial display: A-Content`. Retain the later request, matching receive and display. A child `partial.render` must not repeat the parent fetch. Expect zero additional requests on denial and one on a new authorized navigation.

After display, `A-Filter` sends the selected status and page 1 to /panel. `A-Page` sends the accepted status and destination page. Keep the current search until the response succeeds. The original `${entry.restoreInput}` expires after the [initial response](../reference/actions.md#initial-response-boundary) even through input or rule aliases.

Split “default if empty” into `on missing` for absent keys and `on blank` for whitespace. Compare `trim: true` using Unicode White_Space against older ASCII trimming with NBSP and ideographic spaces.

Validate digits and range, convert to integer, use `0: 1` in `replace` for an exact same-type match and check final bounds. Decide separately whether zero is an error.

Use `send when` to omit only null status and preserve strings 0 and 1. Check the [Catalog input and request](./screen-data.md#follow-a-value-into-a-request) with both allowed and denied branches. Inspect `A-Receive` for success and failure, then verify that filtering resets the page and paging keeps the accepted filter.

#### 4. Compare outputs

This last check covers Receipt only. Save the four files from the [receipt example](../reference/cli.md#evaluate-the-instructions-on-a-receipt) in a `receipt` folder. Keep these separate from the earlier screen with the same name. From your working folder, run the commands with the CLI version used in the example. PDF export requires a [supported browser](../reference/configuration.md#pdf-export-environment).

```sh
npx @markvspec/cli@0.9.0 validate "receipt/*.vspec.md" --fail-on-warnings
npx @markvspec/cli@0.9.0 export project-summary receipt --out reports --fail-on-warnings
npx @markvspec/cli@0.9.0 export html receipt/receipt.vspec.md --out reports
npx @markvspec/cli@0.9.0 export pdf receipt/receipt.vspec.md --out reports
npx @markvspec/cli@0.9.0 evaluate receipt/receipt.vspec.md receipt/receipt-email.json
```

The input file `receipt-email.json` contains the following data.

```json
{"transferCase":"A-Go.P1.first","handoffs":{"SCR-REVIEW.A-Go.P1.accepted.completion":{"number":null,"failed":true}}}
```

Check Diagnostics. Expect email in display, true for showError and empty handoffs after consumption. In the extension preview, HTML and PDF without a snapshot, check consume in Transfers, unknown reasons in Display references and the `ready` state in State Views. Only trace ancestor conditions if the containing layouts actually declare them. A missing condition and an unevaluated expression mean different things. Verify external contracts and live traffic separately.

If identical inputs give different results, check the fields and exit status against the [CLI evaluation example](../reference/cli.md#evaluation).

#### Verify conditional parameters on repeated rows

Use [Preferences](../../../examples/showcase/preferences.html) for this check. Compare the submission parameters for a checked and an unchecked row. Verify that both retain their IDs and indexes.

## Reproduce changes between specific releases

Use the examples here when the version you are upgrading from matches one of these release steps. For a difference in your own files, use the matching task in the [version and symptom list](#find-instructions-for-your-version-or-symptom).

### Upgrade from 0.7.1 to 0.8.0

Save the original documents and exports. Run `markvspec validate "**/*.vspec.md" --fail-on-warnings` over the same files before and after updating. Review new diagnostics in this order.

- If a primary GET appears alongside server processing, [trace the initial GET and later requests](#3-separate-the-initial-get-from-later-requests) before keeping a second request.
- Nest at most one `send when` under each request parameter. Move incoming checks to Entry Points and Validations.
- Match partial state names to their parent mappings. Revalidate shared files and compare rendered states and request counts.

<div id="upgrade-from-080-to-090"></div>

### Compare one screen when upgrading from 0.8.0 to 0.9.0

Before upgrading, [record the installed CLI and extension versions](#record-the-versions-in-use) and the working versions you would restore. Save a copy of the source and its dependencies. In a separate folder with Node.js 22 and npm, save the [Login source](../../../examples/editor/login-basic.html) as `login.vspec.md`. For a historical comparison use the same file in both runs.

```bash
npx @markvspec/cli@0.8.0 validate login.vspec.md --fail-on-warnings
npx @markvspec/cli@0.9.0 validate login.vspec.md --fail-on-warnings
```

Record differences before editing. For each version, replace `validate login.vspec.md --fail-on-warnings` with `export html login.vspec.md --out old` or `export html login.vspec.md --out new` respectively. Repeat with `pdf` in place of `html` if you have a [supported browser](../reference/configuration.md#pdf-export-environment). Resolve unexpected diagnostics or [restore your working versions](#recover-from-mixed-versions) before distributing anything.

Update the CLI and VS Code extension together. Export a screen such as Login again and review the state comparison, transition diagram and PDF page breaks in 0.9.0.

Revalidate [nested request keys](../reference/actions.md#nested-request-keys) such as `questions[].options[].id` in `request.params`. Validation distinguishes parent and child rows and checks the full source path. During [CLI evaluation](../reference/cli.md#evaluation), `evaluate` expands only one level. Active nested parameters report `blocked` and the request has `ready: false`.

### Check Login state views when upgrading to 0.9.3

In 0.9.3, compare `idle` and `authenticating` under [State Views](../reference/output.md#transitions) in the same viewport.
