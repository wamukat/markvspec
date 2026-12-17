# Document Structure

<div id="source-title"></div>

<div id="map-title"></div>

Separate words that appear on screen from notes for reviewers. Open [Hello Screen](../../../examples/editor/hello-screen.html) and find `## Elements`.

## Match the diagram to the source

This diagram annotates the heading definition from the example.

```text
## Elements               ← section
└─ ### 1:E-Title Heading  ← element
   ├─ - level: 1          ← level
   └─ - label: Hello MarkVSpec
                    ↑ screen text
```

Edit `label` to change the heading on screen. To explain why you changed it, add a paragraph between `### 1:E-Title Heading` and its bullets. Reviewers can read the explanation without changing the screen text.

[Look up terms](#terms-title) · [Choose where to keep data](#choose-where-to-keep-data-and-for-how-long) · [Edit elements](./elements.md)

<div id="terms-title"></div>

<div id="language-title"></div>

<div id="rules-title"></div>

## Terms and placement

- **Document Header**　The YAML block and `# SCR-HELLO Hello Screen` identify the screen.
- **Document Lead**　Introduce the screen before the first `##`.
- **Section**　A heading such as `## Elements` groups related definitions.
- **Section Lead**　Introduce the section before its first definition.
- **Entity Block**　A definition begins with a heading such as `### 1:E-Title Heading`.
- **Entity Lead**　Explain the design intent before the properties.
- **Structured Body**　Properties such as `- label: Hello MarkVSpec` drive validation and rendering.
- **Entity Notes**　Add notes about one item after its properties.
- **Section Notes**　Use `### Section Notes` after the last definition for notes about the whole section.
- **Free-form Section**　Sections such as `## Notes` and `## Open Questions` keep ordinary Markdown.

<div id="comments-title"></div>

## Keep working notes out of the output

Put `<!-- Check wording -->` on a line of its own. Preview and export omit the entire standalone comment, even across multiple lines, and keep surrounding paragraphs. Inline comments remain part of the paragraph, so use a separate block for private notes.

<div id="where-data-belongs-in-080"></div>

## Choose where to keep data and for how long

Trace the `page` parameter from the URL to screen data in [Listing](../../../examples/showcase/listing.html). Include only the sections the screen needs.

1. Receive the URL parameter under `### GET route` in `## Entry Points`. This example defaults a missing page to 1. Give the entry-only flag `restoreInput` a type and read it as `${entry.restoreInput}` during initialization.
2. To keep the page number for later use, set `target: ${model.検索条件.ページ番号}`. Declare `ページ番号: integer` under `fields` in `## Screen Data`. Record its origin and lifetime in `source` and `scope`. A declaration tied to one operation can also live in [Action Data](../../../examples/showcase/screen-data.html).
3. Keep display choices such as the selected tab in `## View Context`. Put [decisions](./validation.md) in `## Business Rules` and requests or transfers in [Actions](./actions.md).

See [section order and reference scope](../reference/sections.md).
