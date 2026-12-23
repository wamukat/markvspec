# 3 Share both screens in one PDF

Open `search.vspec.md` and `book.vspec.md` from the [previous chapter](library-search.md) in VS Code. A librarian wants to know which book the reader found and when they can reserve it. Build a document that lets the librarian check both answers without opening your files in an editor.

<figure class="library-pair">
  <figcaption>In the PDF, the reservation specification starts on a new page after the search specification.</figcaption>
  <div>
    <strong>1 Catalog search</strong>
    <img src="/markvspec/manual-files/library/en/figures/wide.png" width="936" height="774" alt="Starlight Public Library appears above the search controls, the results table and Go to reservation." />
  </div>
  <div>
    <strong>2 Book reservation</strong>
    <img src="/markvspec/manual-files/library/en/figures/shared.png" width="844" height="642" alt="The same library name appears above Night on the Galactic Railroad, the pickup branch and the reservation button." />
  </div>
</figure>

## Move the search button to the right on wide screens

A button beside the field saves space on a wide screen. On a phone it would squeeze the field. Keep the vertical layout for narrow screens.

In `search.vspec.md`, copy the section from `## Layout: desktop` up to, but excluding, `## Elements`. Paste the copy immediately below the original layout. Change the copy's heading to `## Layout: mobile`.

If you change the original `stack` to `row`, even the results will move alongside the input. Group just the field and button instead.

In `desktop`, replace the lines `- "Book title": E-Query` and `- E-Search` with one line, `- L-Search`. Insert this group just before `## Layout: mobile`.

```markdown markvspec-skip reason=requires-cross-section-context
### L-Search Search controls

- row

#### Items

- "Book title": E-Query
- E-Search
```

Save and open `found` under both **4.1. Viewport desktop** and **4.2. Viewport mobile** in the preview's table of contents. Is the button to the right of the field on `desktop` and below it on `mobile`? The results should stay below the controls in both.

<figure class="library-pair">
  <figcaption>Compare the position of the search button</figcaption>
  <div>
    <strong>Wide screen (desktop)</strong>
    <img src="/markvspec/manual-files/library/en/figures/desktop.png" width="844" height="670" alt="Search sits to the right of the Book title field. The table stays below." />
  </div>
  <div>
    <strong>Narrow screen (mobile)</strong>
    <img src="/markvspec/manual-files/library/en/figures/mobile.png" width="704" height="672" alt="The Book title field, Search button and table run from top to bottom." />
  </div>
</figure>

## Share the library name across screens

If you write the library name in both files, a new name means two edits. Create a shared frame with room for each screen below the name.

Save this template as `frame.vspec.md` in the same folder. `slot: main` marks the insertion point. `required` means each screen that uses this template must supply the contents of `main`.

```markdown markvspec
---
id: TPL-LIBRARY
type: template
title: Shared library heading
locale: en
---

# TPL-LIBRARY Shared library heading

## States

- idle*

## Layout: desktop

### L-Frame Library

- stack

#### Items

- E-Library
- slot: main

## Layout: mobile

### L-Frame Library

- stack

#### Items

- E-Library
- slot: main

## Slots

### main Screen content

- required

## Elements

### E-Library Text

- value: Starlight Public Library
```

Start with `search.vspec.md`. At the top, insert these three lines below `locale: en` and before the closing `---`.

```yaml
template:
  id: TPL-LIBRARY
  src: ./frame.vspec.md
```

Change the two layout headings. Keep their contents intact.

- `## Layout: desktop` → `## Slot: main: desktop`
- `## Layout: mobile` → `## Slot: main: mobile`

Save and preview the search screen. Look for “Starlight Public Library” above the Book title field at both widths.

Add the same three template lines to `book.vspec.md`. The reservation screen stacks its contents at both widths, so change `## Layout: desktop` to `## Slot: main` without a width. Save and check that the book title appears below the library name.

**Try renaming the library.** Which file and line would you change? Edit one line, save, then reopen each screen's preview to check both. If a preview still shows the old name, check that you saved the shared template, close the stale preview and run **MarkVSpec: Open Preview** again from that screen file. Keep your new name for the rest of the exercise.

<details>
<summary>If only one screen shows the new name</summary>

The name comes from `value` in `E-Library` in `frame.vspec.md`. On the other screen, check that `template.src` points to the same file and `template.id` matches the template's `id`. Run **MarkVSpec: Open Preview** from that screen's file.

</details>

## Review a proposed button change

Suppose you ask an AI assistant to change only the reservation button label to mention the chosen branch. Would you accept this edit? A leading `-` marks a removal and `+` marks an addition. The ellipsis skips unchanged lines.

```diff
-- label: Reserve this book
+- label: Reserve at this branch
…
-- disabled when: waiting
```

Think back to the waiting screen. Removing the last line would make the button look usable while a reservation is in progress.

