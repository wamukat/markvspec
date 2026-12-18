# Concepts

## Give AI a precise specification and see the screen yourself

A subscription form fails to submit. Should someone who left the email field blank see the same message, in the same place, as someone whose request never reached the server?

With MarkVSpec, you describe the layout and the outcome of each action in **one Markdown file per screen**. Give that specification to an AI assistant to explain what should appear and when. Read the same file alongside a live preview in VS Code to check the result yourself.

![In VS Code, the message defined for E-SubmitError on the left appears in a red banner below Submit on the right](../../assets/vscode-previews/form-submit-flow-vscode-preview.png)

On the left, find “Request could not be submitted.” under `E-SubmitError`. On the right, the same words appear below **Submit**. Edit the message and the preview updates. You can review the change without redrawing a separate mockup.

<div id="text-first-not-visual-first"></div>

<div id="ai-friendly-and-git-friendly"></div>

<div id="screen-first-authoring"></div>

<div id="why-one-file-per-screen"></div>

## Why use Markdown headings and lists?

“Show an error” leaves the message and its location open to interpretation. Headings give fields and actions IDs. Bullets connect each condition to a target. You and your AI assistant can follow the same IDs to see which part of the screen an action affects.

Keep a screen’s fields, states, actions and outcomes together in a `.vspec.md` file. Explain decisions in prose. A shared frame can live in a separate [template](../guide/templates.md) (`type: template`), and a region that updates independently can use a [partial](../guide/partial-updates.md) (`type: partial`).

## Where should the error appear?

Save the [Form Submit Flow specification](https://github.com/wamukat/markvspec/blob/main/examples/03-actions/form-submit-flow.vspec.md) and open it in VS Code. Run `MarkVSpec: Open Preview`. Under **State Views**, choose **desktop** and compare two scenarios for the same `idle` state.

| What happened | Scenario | What to check |
| --- | --- | --- |
| The email field was empty | `idle-validation-error` | The email field prompts for input and submission stops. |
| The fields were valid but the request could not be sent | `idle-submit-error` | `E-SubmitError` appears in `L-MessageArea` below the form. |

What happens while the request is in progress? Switch to `submitting`. The entire form is disabled. Your team can decide which controls to disable to prevent duplicate submissions before anyone builds the form. The preview shows the specified outcomes without sending a real request.

In the [browser example](../../../examples/showcase/form-submit-flow.html), the wireframe for a failed submission shows the destination as “Message area”. To read the message, find `E-SubmitError` in **Display Content Spec** below the wireframe.

<div id="review-a-button-change"></div>

## Ask an AI assistant for a change and check the result

Share the file with your preferred AI assistant. For example, ask it to make this edit:

> Change the label on `E-SubmitButton` from “Submit” to “Subscribe”. Keep the submission logic and error locations unchanged.

Review the Git diff. Only the button label should change.

```diff
-- label: Submit
+- label: Subscribe
```

Check that the file still says `action: A-SubmitRequest`. In the VS Code preview, confirm that the submission error still appears below **Subscribe**. If anything else changed, point the assistant to the affected ID and describe the expected outcome.

<div id="semantic-ui-specs"></div>

<div id="what-markvspec-is-not"></div>

## When to use it

Use MarkVSpec when product owners, designers and developers need to agree on a screen’s content and behavior before implementation. For example, `variant` signals a button’s priority and `tone` conveys meaning such as warning or danger.

Use a design tool for precise colors and spacing. Keep CSS, framework attributes, API and database schemas, and the code that sends requests in their respective designs and implementations.

## Read Next

- [Start](../start/)
- [Guide: Document Structure](../guide/document-structure.md)
- [Guide: Markdown Model](../guide/markdown-model.md)
- [Guide: Actions](../guide/actions.md)
- [Reference](../reference/)
- [Examples](../../../examples/)
