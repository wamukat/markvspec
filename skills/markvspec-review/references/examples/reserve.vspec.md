---
id: SCR-RESERVE
type: screen
title: Reserve a study room
locale: en
---

# SCR-RESERVE Reserve a study room

## States

- idle*
- submitting
- reserved
- empty
  - There are no rooms available.

## Layout: mobile

### L-Page Reservation page

- stack

#### Items

- E-Reserve
- E-NoRooms

## Elements

### E-Reserve Button

- label: Reserve
- action: A-Reserve

### E-NoRooms Paragraph

- text: No rooms are available.
- visible when: there are no rooms available

## Actions

### A-Reserve Reserve a room

#### From

- idle

#### P1: Process Send reservation request

- request:
  - method: POST
  - path: /reservations
- case: sent
  - state: submitting

### A-Receive Read the reservation response

#### From

- submitting

#### P1: Process Read response

- receive:
  - response: A-Reserve.P1.response
- case: success
  - response: 201 reserved
  - state: reserved
- case: empty
  - response: 409 no rooms available
  - state: empty

## Notes

The Reserve button is disabled while the reservation request is pending.

Only patrons with an active library card may reserve a room.

The library is piloting room reservations this semester.

## Open Questions

Should evening reservations have a separate limit?
