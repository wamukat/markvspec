---
id: SCR-QUESTIONS
type: screen
title: Question options
locale: en
---

# SCR-QUESTIONS Question options

## States

- ready*

## Layout: desktop

### L-Page Question options

- stack

#### Items

- E-QuestionId
- E-OptionId
- E-OptionLabel
- E-Selected
- E-Save

## Elements

### E-QuestionId Input

- label: Question ID
- source: data
- src: ${data.questions[].id}

### E-OptionId Input

- label: Option ID
- source: data
- src: ${data.questions[].options[].id}

### E-OptionLabel Input

- label: Option label
- source: data
- src: ${data.questions[].options[].label}

### E-Selected Checkbox

- label: Selected
- source: data
- src: ${data.questions[].options[].selected}

### E-Save Button

- label: Save
- action: A-Save

## Actions

### A-Save Save

#### From
- ready

#### P1: Process Save

- request:
  - method: POST
  - path: /questions
  - params:
    - questions[].id: E-QuestionId.value
    - questions[].options[].id: E-OptionId.value
    - questions[].options[].label: E-OptionLabel.value
    - questions[].options[].selected: "1"
      - send when: E-Selected.checked
- case: sent
  - stop
