---
id: SCR-REDEMPTION-REVIEW
type: screen
title: Review a points redemption
route: /points/redemption/review?itemId=:itemId
locale: en
---

# SCR-REDEMPTION-REVIEW Review a points redemption

To see how an entry in another tab affects confirmation, find “When another tab submits a new entry” at the end of Actions in this design document.

## States

- opening+
- reviewing*

## Layout: desktop

### L-Page Review

- stack
- visible when: reviewing

#### Items

- E-Title
- E-Points
- E-Confirm

## Elements

### E-Title Heading

- text: Review a points redemption
- level: 1

### E-Points Text

- label: Points to redeem
- source: data
- sample: 100
- description: Display the amount from the details rebuilt by the confirmation GET (${model.confirmationDetails.requestedPoint}).

### E-Confirm Button

- label: Confirm redemption
- action: A-Confirm

## Events

- page.load: A-OpenReview

## Actions

### A1:A-OpenReview Show the review page

#### From
- opening

#### P1: Process Prepare the confirmation GET response
- server:
  - Resolve the requested item from the selected item or candidates and read the latest application for the same item and session. Rebuild the details displayed on the page from the latest application.
- case: success
  - restore: SCR-REDEMPTION-ENTRY.A-SubmitEntry.P2.success.latest = ${model.latest}
  - save: details = ${model.confirmationDetails}
  - description: Issue a new identifier on every successful confirmation GET, including reloads with the same amount. Bind the reviewed item and point amount to that identifier and invalidate previously issued unprocessed identifiers for the same session and operation.
  - state: reviewing
  - stop
- case: missing-context
  - navigate: /points/redemption/items
  - stop

### A2:A-Confirm Confirm the redemption

#### From
- reviewing

#### P1: Process Send the confirmation
- request:
  - method: POST
  - path: /points/redemption/confirm
  - params:
    - itemId: ${model.confirmed.itemId}
    - submissionId: ${model.confirmed.submissionId}
- case: sent
  - continue

#### P2: Process Look up the result or check the first submission
- server:
  - First look for a processed result that matches the session, member, operation, item and identifier. For a first submission, claim the valid identifier for single use and check the matching item and latest application. Apply V1, then V2, before allowing a transaction.
- case: replay-success
  - description: Return the recorded receipt number without checking the latest application or calling the transaction service.
  - navigate: SCR-REDEMPTION-RECEIPT
  - params:
    - itemId: ${model.submission.itemId}
    - submissionId: ${model.submission.id}
  - stop
- case: replay-failure
  - description: Return the recorded error and destination without checking the latest application or calling the transaction service. Recorded validation and transaction failures return to the item details.
  - navigate: SCR-REDEMPTION-ENTRY
  - params:
    - itemId: ${model.submission.itemId}
    - submissionId: ${model.submission.id}
  - stop
- case: missing-context
  - description: An invalidated or unknown identifier, or missing data for a first submission, returns to the item list without a transaction request.
  - navigate: /points/redemption/items
  - stop
- case: rejected
  - description: Keep the first error from V1 or V2, its status and any available item details under the identifier. Return to item details without making a transaction request.
  - navigate: SCR-REDEMPTION-ENTRY
  - params:
    - itemId: ${model.submission.itemId}
    - submissionId: ${model.submission.id}
  - stop
- case: allowed
  - description: Remove the latest application immediately before the transaction request.
  - consume: SCR-REDEMPTION-ENTRY.A-SubmitEntry.P2.success.latest = ${model.latest}
  - continue

#### P3: Process Request the redemption
- server:
  - Make one redemption request with the confirmed item and point amount bound to the identifier. Use quantity 1.
- case: success
  - description: Record the receipt number under the identifier and clear the selected item, candidate list and confirmation details.
  - discard: SCR-REDEMPTION-REVIEW.A-OpenReview.P1.success.details
  - navigate: SCR-REDEMPTION-RECEIPT
  - params:
    - itemId: ${model.submission.itemId}
    - submissionId: ${model.submission.id}
  - stop
- case: service-failure
  - description: Keep the service error and available item details under the identifier. Return to the item details.
  - navigate: SCR-REDEMPTION-ENTRY
  - params:
    - itemId: ${model.submission.itemId}
    - submissionId: ${model.submission.id}
  - stop

### Section Notes

When another tab submits a new entry

The same signed-in member uses tabs A and B in one session. Open both item details pages first for an item that lets the member choose the point amount. The balance is sufficient and the quantity is 1. Submit 100 points in A and load its review page. The successful confirmation GET shows 100 points and issues identifier T-A. Keep that page open and avoid opening the regular details page again midway. Entry A1.P1.regular also issues a new identifier and invalidates an unprocessed T-A. Run each example from that common starting point.

