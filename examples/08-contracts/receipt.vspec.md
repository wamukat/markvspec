---
id: SCR-RECEIPT
type: screen
title: Receipt
locale: en
---

# SCR-RECEIPT Receipt

## States

- ready*

## Layout: desktop

### L-Page Receipt

- stack

#### Items

- E-Go

## Elements

### E-Go Button

- label: Receipt
- action: A-Go

## Actions

### A-Go Receipt

#### From
- ready

#### P1: Process Receipt
- server:
  - Receipt
- case: first
  - consume: SCR-REVIEW.A-Go.P1.accepted.completion = ${model.receipt}
  - stop
- case: redisplay
  - description: Show the current result without submitting again.
  - stop

## Screen Data

- receipt: object
  - source: Registration outcome
  - scope: Until first completion display
  - fields:
    - number: string?
    - mail: boolean
      - required when: ${model.receipt.number} != null
    - social: boolean
      - required when: ${model.receipt.number} != null
    - failed: boolean
