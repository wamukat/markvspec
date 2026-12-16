---
id: PRT-LIST
type: partial
title: List
default-state: empty
---

# PRT-LIST List

## States

- loaded*
- empty

## Layout: desktop

### L9:L-Rows Rows

- stack

#### Items

- E-List
- E-Empty

## Elements

### 91:E-List Table

- source: data
- src: ${data.records}
- sample rows:
  - row:
    - Label: First record
- visible when: loaded

### 93:E-Empty Text

- value: No records
- visible when: empty

## Preview Scenarios

### loaded

- samples:
  - E-List:
    - rows:
      - row:
        - Label: First record
      - row:
        - Label: Second record

### empty

- samples:
  - E-Empty: No records available

## Notes

Standalone details only.
