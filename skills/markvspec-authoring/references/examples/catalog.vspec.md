---
id: SCR-CATALOG
type: screen
title: Catalog
route: /catalog
locale: en
---

# SCR-CATALOG Catalog

## States

- before-load+
- loading*
- loaded
- failed

## Layout: desktop

### L-Page Catalog

- stack

#### Items

- E-Title
- E-Filter
- E-Page

## Elements

### E-Title Heading

- level: 1
- label: Catalog

### E-Filter Button

- label: Apply selected status
- visible when: loaded
- action: A-Filter

### E-Page Button

- label: Go to selected page
- visible when: loaded
- action: A-Page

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

## Events

- page.load: A-Prepare

## Actions

### A-Prepare Prepare

#### From
- before-load

#### P1: Process Prepare shell

- server:
  - Check access
- case: allowed
  - state: loading
  - after initial display: A-Content
- case: denied
  - navigate: /signin
  - stop

### A-Content Load content

#### From
- loading

#### P1: Process Load

- request:
  - method: GET
  - path: /content
  - params:
    - page: ${model.検索条件.ページ番号}
    - usageStatus: ${model.検索条件.利用状態}
      - send when: ${model.検索条件.利用状態} != null
- case: sent
  - stop

### A-Receive Show content

#### From
- loading

#### P1: Process Show response

- receive:
  - response: A-Content.P1.response
- case: success
  - response: 200 content
  - state: loaded
  - display:
    - target: L-Page
    - element: E-Title
- case: error
  - response: 400 invalid
  - state: failed

### A-Filter Update panel

#### From
- loaded

#### P1: Process Load panel

- request:
  - method: GET
  - path: /panel
  - params:
    - page: 1
    - usageStatus: ${model.selection.status}
      - send when: ${model.selection.status} != null
- case: sent
  - stop

### A-ReceiveFilter Show panel

#### From
- loaded

#### P1: Process Accept panel

- receive:
  - response: A-Filter.P1.response
- case: success
  - response: 200 panel
  - description: Commit the accepted page and status to the current search. An omitted status means all.
  - display:
    - target: L-Page
    - element: E-Title
- case: error
  - response: 400 invalid
  - description: Keep the previous page and status.
  - stop

### A-Page Update panel

#### From
- loaded

#### P1: Process Load panel

- request:
  - method: GET
  - path: /panel
  - params:
    - page: ${model.selection.page}
    - usageStatus: ${model.検索条件.利用状態}
      - send when: ${model.検索条件.利用状態} != null
- case: sent
  - stop

### A-ReceivePage Show panel

#### From
- loaded

#### P1: Process Accept panel

- receive:
  - response: A-Page.P1.response
- case: success
  - response: 200 panel
  - description: Commit the accepted page and status to the current search. An omitted status means all.
  - display:
    - target: L-Page
    - element: E-Title
- case: error
  - response: 400 invalid
  - description: Keep the previous page and status.
  - stop

## Screen Data

- 検索条件: object
  - source: GET route
  - scope: Catalog
  - fields:
    - ページ番号: integer
    - 順序: string
    - 利用状態: string

- selection: object
  - source: Current user selection before panel response
  - scope: Pending interaction
  - fields:
    - status: string?
    - page: integer

## Validations

### V-Page Page number

- target: ${entry.page}
- check: digits, input 0..2147483647, final 1..2147483647
- message: Invalid page

### V-Status Usage status

- target: ${entry.usageStatus}
- check: nullable, one of 0|1
- message: Invalid status
