---
id: SCR-REPEATED-QUESTIONS
type: screen
title: Questions and interests
locale: en
---

# SCR-REPEATED-QUESTIONS Questions and interests

Switch between examples to compare question counts, selection modes, and restored choices. The examples provide the prepared display data.

## States

- both*
- questions-only
- interests-only
- empty

## Layout: desktop

### L1:L-Page Preference form

- stack

#### Items

- E-Title
- E-Empty
- L-Question
- E-Interests
- L-Interest
- E-Review

### L2:L-Question One question

- stack
- visible when: both
- visible when: questions-only
- repeat:
  - src: ${data.questionList}
- description: The question list comes from the preference data service. Prepare its rows for display, applying the restore rules when returning to saved input. Use the same required code for the badge and the retained question definition.

#### Items

- E-QuestionText
- E-RequiredBadge
- E-Answer

### L3:L-Interest One interest

- stack
- visible when: both
- visible when: interests-only
- repeat:
  - src: ${data.interestList}
- description: The interest list comes from the same service and is prepared separately, with saved choices applied on restore.

#### Items

- E-InterestCheckbox

## Elements

### E-Title Heading

- level: 1
- label: Questions and interests

### E-Empty Text

- text: There are no questions or interests to answer.
- visible when: empty

### E-QuestionText Text

- text: ${row.questionContent}

### E-RequiredBadge Badge

- label: Required
- visible when: ${row.hissuKbn} = "1"

### E-Answer ChoiceGroup

- multiple when: ${row.multiSelect}
- options:
  - src: ${row.answerOptions}
  - label: answerContent
  - value: answerId
  - selected: defaultSelected

### E-Interests Heading

- level: 2
- label: Interests
- visible when: both
- visible when: interests-only

### E-InterestCheckbox Checkbox

- label: ${row.attrName}
- checked: ${row.selected}

### E-Review Button

- label: Review
- variant: primary
- disabled when: empty

## Form Groups

### F-Preferences Questions and interests

- fields:
  - E-Answer
  - E-InterestCheckbox

## Preview Scenarios

### questions-one

- state: questions-only
- samples:
  - L-Question:
    - rows:
      - row:
        - questionId: Q-TRAVEL
        - questionContent: Usual transport
        - hissuKbn: "1"
        - multiSelect: false
        - answerOptions:
          - row:
            - answerId: A
            - answerContent: Walk
            - defaultSelected: true
          - row:
            - answerId: B
            - answerContent: Bicycle
            - defaultSelected: false
  - L-Interest:
    - rows: []

### questions-two-single

- state: questions-only
- samples:
  - L-Question:
    - rows:
      - row:
        - questionId: Q-TRAVEL
        - questionContent: Usual transport
        - hissuKbn: "1"
        - multiSelect: false
        - answerOptions:
          - row:
            - answerId: A
            - answerContent: Walk
            - defaultSelected: true
          - row:
            - answerId: B
            - answerContent: Bicycle
            - defaultSelected: false
      - row:
        - questionId: Q-TIME
        - questionContent: Best time to visit
        - hissuKbn: "0"
        - multiSelect: false
        - answerOptions:
          - row:
            - answerId: A
            - answerContent: Morning
            - defaultSelected: true
          - row:
            - answerId: B
            - answerContent: Afternoon
            - defaultSelected: false
  - L-Interest:
    - rows: []

### questions-mixed

- state: questions-only
- samples:
  - L-Question:
    - rows:
      - row:
        - questionId: Q-TRAVEL
        - questionContent: Usual transport
        - hissuKbn: "1"
        - multiSelect: false
        - answerOptions:
          - row:
            - answerId: A
            - answerContent: Walk
            - defaultSelected: true
          - row:
            - answerId: B
            - answerContent: Bicycle
            - defaultSelected: false
      - row:
        - questionId: Q-FACILITIES
        - questionContent: Facilities you use
        - hissuKbn: "0"
        - multiSelect: true
        - answerOptions:
          - row:
            - answerId: A
            - answerContent: Gym
            - defaultSelected: true
          - row:
            - answerId: B
            - answerContent: Library
            - defaultSelected: false
          - row:
            - answerId: C
            - answerContent: Library
            - defaultSelected: true
          - row:
            - answerId: D
            - answerContent: Pool
            - defaultSelected: false
          - row:
            - answerId: E
            - answerContent: Meeting room
            - defaultSelected: false
  - L-Interest:
    - rows: []

### interests-example

- state: interests-only
- samples:
  - L-Question:
    - rows: []
  - L-Interest:
    - rows:
      - row:
        - attrId: I-GARDEN
        - attrName: Gardening
        - selected: false
      - row:
        - attrId: I-PHOTO
        - attrName: Photography
        - selected: true

