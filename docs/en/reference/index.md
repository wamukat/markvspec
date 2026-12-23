# Reference

Start with the nearest heading and follow each bullet back to its parent. A `message` under a validation constraint defines text. Under an action’s `display` it can refer to that text. [Trace a button across sections](structure.md) or [try changing its label](../guide/document-structure.md). For a first screen, start with the [Guide](../guide/index.md). For warnings in older files, see [Migration](../guide/migration.md).

<div id="how-to-use-this-reference"></div>

<div id="reference-pages"></div>

## Look up syntax by task

- **Arrange a screen.** Check layout modes, groups and parent visibility in [Layout](layout.md).
- **Define an element.** Choose a [type by appearance](../guide/gallery.md) or look up display values and input properties in [Elements](elements.md).
- **Keep working notes out of the output.** Put [comments on separate lines](file-format.md#authoring-comments).
- **Structure a file.** Choose a [file format](file-format.md), check [section order](sections.md), distinguish [IDs and markers](ids.md) or find a rule in the [grammar](grammar.md).
- **Describe an action.** Find requests, responses and navigation in [Actions](actions.md).
- **Define states and preview examples.** Set the initial state in [States](sections.md#states) and declare display choices in [View Context](sections.md#view-context). Use [sample values](sections.md#view-context-samples) in [Preview Scenarios](sections.md#preview-scenarios).
- **Handle incoming data.** Look up accepted inputs in [Entry Points](actions.md#entry-points) and declarations for later use in [Screen Data](actions.md#screen-data).
- **Check conditions and record changes.** Use [Validations](validations.md) for input checks, [Business Rules](rules.md) for policy decisions and [History](history.md) for revisions.
- **Run the tools.** Find [VS Code commands](vscode.md), [CLI arguments](cli.md), precedence in [Configuration](configuration.md) and evaluation boundaries in [Limitations](limitations.md).

Try single-screen syntax in the [Online Live Editor](../../../examples/editor/hello-screen.html) to check diagnostics and rendering.

<div id="common-lookups"></div>

## Look up combinations of related definitions

- **Fill a shared frame.** Reference a [template](file-format.md#template) and match [Slots and Slot](sections.md#slots) to content supplied by each screen.
- **Check a form.** Collect fields in [Form Groups](sections.md#form-groups). Compare [Field Validations and Cross-field Validations](sections.md#field-and-cross-field-validations) with [Validations targets and defaults](validations.md#targets).
- **Start an action.** Follow [Events](sections.md#events) such as page load into [Actions](actions.md#blocks). Separate an [HTTP request](actions.md#http-request) from the [response](actions.md#receive-and-result).
- **Update part of a screen.** Match [host and child states](layout.md#partial-host) and check the [response target](actions.md#partial-update).
- **Display an error.** Compare messages in [Business Rules](rules.md) with display modes in [Error Codes](rules.md#error-codes).
- **Record changes.** Define columns in [History Fields](history.md#history-fields) and add entries to [History](history.md#history).
- **Review an HTML or PDF document.** Check the [transition table](output.md#transitions) for the state after submission and [state views](output.md#views) for the location of an input error.
- **Share a document.** Export with the [CLI](cli.md), compare [preview, HTML and PDF content](output.md) and check [print limits](output.md#print). Change labels in a [message file](configuration.md#renderer-message-files).

<div id="data-and-conditions-in-080"></div>

### Look up data and conditions

- Choose between `${entry.*}`, `${model.*}`, `${view.*}`, `${input.*}` and `${rule.*}` in [sections and scope](./sections.md).
- Check availability in [entry parameters, initial display, requests and transfers](./actions.md).
- Share a [rule result](./rules.md) across [display properties](./elements.md) and [validation guards](./validations.md). Try the [CLI evaluation example](./cli.md).

## Small Example

For a minimal screen, check [File Format](file-format.md), [section order](sections.md) and [Elements](elements.md).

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

To try an edit, follow [First Screen](../start/first-screen.md).

## Related Pages

- [Guide](../guide/index.md)
- [Examples](../examples/index.md)
- [Hello Screen](../../../examples/showcase/hello-screen.html)
- [History And Errors](../../../examples/showcase/history-and-errors.html)
