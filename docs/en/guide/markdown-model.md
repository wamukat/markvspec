# Markdown Model

How do you change “Hello” to “Welcome” without moving the heading? A Markdown heading declares the element, and the bullets below it set its wording. A separate list places the element by ID, so you can edit the words and leave the layout alone.

Open [Hello Screen](../../../examples/editor/hello-screen.html) in your browser. If you have edits to keep, choose **Download** to save them first. Then replace the entire source with the example below.

<div id="minimal-example"></div>

## Example: Change the text without moving the heading

```markdown markvspec
---
id: SCR-HELLO
type: screen
title: Hello Screen
locale: en
---

# SCR-HELLO Hello Screen

## States

- idle*

## Layout: mobile

### L1:L-Main Main

- stack

#### Items

- E-Title

## Elements

### 1:E-Title Heading

- level: 1
- text: Hello
```

Compare the last line under `E-Title` with the preview of this minimal example.

**Before editing.** The line `- text: Hello` sets the heading text.

![The only heading reads Hello](../../assets/walkthrough/minimal-hello.png)

**After editing.** Replace that line with `- text: Welcome`. The heading stays in place.

![The heading reads Welcome in the same position](../../assets/walkthrough/minimal-welcome.png)

To try this in VS Code, save the file as `hello.vspec.md` and run the extension’s `MarkVSpec: Open Preview` command.

<div id="concept"></div>

## Declare elements with headings and set properties with lists

1. The block between the opening `---` lines gives the screen an ID and a title.
2. Under `## Layout: mobile`, the `Items` list names each element to display.
3. Look up the same ID in `## Elements`. The heading `### 1:E-Title Heading` declares the element. Its bullets set the level and wording.

In `1:E-Title`, the [marker](../reference/ids.md#marker-prefixed-headings) `1` helps you match the wireframe to its tables. Only `E-Title` goes in `Items`.

If you want to keep your changes, save them with **Download** first. Choose **Reset** to restore the paragraph and button. With that full example, [change the heading and button labels](./elements.md) or [move the button in Items](./layout.md).

<div id="common-patterns"></div>

## Write IDs, states and explanatory text

- Use `SCR-*` for screens, `L-*` for layout groups, `E-*` for elements, `A-*` for actions, and `R-*` for rules.
- Use `### ID Name` or `### marker:ID Name` for objects. The marker is optional; the ID is what references use.
- Write states as bullets under `## States`; use `*` on one state for the initial state.
- Put only document-level information in Front Matter. Put element labels, actions, and behavior in the body.
- Use `##` sections for major concerns. Put visual structure in `Layout` and `Elements`, behavior in `Actions`, and business decisions in `## Business Rules`, individual input checks in `## Field Validations` and checks across inputs in `## Cross-field Validations`. See [validation examples](./validation.md).
- Put explanatory prose under `## Notes` or directly under a section. Avoid mixing free-form notes into object property lists.
- Markdown tables are fine for explanation, but headings and bullets should remain the canonical source.

## Next Reading

- [Document Structure](./document-structure.md)
- [Recommended section order](../reference/sections.md#syntax-you-can-write) and [heading syntax](../reference/grammar.md#entity-headings)
- [States](./states.md)
- [Layout](./layout.md)

- [Hello Screen](../../../examples/showcase/hello-screen.html)
- [Reference](../reference/index.md)
