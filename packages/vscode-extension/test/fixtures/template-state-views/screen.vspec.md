---
id: SCR-PROFILE
type: screen
title: Profile
locale: en
template:
  id: TPL-SEARCH
  src: ./shell.vspec.md
---

# SCR-PROFILE Profile

## States

- idle*
- saving

## Slot: main

### L-Profile Profile

- stack

#### Items

- E-Status
- "Name": E-Name

## Elements

### E-Status Text

- value: Ready
- visible when: idle

### E-Name Input

- label: Name

## History

### 1.2.3

- date: 2026-05-21
- author: Screen Author
- Screen revision.