B submits 333 points and the confirmation GET has not run. Entry A2.P2.success stores 333 as the latest application. A posts T-A. The identifier is still valid, but V1 compares 100 with 333 and returns ERR-ENTRY-CHANGED. A2.P2.rejected returns to the item details with the error. Redemption requests: 0.

B submits 333 points and its confirmation GET completes first. A1.P1.success displays 333 with a new T-B and invalidates T-A. If A posts T-A, A2.P2.missing-context redirects to the item list. Redemption requests: 0. In a separate run from the same starting point, B confirms with T-B before any item list GET. V1 and V2 pass, and A2.P3.success opens the receipt. Redemption requests: 1, for 333 points. If the item list GET runs before B confirms, it clears the latest application, the selected item and the confirmation details. B then also takes A2.P2.missing-context, which redirects to the item list. Redemption requests: 0.

B resubmits 100 points. If A confirms before B’s confirmation GET, V1 and V2 pass and A2.P3.success opens the receipt. Redemption requests: 1, for 100 points. If B’s GET succeeds first, A1.P1.success issues T-B even though the amount is unchanged. A2.P2.missing-context returns A to the item list. Redemption requests in this alternative: 0.

A resends a successful confirmation. After A completes a 100-point redemption, start another application and obtain a new identifier. Resend T-A for the original item. A2.P2.replay-success opens the original receipt with the same number. Additional redemption requests: 0.

A resends a rejected confirmation. After the first example has returned the changed-entry error, complete a fresh confirmation GET to obtain a new identifier, then resend T-A for the original item. A2.P2.replay-failure returns to the item details with the same error. Additional redemption requests: 0.

The Preview Scenarios show individual screens. These operation sequences, including request counts and the identifier lifetime, are rules for the application to implement and review.

## Screen Data

- item: object
  - source: Item selection and candidates saved from the item list
  - scope: The member’s confirmation GET and first confirmation use the selected item or matching candidate. An item list GET clears the selected item. Successful selection clears the previous selection and stores the chosen item. A successful list content load replaces the candidates. A successful redemption or session expiry clears both.
  - fields:
    - id: string

- latest: object
  - source: Latest application written by the entry POST
  - scope: Restored for the confirmation GET and compared on first confirmation. Replaced by a later entry and consumed just before requesting redemption. An item list GET, a successful selection or session expiry clears it.
  - fields:
    - itemId: string
    - requestedPoint: integer

- confirmationDetails: object
  - source: Display details rebuilt from the latest application and item details at the confirmation GET
  - scope: The confirmation page displays these details. A successful confirmation GET replaces them. A regular details GET can also replace the stored details. An item list GET, a successful selection, a successful redemption or session expiry clears them.
  - fields:
    - requestedPoint: integer

- confirmed: object
  - source: Item and amount fixed to the identifier issued at the successful confirmation GET
  - scope: The confirmation sends only the item ID and identifier. On the first valid submission the server reads and consumes the binding for checks and the transaction. New issuance discards unused bindings for the operation. The first confirmation also needs item data and the latest application, which can be missing even when the identifier still exists.
  - fields:
    - itemId: string
    - requestedPoint: integer
    - submissionId: string

- submission: object
  - source: Item ID and submission identifier received in the confirmation POST
  - scope: Use on both first submission and replay to look up the result and pass the keys to the receipt or item details. The result remains readable with this identifier after its binding has been used.
  - fields:
    - itemId: string
    - id: string

- savedResult: object
  - source: The original confirmation’s recorded success or failure
  - scope: Confirmation resends and their destination pages read the matching result for the same session, member, operation, item and identifier. Later issuance preserves the result. It has no individual expiry and is lost when the session expires.
  - fields:
    - receiptNumber: string?
    - message: string?

## Preview Scenarios

### review-333
- state: reviewing
- samples:
  - E-Points: 333

## Validations

### V1:V-MatchingAmount Compare the confirmed and latest amounts

- target: ${model.confirmed.requestedPoint}
- check: In A2.P2, the amount fixed to the identifier equals ${model.latest.requestedPoint}.
- error code: ERR-ENTRY-CHANGED
- message: The amount changed. Review the entry again.

### V2:V-ConfirmedAmount Recheck the confirmed amount

- target: ${model.confirmed.requestedPoint}
- check: After V1 passes, the confirmed amount is at least 1 and is within the available balance when the balance is known.
- message: Check the confirmed amount and the available balance.

## Business Rules

### R1:R-ConfirmedRedemption Redeem the reviewed amount

- description: The first confirmation can request redemption only if the confirmed and latest amounts match and the confirmed amount passes the final checks. Use the amount fixed to the identifier in the redemption request.

## Error Codes

### ERR-ENTRY-CHANGED Entry changed

- business rule: R-ConfirmedRedemption
- target: Item details error message
- message: The amount changed. Review the entry again.
- display: inline
