---
id: SCR-BOOK
type: screen
title: Book reservation
locale: en
---

# SCR-BOOK Book reservation

## States

- ready*
- waiting
- done
- failed

## Layout: desktop

### L-Page Reservation

- stack

#### Items

- E-Book
- E-BranchLabel
- E-Branch
- E-Error
- E-Reserve
- E-Wait
- E-Done

## Elements

### E-Book Heading

- level: 1
- label: Night on the Galactic Railroad

### E-Reserve Button

- label: Reserve this book
- action: A-Reserve
- disabled when: waiting
- hidden when: done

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

## Actions

### A-Reserve Submit reservation

#### From
- ready
- failed

#### P1: Process Send the pickup branch
- request:
  - method: POST
  - path: /books/42/reservations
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
