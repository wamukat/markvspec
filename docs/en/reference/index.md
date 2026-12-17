# Reference

Find syntax by what you want to describe. For a first screen, start with the [Guide](../guide/index.md). For warnings in older files, see [Migration](../guide/migration.md).

<div id="how-to-use-this-reference"></div>

<div id="reference-pages"></div>

## Look up syntax by task

- **Structure a file.** Choose a [file format](file-format.md), check [section order](sections.md), distinguish [IDs and markers](ids.md) or find a rule in the [grammar](grammar.md).
- **Describe a screen.** Look up display values and input properties in [Elements](elements.md). Find requests, responses and navigation in [Actions](actions.md).
- **Arrange a screen.** Check layout modes, groups and parent visibility in [Layout](layout.md).
- **Define states and preview examples.** Set the initial state in [States](sections.md#states) and declare display choices in [View Context](sections.md#view-context). Use [sample values](sections.md#view-context-samples) in [Preview Scenarios](sections.md#preview-scenarios).
- **Handle incoming data.** Look up accepted inputs in [Entry Points](actions.md#entry-points) and declarations for later use in [Screen Data](actions.md#screen-data).
- **Check conditions and record changes.** Use [Validations](validations.md) for input checks, [Business Rules](rules.md) for policy decisions and [History](history.md) for revisions.
- **Run the tools.** Find commands in [CLI](cli.md), precedence in [Configuration](configuration.md) and evaluation boundaries in [Limitations](limitations.md).

Try single-screen syntax in the [Online Live Editor](../../../examples/editor/hello-screen.html) to check diagnostics and rendering.

## Common Lookups

- Write the smallest useful screen: [File Format](file-format.md), [Sections](sections.md), [Elements](elements.md)
- Look up the formal syntax the parser recognizes: [Grammar](grammar.md)
- Write a form: [Elements](elements.md), [Validations](validations.md), [Actions](actions.md)
- Write form groups, preview scenarios, slots, or error codes: [Sections](sections.md)
- Write review history: [History](history.md), [Sections](sections.md)
- Write an HTTP request: [Actions](actions.md), [Business Rules](rules.md), [IDs](ids.md)
- Write a partial update: [Actions](actions.md), [Elements](elements.md)
- Configure inputs and labels: [External Inputs And Configuration](configuration.md), [File Format](file-format.md), [CLI](cli.md)
- Export output: [CLI](cli.md), [Limitations](limitations.md)

<div id="data-and-conditions-in-080"></div>

### Look up data and conditions

- Choose between `${entry.*}`, `${model.*}`, `${view.*}`, `${input.*}` and `${rule.*}` in [sections and scope](./sections.md).
- Check availability in [entry parameters, initial display, requests and transfers](./actions.md).
- Share a [rule result](./rules.md) across [display properties](./elements.md) and [validation guards](./validations.md). Try the [CLI evaluation example](./cli.md).

## Small Example

```markdown markvspec
---
id: SCR-HELLO
type: screen
title: Hello Screen
route: /hello
---
# SCR-HELLO Hello Screen

## States

- idle*

## Layout: mobile

### L-Page Hello page

- stack
- gap: md
- align: center

#### Items

- E-Title
- E-Continue

## Elements

### 1:E-Title Heading

- level: 1
- text: Hello MarkVSpec

### 2:E-Continue Button

- label: Continue
- variant: primary
- action: A-Continue

## Actions

### A1:A-Continue Continue

#### P1: Process Stay on the current screen

- state: idle
```

![Hello Screen source and rendered preview](../../assets/vscode-previews/hello-screen-vscode-preview.png)

The public example links below open showcase pages. Showcase uses dynamic
browser rendering as the primary preview when JavaScript is available: the
browser generates the design document from the published source. Runtime
failures show diagnostics and source/raw links, not a pre-generated example HTML
fallback.

## Related Pages

- [Guide](../guide/index.md)
- [Examples](../examples/index.md)
- [Hello Screen](../../../examples/showcase/hello-screen.html)
- [History And Errors](../../../examples/showcase/history-and-errors.html)
