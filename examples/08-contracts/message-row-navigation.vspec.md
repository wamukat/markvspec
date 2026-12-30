---
id: SCR-MESSAGE-ROW-NAVIGATION
type: screen
title: Open a message from its row
locale: en
---

# SCR-MESSAGE-ROW-NAVIGATION Open a message from its row

On the mobile list, open the second of two messages titled Inquiry. Follow the clicked row’s number from A3.P1 to the path for MSG02.

## States

- loaded*
- loaded-no-pager
- panel-loading
- empty
- panel-error

## Layout: desktop

### L1:L-Page Messages

- stack

#### Items

- E-Title
- E-MessageTable
- E-NextPage
- E-Loading
- E-Empty
- E-PanelError

## Layout: mobile

### L1:L-Page Messages

- stack

#### Items

- E-Title
- L-MobileMessage
- E-NextPage
- E-Loading
- E-Empty
- E-PanelError

### L2:L-MobileMessage Message card

- stack
- visible when: loaded
- visible when: loaded-no-pager
- visible when: panel-loading
- repeat:
  - src: ${view.messageList.messages}

#### Items

- E-MessageNo
- E-MessageTitle
- E-MessageTime
- E-DetailLink

## Elements

### E-Title Heading

- level: 1
- label: Messages

### E-MessageTable Table

- visible when: loaded
- visible when: loaded-no-pager
- visible when: panel-loading
- description: The wide layout presents the number, title, date and details column. The details cell contains explanatory text. The Table does not place the E-DetailLink element, so its clicked-row origin is unverified in desktop.
- Columns:
  - messageNo: Number
  - title: Title
  - sentAt: Sent at
  - details: Details

### E-MessageNo Text

- text: ${row.messageNo}

### E-MessageTitle Text

- text: ${row.title}

### E-MessageTime Text

- text: ${row.sentAt}

### E-DetailLink Link

- label: Open details
- action: A-ReadThreadItem

### E-NextPage Link

- label: Next page
- href: /messages?page=2
- visible when: loaded
- visible when: panel-loading

### E-Loading Text

- text: Refreshing messages…
- visible when: panel-loading

### E-Empty Text

- text: There are no messages.
- visible when: empty

### E-PanelError Banner

- tone: danger
- text: Messages could not be loaded.
- visible when: panel-error

## Actions

### A3:A-ReadThreadItem Open details

#### From

- loaded
- loaded-no-pager
- panel-loading

#### P1: Process Open the message detail

- row from: E-DetailLink
- case: selected
  - description: Open the detail in the same tab. For the second Inquiry, clicking or pressing Enter uses the row number MSG02 and opens /messages/MSG02. While refreshing, the link still uses its original row even if a newer response replaces the list after activation.
  - navigate: /messages/{messageNo}
  - params:
    - messageNo: ${row.messageNo}
  - stop

## Preview Scenarios

### loaded

- samples:
  - L-MobileMessage:
    - rows:
      - row:
        - messageNo: MSG01
        - title: Inquiry
        - sentAt: 2026-08-10 09:00
      - row:
        - messageNo: MSG02
        - title: Inquiry
        - sentAt: 2026-08-11 09:00
  - E-MessageTable:
    - rows:
      - row:
        - messageNo: MSG01
        - title: Inquiry
        - sentAt: 2026-08-10 09:00
        - details: Open details
      - row:
        - messageNo: MSG02
        - title: Inquiry
        - sentAt: 2026-08-11 09:00
        - details: Open details

### loaded-no-pager

- samples:
  - L-MobileMessage:
    - rows:
      - row:
        - messageNo: MSG01
        - title: Inquiry
        - sentAt: 2026-08-10 09:00
      - row:
        - messageNo: MSG02
        - title: Inquiry
        - sentAt: 2026-08-11 09:00
  - E-MessageTable:
    - rows:
      - row:
        - messageNo: MSG01
        - title: Inquiry
        - sentAt: 2026-08-10 09:00
        - details: Open details
      - row:
        - messageNo: MSG02
        - title: Inquiry
        - sentAt: 2026-08-11 09:00
        - details: Open details

### panel-loading

- samples:
  - L-MobileMessage:
    - rows:
      - row:
        - messageNo: MSG01
        - title: Inquiry
        - sentAt: 2026-08-10 09:00
      - row:
        - messageNo: MSG02
        - title: Inquiry
        - sentAt: 2026-08-11 09:00
  - E-MessageTable:
    - rows:
      - row:
        - messageNo: MSG01
        - title: Inquiry
        - sentAt: 2026-08-10 09:00
        - details: Open details
      - row:
        - messageNo: MSG02
        - title: Inquiry
        - sentAt: 2026-08-11 09:00
        - details: Open details

### loading-without-previous-rows

A request is pending and has no previous message rows. The list supplies no details link.

- state: panel-loading
- samples:
  - L-MobileMessage:
    - rows: []
  - E-MessageTable:
    - rows: []

## Notes

Only the message number is passed to the detail route. Read status is decided by the detail screen. Paging is independent of the message row.
