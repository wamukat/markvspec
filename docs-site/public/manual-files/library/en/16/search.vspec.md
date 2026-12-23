---
id: SCR-SEARCH
type: screen
title: Catalog search
locale: en
template:
  id: TPL-LIBRARY
  src: ./frame.vspec.md
---

# SCR-SEARCH Catalog search

## States

- idle*
- searching
- found
- empty
- failed

## Slot: main: desktop

### L-Page Catalog search

- stack

#### Items

- L-Search
- E-Results
- E-Open
- E-Empty
- E-Error

### L-Search Search controls

- row

#### Items

- "Book title": E-Query
- E-Search

## Slot: main: mobile

### L-Page Catalog search

- stack

#### Items

- "Book title": E-Query
- E-Search
- E-Results
- E-Open
- E-Empty
- E-Error

## Elements

### E-Query Input

- label: Book title
- required: true
- source: data
- sample: Galactic
- disabled when: searching

### E-Search Button

- label: Search
- action: A-Search
- disabled when: searching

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

### E-Open Button

- label: Go to reservation
- action: A-Open
- visible when: found

### E-Empty Text

- value: No matches. Try a different book title.
- visible when: empty

### E-Error Banner

- tone: danger
- text: Search is unavailable. Try again later.
- visible when: failed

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

#### P2: Process Send the book title
- request:
  - method: GET
  - path: /books
  - params:
    - q: E-Query.value
- case: sent
  - state: searching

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

### A-Open Open the reservation screen

#### From
- found

#### P1: Process Pass the ID of the single match
- case: selected
  - navigate: SCR-BOOK
  - params:
    - bookId: 42

## Validations

### V1:V-Query Required book title

- target: E-Query
- check: required
- message: Enter a book title.
