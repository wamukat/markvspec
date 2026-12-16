---
id: SCR-PREFERENCES
type: screen
title: Preferences
locale: en
---

# SCR-PREFERENCES Preferences

## States

- editing*

## Layout: desktop

### L-Form Profile

- stack

#### Items

- L-Name
- E-Gender
- E-Check

### L-Name Name

- stack
- visible when: ${rule.会員名区分} != hidden

#### Items

- E-Name

## Elements

### E-Name Input

- label: Name

### E-Gender Input

- label: Gender
- visible when: ${rule.性別区分} != hidden

### E-Check Button

- label: Check
- action: A-Check

## Actions

### A-Check Check profile

#### From

- editing

#### P1: Process Check fields

- when: ${rule.確認可能}
- case: checked
  - stop

## Screen Data

- profile: object
  - source: Field policy
  - scope: editing
  - fields:
    - nameCode: string
    - genderCode: string

## Validations

### V-Name Name required

- target: E-Name
- when: ${rule.会員名区分} = required
- check: E-Name.value is present
- message: Enter your name.

## Business Rules

### R-Fields Field policy

- description: Review the policy for each field independently.

#### Results

- each: enum(required, optional, hidden)
  - 会員名区分: ${model.profile.nameCode}
  - 性別区分: ${model.profile.genderCode}
- 確認可能: boolean
  - from: A reviewer has approved the profile.
