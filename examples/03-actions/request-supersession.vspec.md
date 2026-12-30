---
id: SCR-REQUEST-SUPERSESSION
type: screen
title: Competing List Requests
locale: en
---

# SCR-REQUEST-SUPERSESSION Competing List Requests

Filtering and reloading both request the item list. They share the scope
`L-ListRegion`, so starting either request cancels an older one in that
scope. Both buttons can be used while waiting. Initial load uses the same
endpoint and receiver, with its own independent request.

Read the processes in either direction. For example, filter, then reload,
then receive the filter's cancellation while waiting for the reload. The
spinner stays up until the reload result is applied. If the reload fails,
show its error. A delayed filter success cannot replace it. The previews
show the individual states for this reading exercise.

## States

- before-load+
- initial-loading*
- ready
- refreshing
- failed

## Layout: desktop

### L1:L-Page Item catalog

- stack

#### Items

- E-Title
- E-Filter
- L-ListRegion

### L2:L-ListRegion List region

- stack

#### Items

- E-Reload
- E-Wait
- L-ListContent

### L3:L-ListContent List content

- stack

#### Items

- E-Items
- E-ListError

## Layout: mobile

### L1:L-Page Item catalog

- stack

#### Items

- E-Title
- E-Filter
- L-ListRegion

### L2:L-ListRegion List region

- stack

#### Items

- E-Reload
- E-Wait
- L-ListContent

### L3:L-ListContent List content

- stack

#### Items

- E-Items
- E-ListError

## Elements

### E-Title Heading

- level: 1
- value: Item catalog

### E-Filter Button

- label: Show books
- action: A-Filter
- disabled when: initial-loading

### E-Reload Button

- label: Reload list
- action: A-Reload
- disabled when: initial-loading

### E-Wait Spinner

- label: Loading items
- visible when: initial-loading
- visible when: refreshing

### E-Items Table

- source: data
- visible when: ready
- visible when: refreshing
- Columns:
  - title: Item
- sample rows:
  - row:
    - title: Desk calendar

### E-ListError Banner

- text: Could not load items.
- tone: danger
- visible when: failed

## Events

- page.load: A-InitialLoad

## Actions

### A1:A-Filter Filter list

#### From
- ready
- refreshing
- failed

#### P1: Process Request filtered items
- request:
  - method: GET
  - path: /items
  - supersede requests in: L-ListRegion
  - params:
    - category: "books"
- case: sent
  - state: refreshing

### A2:A-Reload Reload list

#### From
- ready
- refreshing
- failed

#### P1: Process Request fresh items
- request:
  - method: GET
  - path: /items
  - supersede requests in: L-ListRegion
- case: sent
  - state: refreshing

### A3:A-InitialLoad Load the first list

#### From
- before-load

#### P1: Process Request initial items
- request:
  - method: GET
  - path: /items
- case: sent
  - state: initial-loading

### A4:A-HandleListResponse Apply list response

#### From
- initial-loading
- refreshing

#### P1: Process Read response
- receive:
  - response: A-Filter.P1.response
  - response: A-Reload.P1.response
  - response: A-InitialLoad.P1.response
- case: loaded
  - response: 200 list
  - state: ready
  - display:
    - target: L-ListContent
    - element: E-Items
- case: failure
  - response: 4xx or 5xx
  - state: failed
  - display:
    - target: L-ListContent
    - element: E-ListError
