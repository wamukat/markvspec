# Concepts

A reviewer needs to see what changed on a screen and what stayed the same. MarkVSpec keeps one Markdown source per screen and uses it for the preview and the specification you share.

<div id="text-first-not-visual-first"></div>

<div id="ai-friendly-and-git-friendly"></div>

## Review a button change

Suppose you change the label of `E-ContinueButton` in [Hello Screen](../../../examples/editor/hello-screen.html). Git shows the edit in two lines.

```diff
-- label: Continue
+- label: Next
```

The preview shows **Next**. The source still points to `action: A-Continue`, which stays on the same screen. A reviewer can now ask whether the button should take the user somewhere else.

When asking an AI assistant to make the edit, name the ID and property. Check the diff for unintended changes and the preview for the visible result.

<div id="screen-first-authoring"></div>

## Why one file per screen?

Keeping fields, states, actions and outcomes in one `.vspec.md` gives designers, developers and product owners a shared place to review a flow. A shared frame can live in a `type: template` file. A region that updates independently can use a `type: partial` file.

## Semantic UI Specs

MarkVSpec describes intent instead of raw CSS or framework attributes.

- `variant` describes priority, such as `primary` or `secondary`.
- `tone` describes semantic intent, such as `warning` or `danger`.
- `#### Pn: Process ...` and `request` / `receive` describe what an action does.
- `case:` and `display` describe state changes and partial updates.

This keeps the document useful across implementation stacks while still being
structured enough for validation and rendering.

<div id="what-markvspec-is-not"></div>

## When to use it

MarkVSpec suits teams that review screen states and failure paths in Git before implementation. Work locally in VS Code, explain decisions in prose and use headings and bullets for conditions the preview needs to interpret.

Use a design tool for precise styling. Keep CSS, framework attributes, API and database schemas, and the code that performs network requests in their respective designs and implementations.

## Read Next

- [Start](../start/)
- [Guide: Document Structure](../guide/document-structure.md)
- [Guide: Markdown Model](../guide/markdown-model.md)
- [Guide: Actions](../guide/actions.md)
- [Reference](../reference/)
- [Examples](../../../examples/)
