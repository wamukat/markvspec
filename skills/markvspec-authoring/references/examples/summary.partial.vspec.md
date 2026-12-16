---
id: PRT-SUMMARY
type: partial
title: Summary
route: /summary
locale: en
---

# PRT-SUMMARY Summary

## States

- empty*
- refreshing
- ready
- failed

## Layout: desktop

### L1:L-SummaryPanel Summary panel

- stack

#### Items

- E-EmptyHint
- E-LoadingText
- E-SummaryText
- E-LoadErrorBanner

## Elements

### 1:E-EmptyHint Paragraph

- text: Select Refresh to load the summary.
- visible when: empty

### 2:E-LoadingText Text

- text: Refreshing the summary…
- visible when: refreshing

### 3:E-SummaryText Paragraph

- text: The latest summary is ready.
- visible when: ready

### 4:E-LoadErrorBanner Banner

- tone: danger
- text: Summary could not be refreshed.
- visible when: failed
