---
id: SCR-LANTERN-OBSERVATORY
type: screen
title: Reserve a telescope session
locale: en
---

# SCR-LANTERN-OBSERVATORY Reserve a telescope session

At the fictional Lantern Ridge Observatory, visitors choose a telescope session.
The planning screen checks whether the dome can operate. Before reserving a
session, the observatory checks again because conditions may have changed.

## States

- schedule*
- plan
- reserved
- session-error
- schedule-error

## Layout: desktop

### L1:L-Session Telescope session

- stack

#### Items

- E-Title
- E-Plan
- E-Reserve
- E-Reserved
- E-SessionError
- E-Recheck
- E-ScheduleError

## Elements

### E-Title Heading

- level: 1
- label: Lantern Ridge Observatory

### E-Plan Button

- label: Check observing conditions
- visible when: schedule
- action: A-Plan

### E-Reserve Button

- label: Reserve this session
- visible when: plan
- action: A-Reserve

### E-Reserved Paragraph

- text: Your telescope session is reserved.
- visible when: reserved

### E-SessionError Banner

- tone: danger
- text: This session could not be reserved. Check the observing conditions again.
- visible when: session-error

### E-Recheck Button

- label: Recheck this session
- visible when: session-error
- action: A-Plan

### E-ScheduleError Banner

- tone: danger
- text: This session has been removed from the schedule. Choose another session.
- visible when: schedule-error

## Actions

### A3:A-Plan Check observing conditions

#### From

- schedule
- session-error

#### P1: Process Read selected session

- case: selected
  - description: Read the session key from the schedule row or the session being rechecked.
  - continue

#### P2: Process Request observing plan

- request:
  - method: GET
  - path: /observatory/sessions/plan
- check: R-DomeReadiness
  - when: After the observatory receives a fresh sensor snapshot.
  - passed: Show an observing plan for the selected session.
  - violation: Include the first failed readiness check in the response.
- case: sent
  - continue

#### P3: Process Show observing plan response

- receive:
  - response: A-Plan.P2.response
- case: success
  - description: Show the observing plan and offer to reserve the session.
  - state: plan
  - stop
- case: failure
  - includes violation: R-DomeReadiness
  - description: If the session is still scheduled, show the failure beside that session. The reason may be a failed readiness check or a missing sensor snapshot (SIGNAL).
  - state: session-error
  - stop
- case: removed
  - includes violation: R-DomeReadiness
  - description: If the session was removed while the plan was being checked, show a schedule notice. A failed readiness check may also be present in the response.
  - state: schedule-error
  - stop

### A5:A-Reserve Reserve the session

#### From

- plan

#### P1: Process Request reservation

- request:
  - method: POST
  - path: /observatory/sessions/reserve
- case: live
  - description: Read a new snapshot from the dome sensors. If the sensors cannot provide one, return SIGNAL.
  - check: R-DomeReadiness
    - when: When the new sensor snapshot arrives, before writing the reservation.
    - passed: Record the reservation while the dome controller permits observing.
    - violation: Return the first readiness failure and leave the schedule available.
  - continue
- case: paused
  - description: If staff have suspended observing for the night, return PAUSE before reading the sensors.
  - continue

#### P2: Process Show reservation response

- receive:
  - response: A-Reserve.P1.response
- case: success
  - description: Show that the telescope session is reserved.
  - state: reserved
  - stop
- case: failure
  - includes violation: R-DomeReadiness
  - description: Show the failed session. A missing sensor snapshot returns SIGNAL. The controller may report SHUTTER after a successful check if the cover locks before the reservation is recorded. Both that response and a cover check violation display COVER. An observing suspension (PAUSE) also reaches this case.
  - state: session-error
  - stop

## Preview Scenarios

### plan-session-error

- state: session-error
- cases:
  - A-Plan.P3.failure

### plan-schedule-error

- state: schedule-error
- cases:
  - A-Plan.P3.removed

### reservation-session-error

- state: session-error
- cases:
  - A-Reserve.P2.failure

## Business Rules

### R4:R-DomeReadiness Dome readiness

- description: Evaluate the sensor snapshot for the dome assigned to the session.
- first violation:
  - R-Wind
  - R-Twilight
  - R-Cover
- effect: Use the first violated rule's message code as the reason the session cannot proceed.

### R5:R-Wind High wind

- when: The highest gust recorded in the last minute is at least 12 metres per second.
- message: GUST

### R6:R-Twilight Sky too bright

- when: The Sun is less than 8 degrees below the horizon at the start of the session.
- message: GLOW

### R7:R-Cover Protective cover locked

- when: The sensor still reports the protective cover is locked.
- message: COVER
