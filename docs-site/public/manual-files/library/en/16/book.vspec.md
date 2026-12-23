---
id: SCR-BOOK
type: screen
title: Book reservation
route: /books/:bookId
locale: en
template:
  id: TPL-LIBRARY
  src: ./frame.vspec.md
---

# SCR-BOOK Book reservation

## States

- ready*
- waiting
- done
- failed
- limited

## Slot: main

### L-Page Reservation

- stack

#### Items

- E-Book
- E-BranchLabel
- E-Branch
- E-Error
- E-Limit
- E-Reserve
- E-Wait
- E-Done

## Elements

### E-Book Heading

- level: 1
- label: Night on the Galactic Railroad

### E-Reserve Button

- label: Reserve at this branch
- action: A-Reserve
- disabled when: waiting
- hidden when: done
- hidden when: limited

### E-BranchLabel Text

- value: Pickup branch
- hidden when: done

### E-Branch Select

- initial value: Central
- options:
  - Central
  - North
- disabled when: waiting
- hidden when: done

### E-Wait Text

- value: Reserving your book…
- visible when: waiting

### E-Done Text

- value: Reservation confirmed.
- visible when: done

### E-Error Banner

- tone: danger
- text: The service is busy. Wait a moment and try again.
- visible when: failed

### E-Limit Banner

- tone: warning
- text: You already have three reservations, the maximum allowed.
- visible when: limited

## Actions

### A-Reserve Submit reservation

#### From
- ready
- failed

#### P1: Process Send the pickup branch
- request:
  - method: POST
  - path: /books/${route.bookId}/reservations
  - params:
    - branch: E-Branch.value
- case: sent
  - state: waiting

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
