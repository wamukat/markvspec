# External Inputs And Configuration

<!-- markvspec-coverage:reference.page.configuration -->

To switch between `classic` and `handoff`, choose the format for HTML or PDF in [VS Code settings](#vs-code-extension-settings) or with [CLI options](#cli-options). Older versions such as 0.9.2 only offer the default (`classic`).

Message dictionaries apply to preview and classic output. Handoff skips automatic dictionary lookup and rejects an explicit CLI `--messages` option.

- **One document.** Set the locale or dictionary in [front matter](#front-matter). List related screens in a [project file](#project-files).
- **One export.** The [CLI option](#cli-options) `--messages` takes precedence over the document’s `messages` field and nearby default files.
- **One environment.** Check [VS Code](#vs-code-extension-settings) and the [PDF environment](#pdf-export-environment) when output differs between machines.

**Values passed to a screen in a URL**　To read `?page=3` from a URL and keep the page number for later actions, see [Screen Data](../guide/screen-data.md) for where to store the value and how long it remains available.

## Input Summary

| Input | Where It Is Written | Used By |
| --- | --- | --- |
| Screen document metadata | YAML Front Matter in `.vspec.md` | Parser, preview, export |
| Project file | `.vspec.project.md` | Project preview, project HTML/PDF export, `export document-list` |
| Renderer messages | CLI `--messages`, Front Matter `messages`, or nearby `markvspec.messages.*` files | Classic HTML/PDF export, VS Code preview labels |
| CLI options | Command line flags such as `--out`, `--messages`, and `--fail-on-warnings` | CLI validation and export |
| VS Code commands | Command Palette commands contributed by the extension | VS Code preview, format, export, refresh |
| PDF browser | Installed Chrome-compatible browser | PDF export |

## Front Matter

<!-- markvspec-coverage:external-input.front-matter-fields -->

YAML Front Matter is the document-level input for a `.vspec.md` file. Common
fields include `id`, `type`, `title`, `route`, and `locale`.

Keep element properties, action behavior, layout items, rules, and validation
details in the Markdown body. Front Matter is only for document-level metadata
and file-level references.

See [File Format](file-format.md) for the current Front Matter fields and source
shape.

<div id="project-files"></div>

## Choose screens and templates for the project index

<!-- markvspec-coverage:external-input.project-file-fields -->

A `.vspec.project.md` file lists related screen and template files. Project
preview uses it to show project overview, notes, screen lists, template lists,
transitions, and diagnostics. The CLI `export document-list` command also uses a
project file as its single input.

Project files do not scan arbitrary directories. List the files that belong to
the project.

See [File Format](file-format.md#project-files) and [CLI](cli.md#export-document-list) for project file examples
and export behavior.

## Renderer Message Files

<!-- markvspec-coverage:external-input.renderer-message-resolution -->

Save [Hello Screen](../start/index.md#hello-source) as `hello.vspec.md` in a new folder. Run the commands below from that folder. To change the wireframe heading to “Canvas”, save the following as `labels.yml` beside the screen. Button labels still come from the screen source.

```yaml
messages:
  wireframe: Canvas
```

```bash
npx @markvspec/cli@latest export html hello.vspec.md --out out --messages labels.yml
```

Check that the terminal prints a `messages:` path ending in `labels.yml`. Open `out/hello.html` and find “Canvas”. If it is missing, check the dictionary paths in the following order.

1. CLI `--messages <path>`. Relative paths start at the working directory.
2. [Front Matter](file-format.md#front-matter) `messages: ./file.yml`. Use a relative path inside the source directory. The CLI warns and drops absolute paths and paths outside this directory, so it can still discover a default file.
3. Search from the source directory upwards and use the first file found. In each directory try `markvspec.messages.<locale>.yml`, then the same name with `.yaml` and `.json`, followed by `markvspec.messages.yml`, `.yaml` and `.json`. A nearby generic file wins over a locale-specific file in a parent directory.

For single-screen CLI HTML export the search stops at the working directory, or stays in the source directory if the file is outside that tree. CLI project HTML and all CLI PDF exports search only the input file’s directory. Inside a workspace, VS Code preview and classic HTML and PDF search up to the workspace root. For example, place `markvspec.messages.yml` one level above `screens/hello.vspec.md`. Open that parent folder in VS Code and run the CLI there. The extension and CLI single-screen HTML can find it, but CLI PDF cannot. Move it next to the screen or pass `--messages` to use it for both CLI exports.

### Choose a dictionary for one screen or a folder

Try a Japanese screen with an English wireframe heading. These steps use classic HTML. Keep the original folder open and change the output directory each time.

1. In **hello.vspec.md**, change `locale: en` to `locale: ja-JP` in front matter. This change persists after export. The `--messages` flag affects just one command.
2. In **labels.yml**, add `locale: ja` above `messages:` at the same indentation. Keep `wireframe: Canvas` nested under `messages:`. The file lookup uses `ja` for locales starting with `ja` and `en` otherwise.
3. To apply this dictionary to one screen, add `messages: ./labels.yml` directly below `locale: ja-JP` in **hello.vspec.md**. Run `npx @markvspec/cli@latest export html hello.vspec.md --out fixed`. The terminal should show `labels.yml` on the `messages:` line. VS Code preview also prefers the screen’s setting over automatic lookup.
4. To share the dictionary, copy **labels.yml** to **markvspec.messages.ja.yml** beside the screen. Remove `messages: ./labels.yml` from the screen, leaving both locale settings in place. Run the first command below. The path should now end in `markvspec.messages.ja.yml` and `shared/hello.html` should show Canvas.

```bash
npx @markvspec/cli@latest export html hello.vspec.md --out shared
npx @markvspec/cli@latest export html hello.vspec.md --out broken --messages missing.yml
```

The second command deliberately selects a missing file. Check for `warning:` mentioning `missing.yml`. No `messages:` line appears because no dictionary was loaded. The CLI skips the shared candidate and uses the built-in Japanese heading `ワイヤーフレーム` in `broken/hello.html`. Check warnings even if the exit code is 0.

Remove `--messages missing.yml` and export again to a fresh folder. The shared path and Canvas should return. Move `markvspec.messages.ja.yml` outside the folder and repeat. With no remaining candidate, expect the Japanese heading and neither a warning nor a `messages:` line. In contrast, an unknown dictionary key produces a warning **and** a selected path because valid entries still apply.

To restore the original screen, revert its `locale` to `en` (or remove the line if originally absent), remove any added `messages` setting and omit `--messages`.

### Find a heading key

Under `messages:`, spell each key exactly. Edit button captions and input error text in the specification itself.

| Heading | Dictionary key |
| --- | --- |
| Basic Info | `basicInfo` |
| State Views | `stateViews` |
| Wireframe | `wireframe` |
| Action Details | `actionDetails` |
| Field Validations | `fieldValidations` |
| Cross-field Validations | `crossFieldValidations` |
| Business Rules | `businessRules` |
| Diagnostics | `diagnostics` |

Existing dictionaries can still contain `clientFieldValidations` and `clientCrossFieldValidations`. To override the current headings, rename those keys to `fieldValidations` and `crossFieldValidations`, respectively.

Change the check location labels with `validationRunClient`, `validationRunServer` and `validationRunUnspecified`. A process uses `fieldValidationSequence` for the heading, `fieldValidationSequenceNote` for the explanation of where each field stops, and `fieldValidationCandidateCodes` for possible error codes. In validation details, `fieldValidationReferences` labels the references back to the process and `fieldValidationReferenceOrder` labels the position in the field. Keep the `{order}` placeholder when overriding the position label.

### Troubleshoot partial overrides

| Check the [CLI output](cli.md#renderer-messages) | Result |
| --- | --- |
| No default file found | Built-in labels without a warning |
| Selected file unreadable, syntax invalid or `messages` is not an object | Warn and use built-in labels. No further file is tried |
| File `locale` differs from the document | Warn and apply valid overrides |
| Unknown keys or non-string values | Warn and ignore only the affected entries. With `action: 42` and `wireframe: Canvas`, the heading still reads “Canvas” |

<details>
<summary>Supported message keys in alphabetical order</summary>

- **A**　`action`, `actionDetails`, `actionTransitions`, `actionable`, `actions`, `all`, `always`, `any`, `author`, `autoUpdate`, `autoUpdatePreview`, `availability`
- **B**　`basicInfo`, `businessRule`, `businessRules`
- **C**　`case`, `check`, `clientCrossFieldValidations`, `clientFieldValidations`, `columns`, `comparisonGuide`, `comparisonOpen`, `comparisonSelected`, `condition`, `conditionAnd`, `conditionDisabledShort`, `conditionEnabledShort`, `conditionHiddenShort`, `conditionNot`, `conditionNotEvaluated`, `conditionOr`, `conditionVisibleShort`, `conditionWhenShort`, `conditions`, `constraints`, `content`, `contents`, `contentsEmpty`, `contentsError`, `contentsLoading`, `controlledActiveInThisState`, `controlledBy`, `controlledContent`, `controlledInactiveInThisState`, `crossFieldValidations`
- **D**　`date`, `default`, `defaultValue`, `definitionContent`, `definitionDefinitions`, `description`, `diagnostics`, `disabledWhen`, `display`, `displayCondition`, `displayContentSpec`, `displayLayoutOnlyChanged`, `displayLocation`, `displayReceives`, `displaySource`, `displayUpdates`, `displayValue`, `displayedAt`, `displayedMessages`
- **E**　`element`, `elementSummary`, `elements`, `embeddedPreview`, `enabledWhen`, `error`, `errorCode`, `errorCodes`
- **F**　`feedback`, `field`, `fields`, `fieldValidationCandidateCodes`, `fieldValidationReferenceOrder`, `fieldValidationReferences`, `fieldValidations`, `fieldValidationSequence`, `fieldValidationSequenceNote`, `formControls`, `formGroups`, `format`, `fragmentContent`, `freeFormSections`, `from`
- **H**　`hideContents`, `history`
- **I**　`id`, `initial`, `initialValueSource`, `input`, `inputFormSpec`, `inputRequired`, `inputSpec`, `inputs`, `items`
- **K**　`kind`
- **L**　`label`, `labelSrc`, `layout`, `layouts`, `level`, `line`, `loaded`, `locale`
- **M**　`marker`, `markerVisibility`, `markers`, `mermaidHideSource`, `mermaidRenderFailed`, `mermaidRendering`, `mermaidShowSource`, `mermaidUnavailable`, `message`, `missing`, `model`
- **N**　`name`, `navigation`, `noVisibleElements`, `none`, `notPlacedInCurrentLayout`, `notes`
- **O**　`object`, `options`, `other`, `otherMetadata`, `outcome`, `overview`, `owner`
- **P**　`parameters`, `params`, `partial`, `partialReferences`, `partialUpdates`, `path`, `preview`, `previewUpdate`, `process`, `processContent`, `processContinue`, `processDescription`, `processDisplay`, `processEffect`, `processElement`, `processFragment`, `processGroup`, `processMessage`, `processModalOverlay`, `processMode`, `processNavigateTo`, `processOverlay`, `processParallelGroup`, `processReceive`, `processRequest`, `processResponse`, `processServer`, `processSetState`, `processSkipWhen`, `processStop`, `processToastOverlay`, `processUpdate`, `processWhen`, `project`, `projectNotes`, `projectOverview`, `projectTransitionDiagram`, `projectTransitions`, `properties`, `purpose`
- **R**　`readonly`, `references`, `refresh`, `refreshPreview`, `repeated`, `repeatedGuide`, `request`, `required`, `requiredNo`, `requiredYes`, `responses`, `result`, `rootLayouts`, `route`, `routeParameters`, `rows`, `rule`, `ruleText`, `rules`, `run`
- **S**　`sample`, `scenarioSampleRowsUnit`, `scenarioSamples`, `scope`, `screen`, `screenTransitions`, `screens`, `setting`, `settingItems`, `settings`, `severity`, `showContents`, `showRepeatedContent`, `sideEffects`, `slot`, `slots`, `sourceJumpHint`, `sourceJumpUnavailable`, `src`, `state`, `stateChanges`, `stateComparison`, `stateFlow`, `stateTransitionAxisDescription`, `stateTransitionNotes`, `stateTransitionTableReference`, `stateViews`, `states`, `status`, `statusIdMismatch`, `statusWrongType`, `submit`, `systemEvents`
- **T**　`target`, `targetType`, `template`, `templateReference`, `templates`, `textValue`, `title`, `to`, `toggleContents`, `toggleMarker`, `tone`, `transitions`, `trigger`, `triggeredActions`, `triggeredBy`, `type`
- **U**　`update`, `url`
- **V**　`validation`, `validationRules`, `validationRunClient`, `validationRunServer`, `validationRunUnspecified`, `value`, `valueModel`, `version`, `view`, `viewContext`, `viewContexts`, `viewContextSamples`, `viewport`, `visibleWhen`
- **W**　`when`, `wireframe`

</details>

These retired keys are silently ignored. `pdfExportNotes`, `printNoteBrowser`, `printNoteMermaid`, `printNoteTables`.

## CLI Options

<!-- markvspec-coverage:external-input.cli-options -->

See [CLI inputs and outputs](cli.md#inputs-and-outputs) for file expansion. `export document-list` takes exactly one project index.

| Option | Meaning |
| --- | --- |
| `--out <dir>` / `-o <dir>` | Required output directory for every export. |
| `--format classic` or `--format handoff` | Choose the format for this HTML/PDF export. Omit if missing from CLI usage. |
| `--messages <path>` | Explicit dictionary for classic HTML/PDF. Check [precedence and relative paths](#renderer-message-files). |
| `--fail-on-warnings` | Make `validate` and `export project-summary` fail on warnings as well as errors. |
| `--version` / `-v` | Print the installed CLI version. |

See [CLI](cli.md) for command syntax and inputs.

## VS Code Extension Settings

<!-- markvspec-coverage:external-input.vscode-commands -->
<!-- markvspec-coverage:external-input.vscode-settings -->

Search VS Code Settings for `markvspec.exportFormat`. If it is absent after installing the extension, use classic output without adding a setting.

Select `handoff` to create a screen specification or return to `classic` for the default. A workspace setting takes precedence over a user setting. Run [Export Static HTML or Export PDF](vscode.md#project-outputs) again. The preview and CLI do not change.

## PDF Export Environment

PDF export needs a Chrome-compatible browser. The CLI and extension look for
Chrome, Edge, Brave, or Chromium depending on the operating system. This is an
environment dependency. If discovery fails, set `MARKVSPEC_PDF_BROWSER` to the absolute browser executable path and restart VS Code or run the CLI in that environment. Unset it to restore automatic discovery. See [PDF preparation](../recipes/pdf-export.md).

If PDF export fails, export HTML first and inspect the generated HTML before
debugging browser-specific page breaks, fonts, or print behavior.

## Notes

- MarkVSpec does not require JSON as an authoring configuration format.
- Source files are still the canonical input. External inputs should not replace
  screen structure, action behavior, or validation rules in the Markdown body.
- Keep implementation framework settings outside MarkVSpec source unless the
  document is explicitly describing an implementation mapping.

## Related Pages

- [File Format](file-format.md)
- [CLI](cli.md)
- [Preview](../start/preview.md)
- [Limitations](limitations.md)