### both-lists

- state: both
- samples:
  - L-Question:
    - rows:
      - row:
        - questionId: Q-TRAVEL
        - questionContent: Usual transport
        - hissuKbn: "1"
        - multiSelect: false
        - answerOptions:
          - row:
            - answerId: A
            - answerContent: Walk
            - defaultSelected: true
          - row:
            - answerId: B
            - answerContent: Bicycle
            - defaultSelected: false
      - row:
        - questionId: Q-FACILITIES
        - questionContent: Facilities you use
        - hissuKbn: "0"
        - multiSelect: true
        - answerOptions:
          - row:
            - answerId: A
            - answerContent: Gym
            - defaultSelected: true
          - row:
            - answerId: B
            - answerContent: Library
            - defaultSelected: false
          - row:
            - answerId: C
            - answerContent: Library
            - defaultSelected: true
          - row:
            - answerId: D
            - answerContent: Pool
            - defaultSelected: false
          - row:
            - answerId: E
            - answerContent: Meeting room
            - defaultSelected: false
  - L-Interest:
    - rows:
      - row:
        - attrId: I-GARDEN
        - attrName: Gardening
        - selected: false
      - row:
        - attrId: I-PHOTO
        - attrName: Photography
        - selected: true

### none

- state: empty
- samples:
  - L-Question:
    - rows: []
  - L-Interest:
    - rows: []

### restored

- state: both
- samples:
  - L-Question:
    - rows:
      - row:
        - questionId: Q-FACILITIES
        - questionContent: Facilities you use
        - hissuKbn: "0"
        - multiSelect: true
        - answerOptions:
          - row:
            - answerId: C
            - answerContent: Library
            - defaultSelected: false
          - row:
            - answerId: A
            - answerContent: Gym
            - defaultSelected: false
          - row:
            - answerId: B
            - answerContent: Library
            - defaultSelected: false
          - row:
            - answerId: F
            - answerContent: Studio
            - defaultSelected: false
          - row:
            - answerId: D
            - answerContent: Pool
            - defaultSelected: false
      - row:
        - questionId: Q-NEWS
        - questionContent: News frequency
        - hissuKbn: "1"
        - multiSelect: false
        - answerOptions:
          - row:
            - answerId: A
            - answerContent: Monthly
            - defaultSelected: true
          - row:
            - answerId: B
            - answerContent: Quarterly
            - defaultSelected: false
  - L-Interest:
    - rows:
      - row:
        - attrId: I-PHOTO
        - attrName: Photography
        - selected: false
      - row:
        - attrId: I-MUSIC
        - attrName: Music
        - selected: true

### unknown-values

- state: both
- samples:
  - L-Question:
    - rows:
      - row:
        - questionId: Q-DRAFT
        - questionContent: Preferred activities
        - hissuKbn: 1
        - answerOptions:
          - row:
            - answerId: A
            - answerContent: Reading
          - row:
            - answerId: B
            - answerContent: Walking
            - defaultSelected: false
      - row:
        - questionId: Q-NO-OPTIONS
        - questionContent: Upcoming activities
        - hissuKbn: "0"
        - multiSelect: false
        - answerOptions: []
  - L-Interest:
    - rows:
      - row:
        - attrId: I-GARDEN
        - attrName: Gardening
      - row:
        - attrId: I-PHOTO
        - attrName: Photography
        - selected: false

### unspecified-lists

- state: both
- samples:
  - E-Title: Questions and interests

## Business Rules

### R1:R-PrepareRows Prepare the lists for display

- description: Drop a candidate only when both its ID and label are blank. Drop a question only when its ID and text are both blank and no candidates remain. Drop an interest if both its attribute ID and label are blank.
- description: The string "1" in the input type code means multiple choice. Every other input type code means single choice. The string "1" in the required code means required.
- description: A candidate starts selected when its selection flag is "1" or is "true" in any letter case. An interest starts selected only when its flag is "1".

### R2:R-RestoreInput Restore saved choices by ID

- description: For each existing question, replace its defaults with the saved candidate IDs for that question. Keep an empty selection empty. A newly added candidate in an existing question stays unselected if its ID was not saved. Use the default selections for a new question ID. If saved entries share an ID, use the last entry.
- description: For each existing interest, apply the saved selection or deselection for that attribute ID. Use the default for a new attribute ID.

## Notes

In `restored`, all answers to the facilities question were cleared. Its candidates have been reordered, the meeting room was removed, and the studio was added unselected. The transport question was removed, and the news question is new with its initial choice selected. The saved choice for photography is off, gardening is gone, and music is a new interest with its initial choice on.

The Review button is disabled only in the empty state. The required badge describes the question definition. Submission and checks after selecting Review are defined in the submission flow.
