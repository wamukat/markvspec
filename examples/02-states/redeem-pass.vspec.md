---
id: SCR-REDEEM-PASS
type: screen
title: Redeem a Pass
route: /passes/redeem
locale: en
---

# SCR-REDEEM-PASS Redeem a Pass

A single page offers a day pass. Compare the four State Views. A staffed gate
needs a barcode, while a self-service gate can confirm admission immediately.

## States

- detail*
- barcode
- complete
- failed

## Layout: mobile

### L1:L-Page Pass

- stack
- gap: md

#### Items

- E-Title
- E-Details
- E-Redeem
- E-Barcode
- E-Confirmation
- E-Failure

## Elements

### 1:E-Title Heading

- level: 1
- label: Day pass

### 2:E-Details Paragraph

- text: Valid for one museum visit.
- visible when: detail

### 3:E-Redeem Button

- label: Redeem pass
- action: A-Redeem
- visible when: detail

### 4:E-Barcode Text

- label: Show this barcode at the gate
- source: data
- src: ${data.barcode}
- visible when: barcode

### 5:E-Confirmation Paragraph

- text: Admission confirmed.
- visible when: complete

### 6:E-Failure Banner

- tone: danger
- text: Pass expired. Visit the ticket desk.
- visible when: failed

## Actions

### A1:A-Redeem Redeem pass

#### From
- detail

#### P1: Process Check the pass and gate
- server:
  - PassService.redeem()
- case: staffed
  - description: Valid pass at a staffed gate
  - state: barcode
- case: automatic
  - description: Valid pass at a self-service gate
  - state: complete
- case: expired
  - description: Pass is no longer valid at either gate
  - state: failed

## Preview Scenarios

### barcode

- samples:
  - E-Barcode: PASS-042
