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

- E-Notice
- E-Go

## Elements

### E-Notice Text

- text: ${rule.notice}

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

## Business Rules

### R-Notice Choose a notice

#### Inputs

- number: ${model.receipt.number}

#### Results

- notice: enum(login, email)
  - from: ${input.number} != null AND NOT (${model.receipt.mail} OR ${model.receipt.social})
  - map:
    - true: login
    - false: email
- showError: boolean
  - from: ${rule.notice} = email AND ${model.receipt.failed}
