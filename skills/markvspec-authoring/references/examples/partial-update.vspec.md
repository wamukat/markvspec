---
id: SCR-PARTIAL-UPDATE
type: screen
title: Partial Update
route: /partial-update
locale: en
references:
  partials:
    PRT-SUMMARY: ./summary.partial.vspec.md
---

# SCR-PARTIAL-UPDATE Partial Update

Refresh the summary without replacing the page. The screen owns the request.
The partial owns the content shown inside the result area for each state.

## States

- idle*
- loading
- loaded
- load-error

## Layout: desktop

### L1:L-Page Partial update page

- stack
- gap: md

#### Items

- E-Title
- E-RefreshButton
- L-ResultArea

### L2:L-ResultArea Result area

- stack
- partial:
  - id: PRT-SUMMARY
  - states:
    - idle: empty
    - loading: refreshing
    - loaded: ready
    - load-error: failed

## Elements

### 1:E-Title Heading

- level: 1
- label: Latest summary

### 2:E-RefreshButton Button

- label: Refresh
- variant: secondary
- action: A-RefreshSummary
- disabled when: loading

## Actions

### A1:A-RefreshSummary Refresh summary

#### From
- idle
- loaded
- load-error

#### P1: Process Request summary
- request:
  - method: GET
  - path: /summary
- case: sent
  - state: loading
  - stop
- case: send-failed
  - state: load-error
  - stop

### A2:A-HandleSummaryResponse Handle summary response

#### From
- loading

#### P1: Process Apply summary response
- receive:
  - response: A-RefreshSummary.P1.response
- case: success
  - response: 200 partial HTML
  - state: loaded
  - display:
    - target: L-ResultArea
    - partial: PRT-SUMMARY
  - stop
- case: failure
  - response: 5xx or timeout
  - state: load-error
  - stop

## Preview Scenarios

### loaded-after-refresh

- state: loaded
- cases:
  - A-HandleSummaryResponse.P1.success

### refresh-error

- state: load-error
- cases:
  - A-HandleSummaryResponse.P1.failure