In `book.vspec.md`, change only the `label` under `### E-Reserve Button` to “Reserve at this branch”. Save and check the new wording in both `ready` and `waiting`. Make sure the button is still disabled in `waiting`.

## Put search before reservation in the document

You wrote the reservation screen first. The librarian will want to start where readers look for a book. Use the `screens` list in a **project index** to set that order.

Create `library.vspec.project.md` in the same folder and save the following text.

```markdown markvspec-skip reason=project-file-example
---
id: PRJ-LIBRARY
type: project
locale: en
title: Library search and reservations
templates:
  - id: TPL-LIBRARY
    path: frame.vspec.md
screens:
  - id: SCR-SEARCH
    path: search.vspec.md
  - id: SCR-BOOK
    path: book.vspec.md
---

# PRJ-LIBRARY Library search and reservations
```

Click inside `library.vspec.project.md` and run **MarkVSpec: Open Preview** from the Command Palette. You should see a project overview.

- Under **Screens**, do you see Catalog search followed by Book reservation?
- Under **Project Transitions**, check that `found` in `SCR-SEARCH` leads to `SCR-BOOK`.

If a screen is missing, compare each `path` with its filename and each `id` with the ID at the top of that file.

## Export and check the PDF

Use the default `classic` format for this exercise. If you previously selected `handoff`, open VS Code Settings, search for `markvspec.exportFormat` and switch it back to `classic`. If you've never changed the setting or your version has no such setting, continue.

You'll need a [supported browser](../start/export.md#pdf) such as Chrome. The export can include unsaved edits to referenced files, so review and save all four files. Click inside `library.vspec.project.md` and run **MarkVSpec: Export PDF** from the Command Palette. Check the destination and filename (default `library.project.pdf`). Save to a fresh location so you can tell this copy from earlier exports.

<details>
<summary>Share HTML instead</summary>

Running **MarkVSpec: Export Static HTML** from the project index in VS Code gives you the lists and transitions. To share the full specification for each screen separately, run that command from each screen's file.

To put both specifications in one HTML file, [set up the CLI](../reference/cli.md) and run the following from the folder containing the index.

```bash
npx @markvspec/cli@latest validate library.vspec.project.md --fail-on-warnings
npx @markvspec/cli@latest export html library.vspec.project.md --out review
```

Check for zero errors and warnings, then open `review/library.project.html` in a browser.

</details>

Open your saved PDF and close the source files. Read it as the librarian would.

- Compare `found` in Catalog search and `ready` in Book reservation. Do the book titles match?
- Two books can share a title. Does the ID in the result match the `bookId` passed to `SCR-BOOK` in **Screen Transitions**? In the reservation's **Action Details**, find where `A-Reserve` uses that ID.
- In which of `ready`, `waiting` and `limited` can you start a reservation? How do the other two states differ?

<details>
<summary>Check your answers against the sample PDF</summary>

In the [sample PDF (about 7 MB)](../../../docs-site/public/manual-files/library/en/16/library.pdf), the search result on page 14 and the reservation on page 46 both show “Night on the Galactic Railroad”. The reservation diagram alone doesn't tell you the book ID.

Page 14 shows book `42`. On page 42, **Screen Transitions** passes `bookId: 42` to `SCR-BOOK`. On page 77, `A-Reserve` uses the ID in `/books/${route.bookId}/reservations`.

Of those three states, only `ready` on page 46 allows a reservation. In `waiting` on page 49, the button is disabled while the service processes the request. In `limited` on page 58, a message replaces the button because the reader already has three reservations. Search for the state names if the page numbers differ in your PDF.

</details>

<details>
<summary>Compare your files with the finished example</summary>

Check the screen order in the [index](../../../docs-site/public/manual-files/library/en/16/library.vspec.project.md) and the library name in the [template](../../../docs-site/public/manual-files/library/en/16/frame.vspec.md). Compare the widths in the `Slot` headings for [search](../../../docs-site/public/manual-files/library/en/16/search.vspec.md) and [reservation](../../../docs-site/public/manual-files/library/en/16/book.vspec.md).

</details>

## Design a loan renewal screen on your own

Close the examples. Start a new file for a reader who wants to extend a loan.

Show the book title and due date. Let the reader request a renewal. Prevent a second request while they wait. If someone else has reserved the book, explain why the reader can't renew it.

Open the preview, close the source and check your work.

- In **State Views**, compare the diagrams before the request and while waiting. Does the reader still appear able to renew while waiting? If a condition is unevaluated, try the state name alone in your file and check again.
- In **Action Details**, do the start states for the request match the states that allow renewal? Trace both responses, one for a successful renewal and one for an existing reservation.

Show someone just the preview. Can they explain when a reader can renew and why they sometimes can't?

Next, [write a screen for your own project](../start/first-screen.md). Use the [guide to requests and responses](actions.md) to decide what each response should change.
