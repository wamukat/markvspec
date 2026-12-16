---
id: SCR-PREFERENCES
type: screen
title: Preferences
locale: en
---

# SCR-PREFERENCES Preferences

## States

- ready*

## Layout: desktop

### L-Page Preferences

- stack

#### Items

- E-Id
- E-Name
- E-InterestCheckbox
- E-Save

## Elements

### E-Id Input

- label: ID
- source: data
- src: ${data.interestList[].attrId}

### E-Name Input

- label: Name
- source: data
- src: ${data.interestList[].attrName}

### E-InterestCheckbox Checkbox

- label: Interested
- source: data
- src: ${data.interestList[].interestFlg}

### E-Save Button

- label: Save
- action: A-Save

## Actions

### A-Save Save

#### From
- ready

#### P1: Process Save

- request:
  - method: POST
  - path: /preferences
  - params:
    - interestList[].attrId: E-Id.value
    - interestList[].attrName: E-Name.value
    - interestList[].interestFlg: "1"
      - send when: E-InterestCheckbox.checked
- case: sent
  - stop
