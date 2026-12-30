---
id: SCR-REDEMPTION-ENTRY
type: screen
title: Enter points for redemption
route: /points/redemption/entry?itemId=:itemId&submissionId=:submissionId
locale: en
---

# SCR-REDEMPTION-ENTRY Enter points for redemption

## States

- opening+
- editing*
- submitting
- rejected

## Layout: desktop

### L-Page Points redemption

- stack

#### Items

- E-Title
- E-Error
- E-Points
- E-Review

## Elements

### E-Title Heading

- text: Enter points for redemption
- level: 1

### E-Error Text

- source: data
- sample: The amount changed. Review the entry again.
- description: Display the error recorded at confirmation (${model.savedFailure.message}).
- visible when: rejected
- tone: danger

### E-Points Input

- label: Points
- type: number
- disabled when: submitting

### E-Review Button

- label: Review
- action: A-SubmitEntry
- disabled when: submitting

## Events

- page.load: A-OpenEntry

## Actions

### A1:A-OpenEntry Open the item details

#### From
- opening

#### P1: Process Load the item details
- server:
  - Look up the item selected from the list. If only the candidate list is stored, select its first matching item.
- case: regular
  - description: A successful regular details GET issues a new submission identifier and invalidates any unprocessed identifier for this operation in the same session, including one for a different item.
  - state: editing
  - stop
- case: saved-failure
  - description: For a return with a submission identifier, look up the saved failure for this session, member, operation, item and identifier. Show the saved error and any saved item details. Keep the result available for later reads.
  - state: rejected
  - stop
- case: missing-context
  - navigate: /points/redemption/items
  - stop

### A2:A-SubmitEntry Submit the point amount

#### From
- editing
- rejected

#### P1: Process Send the entry
- request:
  - method: POST
  - path: /points/redemption/entry
  - params:
    - itemId: ${model.item.id}
    - requestedPoint: E-Points.value
- case: sent
  - description: For the order of operations across two tabs, open “Review a points redemption” and find “When another tab submits a new entry” at the end of Actions.
  - state: submitting
  - continue

#### P2: Process Handle the submitted entry
- server:
  - Resolve the item from the selected item or its candidates. Store the submitted amount as the latest application. The success case describes an entry that passes the server checks.
- case: success
  - description: Replace the latest application for this session. This POST leaves the current identifier in place. The confirmation GET reached after this response issues the next identifier.
  - save: latest = ${model.latest}
  - navigate: SCR-REDEMPTION-REVIEW
  - params:
    - itemId: ${model.latest.itemId}
  - stop
- case: missing-context
  - navigate: /points/redemption/items
  - stop

## Screen Data

- item: object
  - source: Item selected from the list, or first matching candidate
  - scope: Read by the details GET and entry POST in the current session. A successful selection replaces the selected item. An item list GET clears the selection, and a successful list content load replaces the candidates. Successful redemption or session expiry clears both.
  - fields:
    - id: string

- latest: object
  - source: Item and point amount received in the entry POST
  - scope: Same session through review and first confirmation. Replaced by a later entry and consumed immediately before the transaction request. An item list GET, a successful selection or session expiry clears it.
  - fields:
    - itemId: string
    - requestedPoint: integer

- savedFailure: object
  - source: Recorded failure for the submission identifier
  - scope: The details GET can read it for the same session, member, operation, item and identifier until the session expires.
  - fields:
    - message: string

## Preview Scenarios

### editing
- samples:
  - E-Points: 100
