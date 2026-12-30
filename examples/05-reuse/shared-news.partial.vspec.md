---
id: PRT-NEWS
type: partial
title: News panel
locale: en
---

# PRT-NEWS News panel

## States

- loaded*
- failed

## Layout: desktop

### L-Panel News panel

- stack

#### Items

- E-Headline
- E-Refresh
- E-Problem

## Elements

### E-Headline Text

- value: Library opens on Monday
- visible when: loaded

### E-Refresh Button

- label: Refresh
- action: A-Refresh

### E-Problem Text

- value: News unavailable
- visible when: failed

## Actions

### A-Refresh Refresh news

#### From

- loaded
- failed

#### P1: Process Check the result

- case: failure
  - state: failed

## Preview Scenarios

### refresh-failed

- state: failed
- cases:
  - A-Refresh.P1.failure
- samples:
  - E-Problem: Refresh failed. Try again.
