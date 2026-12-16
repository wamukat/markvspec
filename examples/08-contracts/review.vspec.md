---
id: SCR-REVIEW
type: screen
title: Review
locale: en
---

# SCR-REVIEW Review

## States

- ready*

## Layout: desktop

### L-Page Review

- stack

#### Items

- E-Go

## Elements

### E-Go Button

- label: Review
- action: A-Go

## Actions

### A-Go Review

#### From
- ready

#### P1: Process Review
- server:
  - Review
- case: read
  - restore: SCR-ENROLL.A-Go.P1.next.draft = ${model.draft}
  - stop
- case: back
  - navigate: SCR-ENROLL
- case: rejected
  - save: attempt = ${model.draft}
  - navigate: SCR-ENROLL
- case: accepted
  - save: completion = ${model.receipt}
  - discard: SCR-ENROLL.A-Go.P1.next.draft
  - navigate: SCR-RECEIPT

## Screen Data

- draft: object
  - source: external Profile contract
  - scope: Through confirmation
  - fields:
    - name: string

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
