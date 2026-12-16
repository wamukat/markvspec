---
id: SCR-ENROLL
type: screen
title: Enroll
locale: en
---

# SCR-ENROLL Enroll

## States

- ready*

## Layout: desktop

### L-Page Enroll

- stack

#### Items

- E-Go

## Elements

### E-Go Button

- label: Enroll
- action: A-Go

## Actions

### A-Go Enroll

#### From
- ready

#### P1: Process Enroll
- server:
  - Enroll
- case: next
  - save: draft = ${model.draft}
  - navigate: SCR-REVIEW
- case: back
  - restore: SCR-ENROLL.A-Go.P1.next.draft = ${model.draft}
  - stop
- case: retry
  - restore: SCR-REVIEW.A-Go.P1.rejected.attempt = ${model.draft}
  - stop

## Screen Data

- draft: object
  - source: external Profile contract
  - scope: Through confirmation
  - fields:
    - name: string
