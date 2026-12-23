# Start

Start by getting a heading and button on screen. Both paths work without cloning the repository.

- **Try it in your browser.** [Build an open house registration screen](../guide/index.md#workshop) and watch the wording and order change.
- **Keep a local file.** Follow the steps below to install the VS Code extension and create `hello.vspec.md`. Export a copy when you’re ready to share it.

<div id="try-it-in-5-minutes"></div>

## Create a screen in VS Code

### Step 1: Install The Extension

Install [MarkVSpec for VS Code](https://marketplace.visualstudio.com/items?itemName=wamukat.markvspec) from VS Code Marketplace.

Or install it from the command line:

```bash
code --install-extension wamukat.markvspec
```

<div id="hello-source"></div>

### Step 2: Create Hello Screen

Open an empty folder in VS Code, create `hello.vspec.md`, paste this source, and save it.

Edit `label` on `E-Title` to rename this example’s heading. For a new heading, use [`level` and `text`](../reference/elements.md#text-label-and-value).

```markdown markvspec
---
id: SCR-HELLO
type: screen
title: Hello Screen
route: /hello
locale: en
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
- E-Lead
- E-ContinueButton

## Elements

### E-Title Heading

- level: 1
- label: Hello MarkVSpec

### E-Lead Paragraph

- text: This is the minimum screen specification that still renders a useful preview.

### E-ContinueButton Button

- label: Continue
- variant: primary
- action: A-Continue

## Actions

### A-Continue Continue

#### From

- idle

#### P1: Process Stay on the current screen

- state: idle
```

### Step 3: Open Preview

Run this from the Command Palette.

```text
MarkVSpec: Open Preview
```

The Markdown is on the left. On the right, find **State Views → mobile → idle**. Look for “Hello MarkVSpec”, a paragraph and a **Continue** button, in that order. The button is set to stay on this screen.

Try changing the button label in [First Screen](./first-screen.md). If you see a diagnostic, [return to the source from the preview](./preview.md#return-to-the-source).

![VS Code showing hello.vspec.md beside the MarkVSpec preview](../../assets/walkthrough/hello-en.png)

<div id="step-4-export-html--pdf"></div>

### Choose what to do with your screen

- To share it, save the source and [export HTML or PDF](export.md). Open the copy and check the heading and button.
- To build a larger example from scratch, [start the library tutorial](../guide/library.md).
- To automate validation and export, [try the CLI](cli.md).

## Check your work

In `hello.vspec.md`, change only the heading’s `label` to `Welcome`. The first line in the wireframe changes while the order stays the same. Restore the original label for the next exercise. [Try a layout warning and repair it](preview.md#locate-a-warning) to learn where to find diagnostics.

If you already use Node.js 22 or later and npm, save the file and run the following command in its folder.

```bash
npx @markvspec/cli@0.9.4 validate hello.vspec.md --fail-on-warnings
```

Expect zero errors and warnings for the complete example. If the command fails, resolve the reported lines and rerun it before exporting. The [CLI exercise](cli.md) explains how to check the installed version.

## Details

- [First Screen](./first-screen.md): Read Hello Screen.
- [Preview](./preview.md): Open the VS Code live preview.
- [Export](./export.md): Export HTML / PDF.

For one screen, start with one `.vspec.md` file. When you need to review a group
of screens and templates together, add a `.vspec.project.md` project file later.
Project files are covered in [File Format](../reference/file-format.md).

## Next

- [Examples](../examples/index.md): More examples to read after the first file.
- [Guide](../guide/index.md): MarkVSpec basics.
- [Reference](../reference/index.md): Syntax details.
