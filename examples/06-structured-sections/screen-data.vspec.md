---
id: SCR-REGISTRATION
type: screen
title: Registration
locale: en
---

# SCR-REGISTRATION Registration

## States

- ready*
- submitted

## Layout: desktop

### L-Page Registration

- stack

#### Items

- E-Send

## Elements

### E-Send Button

- label: Submit
- action: A-Send

## Actions

### A-Send Submit registration

#### Data

- 登録入力: object
  - source: Registration form
  - scope: ready
  - fields:
    - mailAddressPc: string
    - consent: boolean

#### From

- ready

#### P1: Process Submit

- request:
  - method: POST
  - path: /registration
  - params:
    - email: ${model.登録入力.mailAddressPc}
    - consent: ${model.登録入力.consent}
- case: sent
  - state: submitted

## Screen Data

- 完了情報: object
  - source: Registration response
  - scope: After successful registration
  - fields:
    - number: integer
    - message: string
