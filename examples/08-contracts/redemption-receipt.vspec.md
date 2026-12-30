---
id: SCR-REDEMPTION-RECEIPT
type: screen
title: Points redemption receipt
route: /points/redemption/receipt?itemId=:itemId&submissionId=:submissionId
locale: en
---

# SCR-REDEMPTION-RECEIPT Points redemption receipt

## States

- opening+
- complete*

## Layout: desktop

### L-Page Receipt

- stack
- visible when: complete

#### Items

- E-Title
- E-ReceiptNumber

## Elements

### E-Title Heading

- text: Points redemption complete
- level: 1

### E-ReceiptNumber Text

- label: Receipt number
- source: data
- sample: RC-1042
- description: Display the receipt number from the recorded success for this identifier (${model.savedResult.receiptNumber}).

## Events

- page.load: A-OpenReceipt

## Actions

### A1:A-OpenReceipt Show the recorded receipt

#### From
- opening

#### P1: Process Look up the result for the receipt GET
- server:
  - Read the saved result for the same session, member, operation, item and submission identifier.
- case: recorded-success
  - description: Display the recorded receipt number. Keep the result available on subsequent reads and make no additional redemption request.
  - state: complete
  - stop
- case: missing-context
  - navigate: /points/redemption/items
  - stop

## Screen Data

- savedResult: object
  - source: Success recorded by the original confirmation
  - scope: Available for matching reads, including after another identifier is issued, until the session expires.
  - fields:
    - receiptNumber: string
