---
id: SCR-PARENT
type: screen
title: Parent
template:
  id: TPL-SHELL
  src: ./shell.vspec.md
references:
  partials:
    PRT-LIST: ./children/list.vspec.md
---

# SCR-PARENT Parent

## States

- content-loaded*
- content-empty
- hidden
- fallback

## Slot: content

### L1:L-Content Content

- stack
- hidden when: hidden
- partial:
  - id: PRT-LIST
  - states:
    - content-loaded: loaded
    - content-empty: empty
