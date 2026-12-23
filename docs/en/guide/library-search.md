# 2 Search the catalog and open a reservation

In the [previous chapter](library.md), the reservation screen already showed *Night on the Galactic Railroad*. How would someone get there if the only word they remember is “Galactic”?

Design a search for “Galactic” that returns one book and leads to its reservation screen. Keep `book.vspec.md` and create `search.vspec.md` beside it in the same folder.

<figure class="library-pair">
  <figcaption>Searching for part of a book title</figcaption>
  <div>
    <strong>Before searching (idle)</strong>
    <img src="/markvspec/manual-files/library/en/figures/idle.png" width="704" height="366" alt="The Book title field contains Galactic. A Search button appears below it, with no results yet." />
  </div>
  <div>
    <strong>One match (found)</strong>
    <img src="/markvspec/manual-files/library/en/figures/find.png" width="704" height="674" alt="The table lists book 42, Night on the Galactic Railroad. Go to reservation appears below the row." />
  </div>
</figure>

## Put the search button below the book title field

Think back to the reservation button. **Where do you set the order of the field and button?**

Try writing this screen yourself. Use the start of `book.vspec.md` through `## Elements` as a guide. Give the new screen the ID `SCR-SEARCH`, the title “Catalog search” and the initial state `idle*`. Stack these two elements.

- For `E-Query Input`, put `- "Book title": E-Query` in the layout. In the definition, use `- label: Book title` and `- required: true`. Show an example with `- source: data` and `- sample: Galactic`.
- For `E-Search Button`, give the button a label that tells readers what it does, such as “Search”.

<details>
<summary>Check the opening of your file if you get stuck</summary>

```markdown markvspec
---
id: SCR-SEARCH
type: screen
title: Catalog search
locale: en
---

# SCR-SEARCH Catalog search

## States

- idle*

## Layout: desktop

### L-Page Catalog search

- stack

#### Items

- "Book title": E-Query
- E-Search

## Elements

### E-Query Input

- label: Book title
- required: true
- source: data
- sample: Galactic

### E-Search Button

- label: Search
```

</details>

Save and run **MarkVSpec: Open Preview** from `search.vspec.md`. Once the preview shows “Catalog search”, open **State Views**. Is the button below “Galactic”? If the order is reversed, swap the two lines under `#### Items`. Leave the definitions in `## Elements` where they are.

## Show the table only when there are results

Leave “Galactic” in the field and show the full book title below it after a match. An unconditional table would show a result before the reader even searched.

Add `- found` below `- idle*` in `## States` and `- E-Results` at the end of `#### Items`. Append the table to `## Elements`.

```markdown markvspec-skip reason=requires-cross-section-context
### E-Results Table

- source: data
- Columns:
  - bookId: Book ID
  - title: Book title
- sample rows:
  - row:
    - bookId: 42
    - title: Night on the Galactic Railroad
- visible when: found
```

`Columns` sets the two headings. `sample rows` supplies one row for the diagram. If you changed the book title on the reservation screen, update the row's `title` to match.

Compare `idle` and `found` in **State Views**. Only `found` should show both `42` and the book title. If you see just the ID, scroll the table to the right or widen the preview.

Which line makes the difference? Remove the final `visible when` line, save and inspect both diagrams. Then put it back.

## Give different advice for no matches and an outage

A different book title might help if the search returned no matches. Would it help if the server was down?

Under `## States`, insert `- searching` between `- idle*` and `- found`. Add `- empty` and `- failed` after `- found` on separate lines. Append `- E-Empty` and `- E-Error` to `#### Items`.

Try defining the messages yourself at the end of `## Elements`. Show a `Text` element only in `empty` and a `Banner` only in `failed`. Tell the reader what to try next. The busy message in the previous chapter gives you a pattern.

<details>
<summary>Compare the two messages</summary>

```markdown markvspec-skip reason=requires-cross-section-context
### E-Empty Text

- value: No matches. Try a different book title.
- visible when: empty

### E-Error Banner

- tone: danger
- text: Search is unavailable. Try again later.
- visible when: failed
```

</details>

Save and check that `empty` and `failed` each show only their own message. Neither should show the results table.

## Stop a blank search before sending it

A blank field needs a prompt before the search begins. Append this validation to the file.

```markdown markvspec-skip reason=requires-cross-section-context
## Validations

### V1:V-Query Required book title

- target: E-Query
- check: required
- message: Enter a book title.
```

`target` identifies the field to check. `check: required` tests whether it has a value. The search action decides when to run that check.

1. To prevent duplicate requests, add `- disabled when: searching` to both `E-Query` and `E-Search`.
2. In `E-Search`, add `- action: A-Search` directly below the label.
3. Insert this section **immediately before** `## Validations`.

```markdown markvspec-skip reason=requires-cross-section-context
## Actions

### A-Search Search the catalog

#### From
- idle
- found
- empty
- failed

#### P1: Process Check the book title
- receive:
  - validation: V-Query.result
- case: invalid
  - state: idle
  - display:
    - target: E-Query.error
    - message: V-Query.messages
  - stop
- case: valid
  - continue

```

What should you send if the check passes? Below `continue`, send the value of the Book title field as `q`.

