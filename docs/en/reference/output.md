# Reading HTML and PDF output

<!-- markvspec-coverage:reference.page.output -->

If your HTML or PDF has a section called **2　Views and controls** (**2　状態と操作**), [trace a failure in the handoff](../recipes/pdf-export.md#trace-a-failure-in-a-handoff-you-received). In Form Submit Flow, look for **Branch** (処理分岐) above the duplicate email example. If you see **State Views** (状態ビュー), follow the classic instructions on this page.

Use the [transition table](#transitions) to find the state after a login request and [state views](#views) to locate an input error. The [Login example](../../../examples/showcase/login-basic.html) shows how the preview and both outputs differ.

<div id="contents"></div>

## Document order

1. The screen overview and basic information come first, followed by revision history and the table of contents. The history table lists each version in `## History`. It is omitted if there are no entries. See [History](history.md) for the date selection rules for basic information and document lists.
2. State definitions precede the [diagram and transition tables](#transitions). Look for data definitions and display samples before the [state views](#views) when supplied.
3. Action details, [form groups](#inputs), [validations, business rules and error codes](#rules) follow the state views. The tables reflect the corresponding declarations. For example, without validations or section prose, CLI static HTML omits the validation section and PDF shows “None.” under Validations. Custom notes appear when supplied.

A [project](../guide/project-documents.md) PDF starts with the overview, notes, lists and screen transitions. Each screen starts on a new page in declaration order. Diagnostics come last. CLI HTML also includes the loaded screens. VS Code Static HTML for a project shows the overview, notes, lists, transition diagram and table.

<div id="diagnostics"></div>

## Reading diagnostics

CLI HTML ends with a diagnostics table only when there are findings. Read the **severity, location and message** in each row. A line number alone points into the input. For `partials/banner.vspec.md:12`, resolve the path relative to the input directory and open line 12 of the referenced file. If the line number is absent, use the path or message to locate the issue.

| Severity | Exit status for [CLI validation](cli.md#validate) and export |
| --- | --- |
| `error` | 1 even if the file was generated |
| `warning` | Warnings alone normally return 0. With `--fail-on-warnings`, `validate` and `export project-summary` return 1 for warnings |
| `info` | Information alone returns 0 even with that flag |

<div id="state-comparison-diagram-and-transitions"></div>

<div id="transitions"></div>

## State changes and transitions

In **State Views → mobile**, compare `idle` with `authenticating`. The form becomes disabled and the progress indicator appears. To trace the change, return to the transition diagram and table.

- Find the arrow from `idle` to `authenticating` in the diagram.
- In the preview and PDF matrix, the row is the source and the column is the destination. The cell identifies action `A1` and case `sent`.
- In PDF and CLI static HTML, match the same source, destination, case and action in one transition detail row. Use this table even if the diagram fails to render.

The [action example](../guide/actions.md) separates dispatch from response handling. The `sent` case records dispatch. For navigation to another screen on successful authentication, read the response action details.

<details>
<summary>Zoom in on the transition diagram in VS Code</summary>

Use **+** or **−** to zoom from 25% to 400%. Scroll horizontally to see the edges at higher zoom levels. **Fit width** returns the diagram to 100% of the pane width. In Login, find `A1` and `sent` where the `idle` row meets the `authenticating` column.

</details>

![A1 Submit login and sent in the top right cell](../../assets/walkthrough/login-matrix.png)

**CLI static HTML and PDF** — The same row appears below, first in HTML and then in PDF. Read across for source, destination, case and action.

![HTML transition row for idle, authenticating, sent and A1](../../assets/walkthrough/login-html-case.png)

![Matching row under State Transitions · Case in PDF](../../assets/walkthrough/login-pdf-case.png)

<div id="views"></div>

## State views and scenarios

In the file you received, find **mobile → idle → idle-validation-error**. For missing input, the message area is `L-MessageArea` and the element it displays is `E-ValidationMessage`.

**Preview and PDF** — Both show “Enter both email and password.” above the email field.

![Missing input message in preview](../../assets/walkthrough/login-preview-error.png) ![Missing input message in PDF](../../assets/walkthrough/login-pdf-error.png)

**CLI static HTML** — The wireframe also shows “Enter both email and password.” above the email field at L3. Find the target and element under **Action Details → A-SubmitLogin → P1 → invalid**, then read the text for `E-ValidationMessage` in **Display Content Spec**.

![The invalid case targets L-MessageArea with E-ValidationMessage](../../assets/walkthrough/login-html-action.png)

In both `mobile` and `desktop`, the plain `idle` view has no error. Keep the state at `idle` and compare these scenarios above Email in the HTML or PDF you received.

| Scenario | Case in Action Details | Message in L3 |
| --- | --- | --- |
| `idle-validation-error` | `A1.P1.invalid` | Enter both email and password. |
| `idle-request-error` | `A1.P2.send-failed` | The login request could not be sent. |
| `idle-auth-error` | `A2.P1.failure` (401) | The email address or password is incorrect. |
| `idle-service-error` | `A2.P1.unavailable` (5xx or timeout) | Sign-in is temporarily unavailable. Please try again. |

![Static HTML for idle-auth-error shows banner 9 in L3 above Email](../../assets/walkthrough/login-html-auth.png)

For the 401 response, match marker `9` to `E-AuthErrorBanner` in **Display Content Spec**. In older CLI 0.9.0 HTML, an error view may show only the “Message area” frame. Check the target in **Action Details** and the text in **Display Content Spec**.

When conditions remain unevaluated, the wireframe alone cannot establish runtime visibility or availability.

<details>
<summary>For authors comparing the VS Code preview with an export or regenerating HTML</summary>

In VS Code, use **Show repeated content** to reveal repeated markers. To update a 0.9.0 HTML file, regenerate it with CLI 0.9.5.

Match the viewport, state, scenario and sample values across preview and export. Keep the state at `idle` and compare the messages above Email for the scenarios in the table across the preview, static HTML and PDF. Start with `idle` in `mobile` and change only the [scenario](../guide/scenarios.md) to `idle-validation-error`. In VS Code preview and PDF, check the wireframe and display updates for `E-ValidationMessage` in `L-MessageArea`. To compare layouts, keep the state and scenario and switch to `desktop`.

For unexpected results, check the visibility and disabled conditions on the [element](elements.md#display-references) and its parent layouts, then the values in [View Context Samples](sections.md#view-context-samples) and [Preview Scenarios](sections.md#preview-scenarios).

</details>

<div id="inputs"></div>

## Form groups and input specifications

In [Form Groups](sections.md#form-groups), `F1` (`F-LoginForm`) lists email, password and the remember-device checkbox, plus submit action `A1`. In the state view’s input table, find marker `5` for `E-PasswordInput`. Check its type, required flag, value, source, spec (`type: password`) and condition. The PDF Properties table maps markers to IDs and lists attributes without dedicated columns.

[Validation](validations.md) `V1` targets the whole group but checks only inputs `3` and `5`. In **Input Form Spec**, Email and Password show **yes** under **Required** and Remember this device shows **no**. The flag comes from each input’s `required` setting. Check the validation separately to see which fields it checks together.

<div id="rules"></div>

## Validations, business rules and error codes

- For declared [validations](validations.md), compare the target, inputs, check, condition and message.
  In CLI static HTML, open **Validation** and find the row by its **Marker/ID**. In **Rules**, find the matching constraint and read its message and any error code. Check **Properties** for the target, condition, check and references.
  In a classic PDF, open **Validations → Field Validations**. The validation's own message appears on the validation row and each constraint's message appears on its constraint row. Follow the action details to find the display target.
- Follow the rule ID to the decision in [Business Rules](rules.md). If a rule declares both `messages` and `message`, preview and PDF show the effective `messages` value in the Message column and the original singular `message` entry in the rule text.
- For declared [Error Codes](sections.md#error-codes), check the matching code’s business rule, display target, message and display method. The [diagnostics table](#diagnostics) covers issues with the source itself.

<div id="print"></div>

## PDF links, images and page breaks

- Relative Markdown links print as labels and original paths. They are plain text to avoid opening files relative to a temporary or output directory. Internal links and HTTPS URLs remain clickable. Wireframe links also leave relative paths and screen IDs in the specification table without opening them as files.
- Keep images beside the source file. Unavailable images appear as alternative text and a path.
- The print layout uses A4 landscape, with page breaks before history and after the table of contents. It tries to keep table rows and wireframes together, but content taller than a page can split. Check the right edge of tables and both sides of page breaks before distribution.

[Get started with export](../start/export.md) · [Compare HTML and PDF from the same source](../recipes/pdf-export.md)
