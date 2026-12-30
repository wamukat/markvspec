# Concepts

<div id="give-ai-a-precise-specification-and-see-the-screen-yourself"></div>

<div id="agree-on-a-screen-by-previewing-its-specification"></div>

## Why write screen specifications in plain text?

An image shows where a button sits. Rename that button and you have to edit the image, then compare two versions to find what changed. The image alone may leave you guessing which action triggered a message, under what conditions and where it should appear.

With MarkVSpec, you describe the layout and the outcome of each action in **one Markdown file per screen**. Because Markdown is plain text, you can compare the changed lines. Linking actions to conditions and display targets lets you tell whether an edit changed just the wording or also changed the behavior.

If you are writing your first specification, [try the registration screen exercise in your browser](../guide/index.md#workshop). If your server checks several fields, [trace the order and placement of errors after submission](../guide/validation.md#submitted-field-checks) in the password change example.

If a check’s location changed to **Unspecified** after an upgrade, [review validations that omit `run`](../guide/migration.md#validation-run-migration).

## How a screen specification describes behavior

### Preview the screen from the same specification

If a subscription fails, will someone notice a message below the Submit button? You can view the fixed output for `idle-submit-error` under **State Views** in the [Form Submit Flow browser example](../../../examples/showcase/form-submit-flow.html). To see your own edits in the preview, work from the source. Open the specification alongside its preview in VS Code so your team can check the placement together before building the screen.

![In VS Code, the message defined for E-SubmitError on the left appears in a red banner below Submit on the right](../../assets/vscode-previews/form-submit-flow-vscode-preview.png)

On the left, find “Request could not be submitted.” under `E-SubmitError`. On the right, the same words appear below **Submit**. Edit the message and the preview updates. You can review the change without redrawing a separate mockup.

<div id="text-first-not-visual-first"></div>

<div id="ai-friendly-and-git-friendly"></div>

<div id="screen-first-authoring"></div>

<div id="why-one-file-per-screen"></div>

### Specify which action matters most

Imagine a form with Submit and Back buttons. If the specification says “Make Submit blue,” a designer working with another palette has to guess which button should stand out.

Use `variant: primary` to identify Submit as the main action. A button’s `variant` expresses priority, while its `tone` conveys meaning such as warning or danger. The design can change colors and spacing while preserving those decisions.

<div id="why-use-markdown-headings-and-lists"></div>

### Connect each condition to its result

Markdown headings give fields and actions IDs. Bullets connect each condition to a message and its destination. Follow the IDs to see which part of the screen an action affects. Explicit conditions and destinations also leave less room for interpretation if you share the specification with an AI assistant.

Keep a screen’s fields, states, actions and outcomes together in a `.vspec.md` file. Explain decisions in prose. A shared frame can live in a separate [template](../guide/templates.md) (`type: template`), and a region that updates independently can use a [partial](../guide/partial-updates.md) (`type: partial`).

<div id="where-should-the-error-appear"></div>

#### Example: Compare a missing email with a failed request

A person who skipped a field needs to correct it. Someone who filled in every field but could not send the request needs a different explanation. Compare the two views to decide where each message belongs.

In the [browser example](../../../examples/showcase/form-submit-flow.html), find `idle-submit-error` in **State Views**. The wireframe shows “Request could not be submitted.” below **Submit**. Match it to `E-SubmitError` in **Display Content Spec** below the wireframe.

To compare scenarios in VS Code, save the [Form Submit Flow specification](https://github.com/wamukat/markvspec/blob/main/examples/03-actions/form-submit-flow.vspec.md) and open it in VS Code with the [MarkVSpec extension](../start/index.md) installed. Run `MarkVSpec: Open Preview`. Under **State Views**, choose **desktop** and compare two scenarios for the same `idle` state.

| What happened | Scenario | What to check |
| --- | --- | --- |
| The email field was empty | `idle-validation-error` | The email field prompts for input and submission stops. |
| The fields were valid but the request could not be sent | `idle-submit-error` | `E-SubmitError` appears in `L-MessageArea` below the form. |

What happens while the request is in progress? Switch to `submitting`. The entire form is disabled. Your team can decide which controls to disable to prevent duplicate submissions before anyone builds the form. The preview shows the specified outcomes without sending a real request.

<div id="review-a-button-change"></div>

<div id="ask-an-ai-assistant-for-a-change-and-check-the-result"></div>

<div id="check-what-changed-and-what-stayed-the-same"></div>

### Distinguish wording changes from behavior changes

Suppose you change the label on `E-SubmitButton` from “Submit” to “Subscribe” and want to keep the action and error locations intact. Here is the Git diff.

```diff
-- label: Submit
+- label: Subscribe
```

Check the specification for `action: A-SubmitRequest` and the preview for the failure message below **Subscribe**. The label alone cannot tell you whether the button still triggers the same action.

<div id="semantic-ui-specs"></div>

<div id="what-markvspec-is-not"></div>

<div id="when-to-use-it"></div>

## How to evaluate MarkVSpec with your team

<div id="agree-on-what-to-build"></div>

Product owners, designers and developers can agree on the screen’s contents and behavior before implementation. Use a design tool for precise colors and spacing. Leave CSS, component boundaries, API and database schemas, and network requests to the implementation team. See [preview and evaluation limits](../reference/limitations.md).

<div id="try-the-example-first"></div>

### 1. Try the example in your browser

[Change the button on a sample screen](../guide/index.md#workshop) in your browser. Then compare the [source structure](../guide/document-structure.md) with the drawing and [trace a click to its result](../guide/actions.md). To work locally, [create a screen in VS Code](../start/index.md).

<div id="use-and-redistribution"></div>

### 2. Check what you can share

MarkVSpec and the accompanying documentation use the [MIT license](https://github.com/wamukat/MarkVSpec/blob/v0.9.5/LICENSE). Keep the copyright and permission notices with copies or substantial portions. No AI account is required. Try public examples before opening project files. Check which files your editor extensions or AI tools can read and send before sharing a specification.

<div id="try-one-change-with-your-team"></div>

### 3. Review one change with a teammate

Choose a change such as showing a duplicate email warning under the address field. Ask one person to edit the specification and another to read the exported result independently. Compare the message, its position and whether the user can retry. Resolve disagreements in the source and regenerate the export before deciding whether to use the format for more screens.

## Read Next

- [Start](../start/)
- [Guide: Document Structure](../guide/document-structure.md)
- [Guide: Markdown Model](../guide/markdown-model.md)
- [Guide: Actions](../guide/actions.md)
- [Reference](../reference/)
- [Examples](../../../examples/)
