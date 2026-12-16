---
id: SCR-LISTING
type: screen
title: Listing
route: /listing
locale: en
---

# SCR-LISTING Listing

## States

- ready*

## Layout: desktop

### L-Page Listing

- stack

#### Items

- E-Title

## Elements

### E-Title Heading

- level: 1
- label: Listing

## Entry Points

### GET route

- params:
  - page:
    - target: ${model.検索条件.ページ番号}
    - on missing: 1
    - validation: V-Page
    - replace:
      - 0: 1
  - sortJoken:
    - target: ${model.検索条件.順序}
    - on missing: "0"
    - on blank: "0"
    - trim: true
  - usageStatus:
    - target: ${model.検索条件.利用状態}
    - on missing: null
    - on blank: null
    - validation: V-Status
  - restoreInput:
    - type: boolean
    - on missing: false

## Screen Data

- 検索条件: object
  - source: GET route
  - scope: Listing
  - fields:
    - ページ番号: integer
    - 順序: string
    - 利用状態: string

## Validations

### V-Page Page number

- target: ${entry.page}
- check: digits, input 0..2147483647, final 1..2147483647
- message: Invalid page

### V-Status Usage status

- target: ${entry.usageStatus}
- check: nullable, one of 0|1
- message: Invalid status
