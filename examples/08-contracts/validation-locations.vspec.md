---
id: SCR-VALIDATION-LOCATIONS
type: screen
title: Where pickup code checks run
locale: en
---

# SCR-VALIDATION-LOCATIONS Where pickup code checks run

Compare explicit client and server locations with an omitted location in all three validation sections. In the actions, A1 shows which checks run before and after the POST. The required check is also referenced by A2.

## States

- ready*

## Layout: desktop

### L1:L-Page Pickup code form

- stack

#### Items

- E-Title
- "Pickup code": E-Code
- "Confirm pickup code": E-RepeatCode
- E-Check
- E-Submit

## Elements

### E-Title Heading

- level: 1
- label: Pickup code

### E-Code Input

- label: Pickup code

### E-RepeatCode Input

- label: Confirm pickup code

### E-Check Button

- label: Check required field
- action: A-QuickCheck

### E-Submit Button

- label: Submit codes
- action: A-Submit

## Actions

### A1:A-Submit Submit pickup code

#### From
- ready

#### P1: Process Check locally before submitting

- validations for field: E-Code
  - first violation:
    - V-CodeRequired
    - V-CodePrefix
    - V-CodeMatches
- case: invalid
  - description: If any check fails, show the message for the first failure by E-Code and finish before the POST.
  - stop
- case: valid
  - continue

#### P2: Process Send the code

- request:
  - method: POST
  - path: /demo/pickup
  - params:
    - code: E-Code.value
    - repeatedCode: E-RepeatCode.value
- case: sent
  - continue

#### P3: Process Check the received values

- validations for field: E-Code
  - first violation:
    - V-CodeFormat
    - V-RepeatMatches
    - V-CodeAvailable
- case: invalid
  - description: If any check fails, return HTTP 400 with the first error and show it by E-Code.
  - stop
- case: valid
  - description: Accept the code.
  - stop

### A2:A-QuickCheck Check the required field

#### From
- ready

#### P1: Process Check the code without sending it

- validations for field: E-Code
  - first violation:
    - V-CodeRequired
- case: invalid
  - display:
    - target: E-Code.error
    - message: V-CodeRequired.messages
  - stop
- case: valid
  - stop

## Field Validations

### V1:V-CodeRequired Pickup code required

- target: E-Code
- run: client
- when: When submitting or requesting a required-field check.
- check: Require a pickup code.
- message: Enter the pickup code.

### V2:V-CodeFormat Pickup code format

- target: code
- run: server
- when: After receiving the POST.
- check: Require a P followed by four ASCII digits.
- rules:
  - The received value is outside the required format
    - error code: DEMO-CODE-FORMAT

### V3:V-RepeatRequired Confirmation code required

- target: E-RepeatCode
- check: Require a confirmation value.

## Cross-field Validations

### V4:V-CodeMatches Match the confirmation before sending

- target: E-Code
- inputs:
  - E-Code
  - E-RepeatCode
- run: client
- check: Require the two entered codes to match.
- message: The two codes differ.

### V5:V-RepeatMatches Match the received codes

- target: E-Code
- inputs:
  - E-Code
  - E-RepeatCode
- run: server
- when: After receiving the POST, including a direct submission.
- check: Require the two received codes to match.
- message: The confirmation differs from the submitted code.

### V6:V-PrefixMatches Match the two prefixes

- target: E-RepeatCode
- inputs:
  - E-Code
  - E-RepeatCode
- when: When both codes are present.
- check: Require matching first characters.
- message: Both codes must start with the same letter.

## Validations

### V7:V-CodePrefix Pickup code prefix

- target: E-Code
- run: client
- check: Require a prefix of P.
- messages:
  - The code must start with P.
  - Check the code on your pickup notice.

### V8:V-CodeAvailable Pickup code availability

- target: E-Code
- run: server
- when: While pickup is open.
- check: Require an unused code issued for this pickup.
- message: This code cannot be accepted.

### V9:V-CodeReadable Pickup code readability

- target: E-Code
- when: When a code was copied from a printed notice.
- check: Verify that each copied character is legible.
- message: Check the printed code again.
