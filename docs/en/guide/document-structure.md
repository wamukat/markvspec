# Document Structure

Separate words that appear on screen from notes for reviewers. Open [Hello Screen](../../../examples/editor/hello-screen.html) and find `## Elements`.

[Look up terms](#terms-title) · [Arrange items](./layout.md) · [Edit elements](./elements.md) · [Choose where to keep data](./screen-data.md)

## Change a button label and its position

In [Hello Screen](../../../examples/editor/hello-screen.html), trace `E-ContinueButton` through the file.

```text
## Layout: mobile
└─ ### L1:L-Page Hello page
   └─ #### Items
      ├─ - E-Title
      ├─ - E-Lead
      └─ - E-ContinueButton
## Elements
└─ ### 3:E-ContinueButton Button
   ├─ - label: Continue
   └─ - action: A-Continue
## Actions
└─ ### A1:A-Continue Continue
```

1. Under `### 3:E-ContinueButton Button`, change only `label: Continue` to `label: Next`. Check that Next still appears below the paragraph and `action: A-Continue` remains in the source.
2. Under `#### Items`, move `- E-ContinueButton` above `- E-Lead`. Next should appear between the heading and the paragraph. Move it back below the paragraph.
3. Find `A-Continue` under Actions. The `3:` and `A1:` markers help match definitions to the diagram. Leave them out of references.

![In the original Hello Screen, Continue is last in Items and appears below the paragraph](../../assets/manual-editing/hello-initial.png)

Use [the complete section map](../reference/structure.md) to follow states, checks and shared content.

<div id="map-title"></div>

## Match the diagram to the source

This simplified login example shows how the parts of a document fit together. Each nested box belongs to the one around it. The blue section groups the elements, the green block defines the email field, and the orange block supplies its preview properties.

<figure class="document-structure-visual" aria-label="Login source and the role of each part">
  <div class="ds-header"><strong>Document Header</strong><code>---<br>id: SCR-LOGIN<br>type: screen<br>title: Login<br>---<br># SCR-LOGIN Login</code></div>
  <div class="ds-prose"><strong>Document Lead</strong><code>Sign in with an existing account.</code></div>
  <div class="ds-section"><strong>Section</strong><code>## Elements</code>
    <div class="ds-prose"><strong>Section Lead</strong><code>Collect the details needed to sign in.</code></div>
    <div class="ds-entity"><strong>Entity Block</strong><code>### E-EmailInput Input</code>
      <div class="ds-prose"><strong>Entity Lead</strong><code>Identify the account by its registered email address.</code></div>
      <div class="ds-body"><strong>Structured Body</strong><code>- label: Email<br>- type: email</code></div>
      <div class="ds-prose"><strong>Entity Notes</strong><code>Trim spaces around the email address.</code></div>
    </div>
    <div class="ds-prose"><strong>Section Notes</strong><code>### Section Notes<br><br>All fields must be reachable by keyboard.</code></div>
  </div>
  <div class="ds-free"><strong>Free-form Section</strong><code>## Notes<br><br>Decide how to guide first-time users.</code></div>
</figure>

<details id="source-title">
<summary>View the Markdown source for the diagram</summary>

```markdown markvspec
---
id: SCR-LOGIN
type: screen
title: Login
---
# SCR-LOGIN Login

Sign in with an existing account.

## Elements

Collect the details needed to sign in.

### E-EmailInput Input

Identify the account by its registered email address.

- label: Email
- type: email

Trim spaces around the email address.

### Section Notes

All fields must be reachable by keyboard.

## Notes

Decide how to guide first-time users.
```

</details>

Inside the green box, **Entity Notes** apply only to the email field. The `### Section Notes` heading ends that block, so the keyboard note applies to all fields. The `## Notes` heading starts a separate section.

### Try it in Hello Screen

Now focus on the heading definition in Hello Screen.

```text
## Elements               ← section
└─ ### 1:E-Title Heading  ← element
   ├─ - level: 1          ← level
   └─ - label: Hello MarkVSpec
                    ↑ screen text
```

Edit `label` to change the heading on screen. To explain why you changed it, add a paragraph between `### 1:E-Title Heading` and its bullets. Reviewers can read the explanation without changing the screen text.

The preview summary shows only the first paragraph.

<details>
<summary>Sharing an explanation that spans multiple paragraphs</summary>

Check the **Description** cell for `E-Title` in **Element Summary** in both the classic HTML and PDF exports. Both should include the end of the second paragraph. Earlier versions also shortened the PDF summary. If yours does, share the HTML after checking that it includes both paragraphs.

</details>

To keep a draft note out of the design document, [put the comment on separate lines](../reference/file-format.md#authoring-comments). Anyone with the `.vspec.md` file can still read it.

<div id="terms-title"></div>

## Terms and placement

- **Document Header**　The YAML block and `# SCR-HELLO Hello Screen` identify the screen.
- **Document Lead**　Introduce the screen before the first `##`.
- **Section**　A heading such as `## Elements` groups related definitions.
- **Section Lead**　Introduce the section before its first definition.
- **Entity Block**　An element or action starts with a heading that includes its ID, such as `### 1:E-Title Heading`.
- **Entity Lead**　Explain the design intent before the properties.
- **Structured Body**　List properties such as `- label: Hello MarkVSpec` for validation and rendering. Some properties, such as `sample rows:`, also accept tables.
- **Entity Notes**　Add notes about one item after its properties.
- **Section Notes**　Use `### Section Notes` after the last definition for notes about the whole section.
- **Free-form Section**　Sections such as `## Notes` and `## Open Questions` keep ordinary Markdown.

<div id="rules-title"></div>

In the design document, **Lead** comes before the item it introduces and **Notes** follow it. Put properties used for validation and rendering in the **Structured Body**. Custom `##` sections remain ordinary Markdown.

<div id="language-title"></div>

In a review, name the item and location. For example, “Add this to Entity Notes for the email field” tells the author exactly where to edit.

<div id="comments-title"></div>

## Keep working notes out of the output

Put `<!-- Check wording -->` on a line of its own. Preview and export omit the entire standalone comment, even across multiple lines, and keep surrounding paragraphs. Inline comments remain part of the paragraph, so use a separate block for private notes.

In `Sign in. <!-- Check wording -->` the comment is inline. Put comments on separate lines as shown below and only the first and last paragraphs appear in the design document.

```text
Sign in with an existing account.

<!-- Check wording -->

<!--
Review first-time sign-in instructions.
Owner: design team.
-->

Users can reset a forgotten password.
```

<div id="where-data-belongs-in-080"></div>
<div id="choose-where-to-keep-data-and-for-how-long"></div>

The guide to keeping a page number from a URL for later use has moved to [Screen Data](./screen-data.md).
