---
id: SCR-BOARD
type: screen
title: Bulletin board
locale: en
template:
  id: TPL-BOARD
  src: ./shared-frame.vspec.md
references:
  partials:
    PRT-NEWS: ./shared-news.partial.vspec.md
---

# SCR-BOARD Bulletin board

## States

- ready*
- visitor
  - requires:
    - ${view.member}: false

## Slot: content

### L-Board Bulletin board

- stack

#### Items

- E-Heading
- L-News
- E-Join

### L-News Latest news

- stack
- partial:
  - id: PRT-NEWS
  - states:
    - ready: loaded
    - visitor: loaded

## Elements

### E-Heading Heading

- level: 1
- value: News

### E-Join Text

- value: Join to receive updates
- hidden when: ${view.member}

## View Context Samples

### default

- ${view.member}: true

### public

- ${view.member}: false

## Preview Scenarios

### public-refresh-failed

The visitor opens the menu. Only the news panel shows a refresh error.

- state: ready
- view: public
- template:
  - scenario: show-menu
- partials:
  - L-News:
    - scenario: refresh-failed
