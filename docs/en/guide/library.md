# 1 Reserve a book

You want to pick up *Night on the Galactic Railroad* at the Central branch. You press **Reserve this book** and nothing happens right away. Pressing it twice could reserve the same book twice. Keep the button disabled while the library is processing your request. If the library reports that it was too busy to accept the request, let the reader try again.

To see the result in a browser, open the [reservation example](https://wamukat.github.io/markvspec/manual-files/library/en/07/book.html) and compare `waiting` with `failed` in **State Views**. To write your own version, start with VS Code and the MarkVSpec extension below.

You'll write a reservation specification, connect a catalog search screen to it, then share both screens in one PDF. Your first goal is to **show a book title in the preview**.

<figure class="library-pair">
  <figcaption>The two screens you'll build</figcaption>
  <div>
    <strong>Book reservation</strong>
    <img src="/markvspec/manual-files/library/en/figures/book.png" width="704" height="522" alt="Night on the Galactic Railroad above a pickup selector set to Central and a Reserve this book button." />
  </div>
  <div>
    <strong>Catalog search</strong>
    <img src="/markvspec/manual-files/library/en/figures/find.png" width="704" height="674" alt="Below the Book title field and Search button, a row shows book 42, Night on the Galactic Railroad, followed by Go to reservation." />
  </div>
</figure>

## Show the book title

1. In VS Code, open **Extensions** and search for `@id:wamukat.markvspec`. Install **MarkVSpec** by `wamukat`. If asked to trust the publisher, check the ID and publisher again.
2. Create an empty folder named `library` and open it in VS Code with **File → Open Folder**.
3. Create `book.vspec.md`. Paste the following text starting with the very first `---` and save.

```markdown markvspec
---
id: SCR-BOOK
type: screen
title: Book reservation
locale: en
---

# SCR-BOOK Book reservation

## States

- ready*

## Layout: desktop

### L-Page Reservation

- stack

#### Items

- E-Book

## Elements

### E-Book Heading

- level: 1
- label: Night on the Galactic Railroad
```

Click inside `book.vspec.md`. Open the Command Palette (Ctrl+Shift+P on Windows or Linux, ⇧⌘P on Mac) and run **MarkVSpec: Open Preview**.

The entire specification opens beside your file. In its table of contents, choose **4. State Views**. Find the wireframe for `ready`. Can you see “Night on the Galactic Railroad”?

`ready` describes the screen before you reserve a book. The asterisk in `ready*` marks the initial state.

Change the last `label` to a book title of your choice and save. The book title changes in the wireframe. The document title stays “Book reservation”. Restore “Night on the Galactic Railroad” and save to match the examples below.

<details>
<summary>If the wireframe is missing or out of date</summary>

- Check that the filename ends in `.vspec.md` and the file starts with `---` without a blank line above it. Run **MarkVSpec: Open Preview** from the file again.
- If the old diagram remains a few seconds after saving, check that you're looking at “Book reservation”. Click **Refresh** at the top. If the diagram moves, return to **State Views** from the table of contents.

[More help with preview](../start/preview.md)

</details>

## Place a button below the book title

Keep editing the same file. Leave a blank line before each heading and match the number of `#` characters and the indentation in each example.

Find both occurrences of `E-Book`. Under `Items`, it tells the layout what to place. A `stack` shows items from top to bottom. Under `Elements`, the same ID defines what appears there.

Give the button the ID `E-Reserve`. Under `#### Items`, add `- E-Reserve` immediately below `- E-Book`. Append this definition to the file.

```markdown markvspec-skip reason=requires-cross-section-context
### E-Reserve Button

- label: Reserve this book
```

Save and check that the button appears below the book title. **Can you move the button above the book title without moving its definition?**

<details>
<summary>Check your move</summary>

Swap the two lines under `Items`. Once the wireframe shows the button first, swap them back. If the button is missing, check that its ID matches in both places.

</details>

## Choose a pickup branch

Put a label and a selector between the book title and the button. Replace the list under `#### Items` with these four lines.

```markdown markvspec-skip reason=requires-cross-section-context
- E-Book
- E-BranchLabel
- E-Branch
- E-Reserve
```

Append both definitions to the file.

```markdown markvspec-skip reason=requires-cross-section-context
### E-BranchLabel Text

- value: Pickup branch

### E-Branch Select

- initial value: Central
- options:
  - Central
  - North
```

Indent the two options by two spaces relative to `- options:`. Save and look for Central in the selector. Which line would you change to show North first, without reordering the options?

Once you've seen North by changing `initial value`, restore Central. The wireframe illustrates the specification. It can't place an actual reservation.

## Prevent a second request while waiting

When should the button become unavailable? Draw the screen before the request and while the reader waits for a response.

1. Under `## States`, add `- waiting` below `- ready*`.
2. Add `- disabled when: waiting` below the `label` in `E-Reserve`. If readers can still change the pickup branch, they may lose track of which branch they chose. Add the same condition at the end of `E-Branch`, aligned with `- initial value`.
3. To explain the delay, add `- E-Wait` at the end of `Items` and append this definition to `Elements`.

```markdown markvspec-skip reason=requires-cross-section-context
### E-Wait Text

- value: Reserving your book…
- visible when: waiting
```

Save and compare `ready` with `waiting` under **State Views**. Only `waiting` should show “Reserving your book…” and disable both controls. `visible when` controls whether an element appears. `disabled when` keeps it visible but prevents interaction.

<figure class="library-pair">
  <figcaption>Before and after pressing the button</figcaption>
  <div>
    <strong>Ready to reserve (ready)</strong>
    <img src="/markvspec/manual-files/library/en/figures/book.png" width="704" height="522" alt="The pickup selector shows Central above an enabled Reserve this book button." />
  </div>
  <div>
    <strong>Waiting for a response (waiting)</strong>
    <img src="/markvspec/manual-files/library/en/figures/wait.png" width="704" height="566" alt="The selector and button are gray. Reserving your book… appears below." />
  </div>
</figure>

## Distinguish confirmation from a busy service

After a successful reservation, show a confirmation. When the service is busy, let the reader check the branch and try again.

1. Add `- done` and `- failed` on separate lines at the end of `States`.
2. In `Items`, insert `- E-Error` just before `- E-Reserve`. Add `- E-Done` at the end of the list.
3. Append these definitions to `Elements`.

```markdown markvspec-skip reason=requires-cross-section-context
### E-Done Text

- value: Reservation confirmed.
- visible when: done

### E-Error Banner

- tone: danger
- text: The service is busy. Wait a moment and try again.
- visible when: failed
```

Look at `done`. The reservation went through, yet it looks like you could reserve again. Add `- hidden when: done` to each of `E-BranchLabel`, `E-Branch` and `E-Reserve`.

Do you see just the book title and confirmation in `done`? In `failed`, check for the busy message and an enabled button.

## Specify what happens after a click

The diagrams show the possible states. Which action takes the reader from one to another?

Add `- action: A-Reserve` below the `label` in `E-Reserve`. Append this section to the file.

```markdown markvspec-skip reason=requires-cross-section-context
## Actions

### A-Reserve Submit reservation

#### From
- ready

#### P1: Process Send the pickup branch
- request:
  - method: POST
  - path: /books/42/reservations
  - params:
    - branch: E-Branch.value
- case: sent
  - state: waiting
```

`From` lists the states where the action can start. The request is for book 42. In **Action Details**, check that the parameter `branch` has the value `E-Branch.value`. This refers to the selected branch, so the specification doesn't hard-code Central. Sending the request puts the screen in `waiting`.

In `### E-Reserve Button`, `Button` is the element type. In `### A-Reserve Submit reservation`, “Submit reservation” names the action. See the [heading syntax](../reference/grammar.md).

**Can the reader try again after a busy response?**

1. Before editing, write down two predictions for `failed`. Will the button look enabled? Can the reservation action start?
2. Compare your predictions with the `failed` diagram in **State Views** and the **Start state** for `A-Reserve` in **Action Details**.
3. To allow another attempt, add `- failed` below `- ready` under `#### From` and save. Which of those two places changed?

<details>
<summary>Check after comparing the two versions</summary>

The button looked enabled all along. In the annotated diagram, look for the new action marker on the button in `failed`. The start states changed from `ready` alone to `ready` and `failed`. The specification now allows another attempt.

</details>

Append the action that reads the response. `A-Reserve.P1.response` refers to the response to the request you just defined.

```markdown markvspec-skip reason=requires-cross-section-context
### A-Receive Receive reservation response

#### From
- waiting

#### P1: Process Check reservation status
- receive:
  - response: A-Reserve.P1.response
- case: success
  - response: 201 created
  - state: done
- case: failure
  - response: 503 unavailable
  - state: failed
```

Save and open **5. Action Details**. Check that `A-Reserve` can start in `ready` and `failed`, and is unavailable in `waiting`. In `A-Receive`, follow `201` to `done` and `503` to `failed`. The preview documents the requests without sending them.

## Share the retry conditions

Click back inside `book.vspec.md`. Run **MarkVSpec: Export Static HTML** from the Command Palette. Check the destination and save as `book.html`. Open that saved file in a browser.

Close the source and answer the opening question using the HTML alone. Compare the button in **State Views** with the allowed start states in **Action Details**. Can you explain the difference between waiting for a response and receiving a busy response?

[Compare your file with the reservation example](../../../docs-site/public/manual-files/library/en/07/book.vspec.md)

Keep `book.vspec.md` for the next chapter. You'll [write a search screen and connect it to the reservation](library-search.md).