```markdown markvspec-skip reason=requires-cross-section-context
#### P2: Process Send the book title
- request:
  - method: GET
  - path: /books
  - params:
    - q: E-Query.value
- case: sent
  - state: searching

```

Now insert the action that receives the response immediately before `## Validations`. Should it read the response from `P1` or `P2`?

```markdown markvspec-skip reason=requires-cross-section-context
### A-Receive Receive search results

#### From
- searching

#### P1: Process Read results
- receive:
  - response: A-Search.P2.response
- case: found
  - response: 200 one match
  - state: found
- case: empty
  - response: 200 no matches
  - state: empty
- case: failure
  - response: 503 unavailable
  - state: failed
```

Save and trace `A-Search` in **Action Details**. For a blank field, `P1` puts “Enter a book title.” under the input and `stop` prevents the request. With a value, `continue` leads to `P2`, which sends the query.

`A-Receive` reads the response to `P2`, the step that sent the request. A completed search with no matches leads to `empty`. An outage leads to `failed`. Do the diagrams agree? The preview doesn't contact a library.

## Pass the book ID to the reservation screen

Two books can share a title. Identify the book by its ID. This example has exactly one match, so the button always passes `42`.

In `search.vspec.md`, add `- E-Open` after `- E-Results` in `#### Items`. In `## Elements`, insert this button between the `E-Results` and `E-Empty` definitions.

```markdown markvspec-skip reason=requires-cross-section-context
### E-Open Button

- label: Go to reservation
- action: A-Open
- visible when: found
```

Add the destination and parameter at the end of `## Actions`, just before `## Validations`.

```markdown markvspec-skip reason=requires-cross-section-context
### A-Open Open the reservation screen

#### From
- found

#### P1: Process Pass the ID of the single match
- case: selected
  - navigate: SCR-BOOK
  - params:
    - bookId: 42
```

Check that **Go to reservation** appears below the table in `found`. Open **9. Screen Transitions** and find `A-Open`. Check for `SCR-BOOK` and `bookId: 42`. Even if you add more rows, this action will still pass `42`.

Switch to **`book.vspec.md`**. If the preview title doesn't change to “Book reservation”, click inside the file and run **MarkVSpec: Open Preview**.

Below `title` at the top of the file, add `route: /books/:bookId` to receive the ID. Replace the `path` line in `A-Reserve`, keeping its indentation.

```markdown markvspec-skip reason=requires-cross-section-context
  - path: /books/${route.bookId}/reservations
```

With `42` as `bookId`, the request goes to the original `/books/42/reservations`. Follow the number from the result row through `A-Open` to the request path. The book title on the reservation screen is still a fixed example.

## Explain why a fourth reservation is blocked

The library allows up to three reservations. If a reader already has three, would it help to tell them to wait a moment and retry?

Add a `limited` state in `book.vspec.md` and explain why the reader can't reserve another book.

1. Add `- limited` to `## States`.
2. Add `- E-Limit` below `- E-Error` in `#### Items`.
3. In `E-Reserve`, keep `- hidden when: done` and add `- hidden when: limited` below it.
4. Append this message to `## Elements`.

```markdown markvspec-skip reason=requires-cross-section-context
### E-Limit Banner

- tone: warning
- text: You already have three reservations, the maximum allowed.
- visible when: limited
```

In this example the server reports the limit with `409 limit`. After the last `case` in `A-Receive`, append the new case and the library rule.

```markdown markvspec-skip reason=requires-cross-section-context
- case: business-rule-violation
  - response: 409 limit
  - business rule: R-Limit
  - state: limited
  - display:
    - target: E-Limit
    - message: R-Limit.messages

## Business Rules

### R1:R-Limit Reservation limit

- description: A reader can reserve up to three books at a time.
- messages:
  - You already have three reservations, the maximum allowed.
```

`R-Limit` holds the rule and message. `display` directs that message to `E-Limit`. The diagram uses the sample `text` in `E-Limit`. If the limit changes, update the rule, message and sample together.

Compare `failed` with `limited`. When the service is busy, the button remains. At the limit, an explanation replaces the button. Check that `From` in `A-Reserve` also excludes `limited`.

<figure class="library-pair">
  <figcaption>When can a reader try again?</figcaption>
  <div>
    <strong>Service busy (failed)</strong>
    <img src="/markvspec/manual-files/library/en/figures/failed.png" width="704" height="652" alt="Reserve this book remains below the busy message." />
  </div>
  <div>
    <strong>Reservation limit reached (limited)</strong>
    <img src="/markvspec/manual-files/library/en/figures/limited.png" width="704" height="570" alt="The message explains that the reader already has three reservations. There is no reservation button." />
  </div>
</figure>

**If the button remains in `done` or `limited`**, check `hidden when` in `E-Reserve`. The preview can't evaluate `done or limited`. Write each state on its own line as in step 3.

<details>
<summary>Compare both files so far</summary>

Check each ID where it's defined and where it's used in [Catalog search](../../../docs-site/public/manual-files/library/en/12/search.vspec.md) and [Book reservation](../../../docs-site/public/manual-files/library/en/12/book.vspec.md).

</details>

Now that the screens are connected, [share them in one PDF](library-deliver.md).
