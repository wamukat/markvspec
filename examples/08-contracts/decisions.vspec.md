---
id: SCR-DECISIONS
type: screen
title: Decisions
route: /profile
locale: en
---

# SCR-DECISIONS Decisions

## States

- editing*
- confirm

## Layout: desktop

### L-Form Form

- stack

#### Items

- E-Name
- E-Message

## Elements

### E-Name Input

- label: ${model.profile.caption}
- value: ${model.profile.name}
- sample: Example only
- visible when: ${rule.field} != hidden

### E-Message Text

- text: ${rule.notice}
- visible when: ${rule.showError}

## Entry Points

### GET route

- params:
  - restoreInput:
    - type: boolean
    - on missing: false
  - businessError:
    - type: boolean
    - on missing: false

## Screen Data

- profile: object
  - source: Registration response
  - scope: Current registration
  - fields:
    - name: string
    - caption: string
    - errors: boolean
    - code: string
    - number: string
    - mail: boolean
    - social: boolean
    - failed: boolean

## Validations

### V-Name Name

- target: E-Name
- when: confirm AND ${rule.field} = required
- check: Name is present
- message: Enter a name.

## Business Rules

### R-Restore Restore

#### Inputs

- hasErrors: ${model.profile.errors}
- restoring: ${entry.restoreInput}

#### Results

- restore: boolean
  - from: ${input.hasErrors} OR ${entry.businessError} OR ${input.restoring}

### R-Field Name policy

#### Results

- field: enum(required, optional, hidden)
  - from: ${model.profile.code}
  - map:
    - "0": required
    - "1": optional
    - "2": hidden
    - "3": hidden

### R-Completion Completion notice

#### Results

- notice: enum(login, email)
  - from: ${model.profile.number} != null AND NOT (${model.profile.mail} OR ${model.profile.social})
  - map:
    - true: login
    - false: email
- showError: boolean
  - from: ${rule.notice} = email AND ${model.profile.failed}
