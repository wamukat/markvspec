---
id: TPL-BOARD
type: template
title: Board navigation
locale: en
---

# TPL-BOARD Board navigation

## States

- closed*
- expanded

## Layout: desktop

### L-Frame Board frame

- stack

#### Items

- E-Visitor
- E-Account
- E-Menu
- E-MenuContent
- slot: content

## Slots

### content Board content

- required

## Elements

### E-Visitor Text

- value: Sign in
- hidden when: ${view.member}

### E-Account Text

- value: Account
- visible when: ${view.member}

### E-Menu Button

- label: Menu
- action: A-Expand

### E-MenuContent Text

- value: Help and settings
- visible when: expanded

## Actions

### A-Expand Open the menu

#### From

- closed

#### P1: Process Expand

- case: open
  - state: expanded

## View Context

### member

- type: boolean
- scope: shared
- values:
  - true
  - false

## View Context Samples

### default

- ${view.member}: true

## Preview Scenarios

### show-menu

- state: expanded
- cases:
  - A-Expand.P1.open
