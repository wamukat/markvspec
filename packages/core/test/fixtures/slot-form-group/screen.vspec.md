---
id: SCR-CHANGE-ACCESS-CODE
type: screen
title: Change access code
locale: en
template:
  id: TPL-FORM-SHELL
  src: ./shell.vspec.md
---

# SCR-CHANGE-ACCESS-CODE Change access code

## States

- loaded*
- error

## Slot: content

### L1:L-Form Change form

- stack
- gap: md

#### Items

- L-CurrentRegion
- L-NewRegion
- E-Submit

### L2:L-CurrentRegion Current access code

- stack

#### Items

- L-CurrentControl

### L3:L-CurrentControl Current access code input

- row

#### Items

- "Current access code": E-CurrentCode

### L4:L-NewRegion New access code

- stack

#### Items

- L-NewControl
- E-NewCodeError

### L5:L-NewControl New access code input

- row

#### Items

- "New access code": E-NewCode

## Elements

### 1:E-CurrentCode Input

- label: Current access code
- type: password

### 2:E-NewCode Input

- label: New access code
- type: password
- placeholder: Enter a new access code

### 3:E-NewCodeError Text

- value: The new access code matches the current one.
- tone: danger
- visible when: error

### 4:E-Submit Button

- label: Change
- variant: primary
- action: A-Submit

## Form Groups

### F1:F-Change Change form

- fields:
  - E-CurrentCode
  - E-NewCode

## Actions

### A1:A-Submit Check the access codes

#### From

- loaded
- error

#### P1: Process Check submitted codes

- case: correlation-validation-error
  - description: V-Change failed.
  - state: error
  - display:
    - target: L-NewRegion
    - element: E-NewCodeError
  - stop
- case: valid
  - description: V-Change passed.
  - state: loaded
  - stop

## Preview Scenarios

### matching-codes

- state: error
- cases:
  - A-Submit.P1.correlation-validation-error

## Cross-field Validations

### V5:V-Change New access code differs from current access code

- target: F-Change
- run: server
- inputs:
  - E-CurrentCode
  - E-NewCode
- check: The new access code differs from the current access code.
- message: The new access code matches the current one.
