---
id: SCR-PARTS
type: screen
title: Registration controls
locale: en
---

# SCR-PARTS Registration controls

## States

- ready*

## Layout: desktop

### L-Page Controls

- stack

#### Items

- E-RadioGroup
- E-Select
- E-CheckboxGroup
- E-MultiSelect
- E-Checkbox
- E-Switch
- E-Input
- E-Textarea
- E-NumberInput
- E-DateInput
- E-DatePicker
- E-TimeInput
- E-FileInput
- E-FileUpload
- E-Button
- E-Link
- E-ActionMenu
- E-Spinner
- E-Banner
- E-Toast
- E-Badge
- E-Dialog
- E-Tooltip
- E-Popover
- E-Tabs
- E-Accordion
- E-Disclosure
- E-Heading
- E-Text
- E-Paragraph
- E-Image
- E-Icon
- E-Divider
- E-List
- E-Table

### L-Plan Plan

- stack

#### Items

- E-Text

### L-Pay Pay

- stack

#### Items

- E-Text

### L-Gift Gift

- stack

#### Items

- E-Text

### L-Note Note

- stack

#### Items

- E-Text

### L-Detail Detail

- stack

#### Items

- E-Text

## Elements

### E-RadioGroup RadioGroup

- initial value: Monthly
- options:
  - Monthly
  - Yearly

### E-Select Select

- initial value: Yearly
- options:
  - Monthly
  - Yearly

### E-CheckboxGroup CheckboxGroup

- initial value: Email
- options:
  - Email
  - App

### E-MultiSelect MultiSelect

- initial value: Basic
- options:
  - Basic
  - Advanced
  - Professional

### E-Checkbox Checkbox

- label: I agree to the terms

### E-Switch Switch

- label: Auto-renew
- initial value: true

### E-Input Input

- type: email
- placeholder: name@example.com

### E-Textarea Textarea

- rows: 3
- placeholder: Requests

### E-NumberInput NumberInput

- min: 1
- max: 10
- step: 1
- initial value: 2

### E-DateInput DateInput

- min: 2026-01-01
- initial value: 2026-04-01

### E-DatePicker DatePicker

- initial value: 2026-04-01

### E-TimeInput TimeInput

- initial value: 09:30

### E-FileInput FileInput

- accept: .pdf

### E-FileUpload FileUpload

- accept: .png
- multiple

### E-Button Button

- label: Edit registration
- variant: primary
- action: A-Edit

### E-Link Link

- label: Terms
- href: https://example.com/terms

### E-ActionMenu ActionMenu

- label: Actions
- open when: ready
- items:
  - Edit
    - action: A-Edit

### E-Spinner Spinner

- label: Sending

### E-Banner Banner

- tone: warning
- text: Check your email address

### E-Toast Toast

- text: Saved
- duration: short
- placement: top-right

### E-Badge Badge

- text: Received
- tone: success

### E-Dialog Dialog

- title: Confirm registration
- content: You selected yearly billing.
- actions: E-Button

### E-Tooltip Tooltip

- anchor: E-Input
- placement: top
- text: Enter your contact details

### E-Popover Popover

- anchor: E-Button
- placement: bottom-start
- text: You can edit this later

### E-Tabs Tabs

- items:
  - Plan
    - panel: L-Plan
    - active when: ready
  - Payment
    - panel: L-Pay

### E-Accordion Accordion

- items:
  - Benefits
    - panel: L-Gift
    - open when: ready
  - Notes
    - panel: L-Note

### E-Disclosure Disclosure

- label: Details
- panel: L-Detail
- open when: ready

### E-Heading Heading

- level: 2
- text: Registration

### E-Text Text

- text: Annual plan

### E-Paragraph Paragraph

- text: Check your registration. Go back to correct any mistakes.

### E-Image Image

- src: plan.png
- alt: Plan comparison

### E-Icon Icon

- name: user-round
- label: Subscriber

### E-Divider Divider

### E-List List

- items: Verify identity, Confirm contact details

### E-Table Table

- source: data
- Columns:
  - plan: Plan
  - fee: Monthly fee
- sample rows:
  - row:
    - plan: Basic
    - fee: 500
  - row:
    - plan: Advanced
    - fee: 800

## Actions

### A-Edit Edit

#### From
- ready

#### P1: Process Show details
- case: success
  - state: ready
