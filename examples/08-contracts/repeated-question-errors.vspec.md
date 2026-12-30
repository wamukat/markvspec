---
id: SCR-QUESTIONNAIRE-RESTORE
type: screen
title: Restoring questionnaire answers
route: /questionnaire/entry
locale: en
---

# SCR-QUESTIONNAIRE-RESTORE Restoring questionnaire answers

Open the reordered display example, then compare it with the example where all three questions return. The stored errors refer to question IDs. The entry form also sends every option for each question, including unselected options.

## States

- before-load+
- both*
- questions-only
- interests-only
- empty
- questions-error
- input-error
- definition-changed
- changed-questions
- changed-interests
- changed-empty
- fetch-error

## Layout: desktop

### L1:L-Page Questionnaire form

- stack

#### Items

- E-Title
- E-FetchError
- L-Form

### L2:L-Form Questionnaire form

- stack
- hidden when: fetch-error

#### Items

- E-VersionNotice
- E-Empty
- L-Question
- E-Interests
- L-Interest
- E-Review

### L3:L-Question One question

- stack
- visible when: both
- visible when: questions-only
- visible when: questions-error
- visible when: input-error
- visible when: definition-changed
- visible when: changed-questions
- repeat:
  - src: ${data.questionList}

#### Items

- E-QuestionText
- E-Required
- E-Answer

### L4:L-Interest One interest

- stack
- visible when: both
- visible when: interests-only
- visible when: input-error
- visible when: definition-changed
- visible when: changed-interests
- repeat:
  - src: ${data.interestList}

#### Items

- E-InterestCheckbox

## Layout: mobile

### L1:L-Page Questionnaire form

- stack

#### Items

- E-Title
- E-FetchError
- L-Form

### L2:L-Form Questionnaire form

- stack
- hidden when: fetch-error

#### Items

- E-VersionNotice
- E-Empty
- L-Question
- E-Interests
- L-Interest
- E-Review

### L3:L-Question One question

- stack
- visible when: both
- visible when: questions-only
- visible when: questions-error
- visible when: input-error
- visible when: definition-changed
- visible when: changed-questions
- repeat:
  - src: ${data.questionList}

#### Items

- E-QuestionText
- E-Required
- E-Answer

### L4:L-Interest One interest

- stack
- visible when: both
- visible when: interests-only
- visible when: input-error
- visible when: definition-changed
- visible when: changed-interests
- repeat:
  - src: ${data.interestList}

#### Items

- E-InterestCheckbox

## Elements

### E-Title Heading

- level: 1
- label: Restoring questionnaire answers

### E-FetchError Paragraph

- text: The questionnaire could not be loaded. Please try again.
- tone: danger
- visible when: fetch-error

### E-VersionNotice Paragraph

- text: The questionnaire changed. Please review the new questions and answers.
- tone: warning
- visible when: definition-changed
- visible when: changed-questions
- visible when: changed-interests
- visible when: changed-empty

### E-Empty Text

- value: There are no questions or interests to answer.
- visible when: empty
- visible when: changed-empty

### E-QuestionText Text

- text: ${row.questionContent}

### E-Required Badge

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
- visible when: input-error
- visible when: definition-changed
- visible when: changed-interests

### E-InterestCheckbox Checkbox

- label: ${row.attrName}
- checked: ${row.selected}

### E-Review Button

- label: Review
- variant: primary
- action: A-Review
- disabled when: empty
- disabled when: changed-empty

## Events

- page.load: A-Load

## Actions

### A1:A-Load Open the questionnaire

#### From

- before-load

#### P1: Process Get the lists

- request:
  - method: GET
  - path: /questionnaire/entry
- case: sent
  - description: Look up the signed-in member's current questions and interests once. A successful load replaces the retained definition for this member's session. Prepare the display rows using R2 and restore submitted answers by ID using R3 when returning from an input error.
  - continue

#### P2: Process Restore and display the result

- receive:
  - response: A-Load.P1.response
- case: both
  - response: 200 OK
  - description: Both lists have items and there are no field errors.
  - state: both
  - stop
- case: questions-only
  - response: 200 OK
  - description: Only questions are available and there are no field errors.
  - state: questions-only
  - stop
- case: interests-only
  - response: 200 OK
  - description: Only interests are available and there are no field errors.
  - state: interests-only
  - stop
- case: no-items
  - response: 200 OK
  - description: Both lists are empty and the Review button is disabled.
  - state: empty
  - stop
- case: questions-error
  - response: 400 Required answers missing
  - description: Reload succeeded with questions only. Restore answers and place each saved field error immediately below the answer for its question ID.
  - state: questions-error
  - display:
    - target: E-Answer.error
    - message: V-RequiredQuestion.messages
    - match by: questionId
  - stop
- case: input-error
  - response: 400 Required answers missing
  - description: Reload succeeded with both lists. Restore answers and interests by ID. Place each saved field error immediately below the answer for its question ID.
  - state: input-error
  - display:
    - target: E-Answer.error
    - message: V-RequiredQuestion.messages
    - match by: questionId
  - stop
- case: questions-removed-interests-remain
  - response: 400 Required answers missing
  - description: Reload succeeded and all questions are gone. Only interests remain. The Review button remains available. The old error keys have no matching answer field.
  - state: interests-only
  - display:
    - target: E-Answer.error
    - message: V-RequiredQuestion.messages
    - match by: questionId
  - stop
- case: questions-removed-no-items
  - response: 400 Required answers missing
  - description: Reload succeeded and both lists are now empty. The Review button is disabled. The old error keys have no matching answer field.
  - state: empty
  - display:
    - target: E-Answer.error
    - message: V-RequiredQuestion.messages
    - match by: questionId
  - stop
- case: definition-changed
  - response: 200 OK
  - description: On the first entry GET with a pending definition-change notice, consume the notice and show the current lists with their initial choices. Both lists have items.
  - state: definition-changed
  - stop
- case: changed-questions
  - response: 200 OK
  - description: Consume the same one-time notice. Only questions are available; use their initial choices.
  - state: changed-questions
  - stop
- case: changed-interests
  - response: 200 OK
  - description: Consume the same one-time notice. Only interests are available; use their initial choices.
  - state: changed-interests
  - stop
- case: changed-empty
  - response: 200 OK
  - description: Consume the same one-time notice. Both lists are empty; disable Review.
  - state: changed-empty
  - stop
- case: fetch-failed
  - response: 4xx / 5xx
  - description: Return the retrieval failure status and show the retrieval error. Display the page title and error. The input form is hidden.
  - state: fetch-error
  - stop

### A5:A-Review Send answers for review

#### From

- both
- questions-only
- interests-only
- questions-error
- input-error
- definition-changed
- changed-questions
- changed-interests

#### P1: Process Submit all form data

- request:
  - method: POST
  - path: /questionnaire/entry
  - params:
    - definitionVersion: The version supplied by the entry GET
    - questionList[].questionId: The question's ID
    - questionList[].questionContent: Question text displayed for this ID
    - questionList[].answerOptions[].answerId: ID of each candidate in this question, including unselected candidates
    - questionList[].answerOptions[].answerContent: Label of the same candidate
    - questionList[].chosenOptionIds: E-Answer.value
    - interestList[].attrId: ID of each interest, including unchecked interests
    - interestList[].attrName: Label of the same interest
    - interestList[].interestFlg: "1"
      - send when: E-InterestCheckbox.checked
- case: missing-definition
  - description: If the retained definition is missing, leave the submitted input unsaved and redirect to the entry GET without adding a notice.
  - navigate: /questionnaire/entry
  - stop
- case: definition-changed
  - description: With a retained definition, check V3 before testing whether the definition is empty. For a missing, empty or conflicting version, discard the saved input and field errors, store the one-time notice, and redirect to the entry GET.
  - navigate: /questionnaire/entry
  - stop
- case: empty-definition
  - description: When V3 passes and the retained definition contains no questions or interest IDs, leave the input unsaved and redirect to the entry GET without adding a notice.
  - navigate: /questionnaire/entry
  - stop
- case: sent
  - description: When V3 passes and the retained definition has items, apply R1, retain the resulting input, and run V2.
  - continue

#### P2: Process Use the server validation result

- case: required-violation
  - description: Keep every unanswered required question ID and its message. Return HTTP 302 to the entry GET. The entry GET fetches the lists once and returns HTTP 400 if retrieval succeeds while a field error is present.
  - navigate: /questionnaire/entry
  - stop
- case: valid
  - description: Retain the input for the review GET, even if removing unknown submitted rows leaves it empty. The review GET uses retained input and skips the list service. Registration happens in a separate operation on the review screen.
  - navigate: /questionnaire/review
  - stop

## Preview Scenarios

### both

- samples:
  - L-Question:
    - rows:
      - row:
        - questionId: Q1
        - questionContent: Best time to visit
        - hissuKbn: "1"
        - multiSelect: false
        - answerOptions:
          - row:
            - answerId: D
            - answerContent: Afternoon
            - defaultSelected: false
          - row:
            - answerId: E
            - answerContent: Evening
            - defaultSelected: false
      - row:
        - questionId: Q2
        - questionContent: Usual transport
        - hissuKbn: "1"
        - multiSelect: false
        - answerOptions:
          - row:
            - answerId: A
            - answerContent: Walk
            - defaultSelected: false
      - row:
        - questionId: Q3
        - questionContent: Facilities you use
        - hissuKbn: "0"
        - multiSelect: true
        - answerOptions:
          - row:
            - answerId: C1
            - answerContent: Gym
            - defaultSelected: true
          - row:
            - answerId: C2
            - answerContent: Gym
            - defaultSelected: true
          - row:
            - answerId: C3
            - answerContent: Library
            - defaultSelected: false
  - L-Interest:
    - rows:
      - row:
        - attrId: I1
        - attrName: Photography
        - selected: false
      - row:
        - attrId: I2
        - attrName: Gardening
        - selected: true

### questions-error

- samples:
  - V-RequiredQuestion:
    - rows:
      - row:
        - questionId: Q1
      - row:
        - questionId: Q2

### reordered-after-error

- state: questions-error
- cases:
  - A-Load.P2.questions-error
- samples:
  - L-Question:
    - rows:
      - row:
        - questionId: Q3
        - questionContent: Facilities you use
        - hissuKbn: "0"
        - multiSelect: true
        - answerOptions:
          - row:
            - answerId: C1
            - answerContent: Gym
            - defaultSelected: false
          - row:
            - answerId: C2
            - answerContent: Gym
            - defaultSelected: false
          - row:
            - answerId: C3
            - answerContent: Library
            - defaultSelected: false
      - row:
        - questionId: Q2
        - questionContent: Usual transport
        - hissuKbn: "1"
        - multiSelect: false
        - answerOptions:
          - row:
            - answerId: A
            - answerContent: Walk
            - defaultSelected: false

### all-questions-returned

- state: questions-error
- cases:
  - A-Load.P2.questions-error
- samples:
  - L-Question:
    - rows:
      - row:
        - questionId: Q3
        - questionContent: Facilities you use
        - hissuKbn: "0"
        - multiSelect: true
        - answerOptions:
          - row:
            - answerId: C1
            - answerContent: Gym
            - defaultSelected: false
          - row:
            - answerId: C2
            - answerContent: Gym
            - defaultSelected: false
          - row:
            - answerId: C3
            - answerContent: Library
            - defaultSelected: false
      - row:
        - questionId: Q2
        - questionContent: Usual transport
        - hissuKbn: "1"
        - multiSelect: false
        - answerOptions:
          - row:
            - answerId: A
            - answerContent: Walk
            - defaultSelected: false
      - row:
        - questionId: Q1
        - questionContent: Best time to visit
        - hissuKbn: "1"
        - multiSelect: false
        - answerOptions:
          - row:
            - answerId: D
            - answerContent: Afternoon
            - defaultSelected: false
          - row:
            - answerId: E
            - answerContent: Evening
            - defaultSelected: false

### duplicate-question-after-error

- state: questions-error
- cases:
  - A-Load.P2.questions-error
- samples:
  - L-Question:
    - rows:
      - row:
        - questionId: Q3
        - questionContent: Facilities you use
        - hissuKbn: "0"
        - multiSelect: true
        - answerOptions:
          - row:
            - answerId: C1
            - answerContent: Gym
            - defaultSelected: false
          - row:
            - answerId: C2
            - answerContent: Gym
            - defaultSelected: false
          - row:
            - answerId: C3
            - answerContent: Library
            - defaultSelected: false
      - row:
        - questionId: Q2
        - questionContent: Usual transport
        - hissuKbn: "1"
        - multiSelect: false
        - answerOptions:
          - row:
            - answerId: A
            - answerContent: Walk
            - defaultSelected: false
      - row:
        - questionId: Q2
        - questionContent: Usual transport (repeated)
        - hissuKbn: "1"
        - multiSelect: false
        - answerOptions:
          - row:
            - answerId: A
            - answerContent: Walk
            - defaultSelected: false

### both-lists-after-error

- state: input-error
- cases:
  - A-Load.P2.input-error
- samples:
  - L-Question:
    - rows:
      - row:
        - questionId: Q3
        - questionContent: Facilities you use
        - hissuKbn: "0"
        - multiSelect: true
        - answerOptions:
          - row:
            - answerId: C1
            - answerContent: Gym
            - defaultSelected: false
          - row:
            - answerId: C2
            - answerContent: Gym
            - defaultSelected: false
          - row:
            - answerId: C3
            - answerContent: Library
            - defaultSelected: false
      - row:
        - questionId: Q2
        - questionContent: Usual transport
        - hissuKbn: "1"
        - multiSelect: false
        - answerOptions:
          - row:
            - answerId: A
            - answerContent: Walk
            - defaultSelected: false
  - L-Interest:
    - rows:
      - row:
        - attrId: I1
        - attrName: Photography
        - selected: false
      - row:
        - attrId: I2
        - attrName: Gardening
        - selected: true
  - V-RequiredQuestion:
    - rows:
      - row:
        - questionId: Q1
      - row:
        - questionId: Q2

### questions-removed-interests-remain

- state: interests-only
- cases:
  - A-Load.P2.questions-removed-interests-remain
- samples:
  - L-Question:
    - rows: []
  - L-Interest:
    - rows:
      - row:
        - attrId: I1
        - attrName: Photography
        - selected: false
      - row:
        - attrId: I2
        - attrName: Gardening
        - selected: true
  - V-RequiredQuestion:
    - rows:
      - row:
        - questionId: Q1
      - row:
        - questionId: Q2

### questions-removed-no-items

- state: empty
- cases:
  - A-Load.P2.questions-removed-no-items
- samples:
  - L-Question:
    - rows: []
  - L-Interest:
    - rows: []
  - V-RequiredQuestion:
    - rows:
      - row:
        - questionId: Q1
      - row:
        - questionId: Q2

### violation-keys-unspecified

- state: input-error
- cases:
  - A-Load.P2.input-error
- samples:
  - L-Question:
    - rows:
      - row:
        - questionId: Q2
        - questionContent: Usual transport
        - hissuKbn: "1"
        - multiSelect: false
        - answerOptions:
          - row:
            - answerId: A
            - answerContent: Walk
            - defaultSelected: false
  - L-Interest:
    - rows:
      - row:
        - attrId: I1
        - attrName: Photography
        - selected: false
      - row:
        - attrId: I2
        - attrName: Gardening
        - selected: true

### no-violation-keys

- state: input-error
- cases:
  - A-Load.P2.input-error
- samples:
  - L-Question:
    - rows:
      - row:
        - questionId: Q2
        - questionContent: Usual transport
        - hissuKbn: "1"
        - multiSelect: false
        - answerOptions:
          - row:
            - answerId: A
            - answerContent: Walk
            - defaultSelected: false
  - L-Interest:
    - rows:
      - row:
        - attrId: I1
        - attrName: Photography
        - selected: false
      - row:
        - attrId: I2
        - attrName: Gardening
        - selected: true
  - V-RequiredQuestion:
    - rows: []

### display-rows-unspecified

- state: questions-error
- cases:
  - A-Load.P2.questions-error

### selection-mode-unspecified

- state: questions-error
- cases:
  - A-Load.P2.questions-error
- samples:
  - L-Question:
    - rows:
      - row:
        - questionId: Q2
        - questionContent: Usual transport
        - hissuKbn: "1"
        - answerOptions:
          - row:
            - answerId: A
            - answerContent: Walk
            - defaultSelected: false

### empty-selection-vs-empty-id

- state: questions-only
- cases:
  - A-Load.P2.questions-only
- samples:
  - L-Question:
    - rows:
      - row:
        - questionId: Q4
        - questionContent: Blank ID selected
        - hissuKbn: "0"
        - multiSelect: false
        - answerOptions:
          - row:
            - answerId: ""
            - answerContent: No preference
            - defaultSelected: true
      - row:
        - questionId: Q5
        - questionContent: Nothing selected
        - hissuKbn: "0"
        - multiSelect: false
        - answerOptions:
          - row:
            - answerId: ""
            - answerContent: No preference
            - defaultSelected: false

### changed-after-other-tab

- state: definition-changed
- cases:
  - A-Load.P2.definition-changed
- samples:
  - L-Question:
    - rows:
      - row:
        - questionId: Q1
        - questionContent: Best time to visit
        - hissuKbn: "1"
        - multiSelect: false
        - answerOptions:
          - row:
            - answerId: D
            - answerContent: Afternoon
            - defaultSelected: false
          - row:
            - answerId: E
            - answerContent: Evening
            - defaultSelected: false
      - row:
        - questionId: Q2
        - questionContent: Usual transport
        - hissuKbn: "1"
        - multiSelect: false
        - answerOptions:
          - row:
            - answerId: A
            - answerContent: Walk
            - defaultSelected: false
      - row:
        - questionId: Q3
        - questionContent: Facilities you use
        - hissuKbn: "0"
        - multiSelect: true
        - answerOptions:
          - row:
            - answerId: C1
            - answerContent: Gym
            - defaultSelected: true
          - row:
            - answerId: C2
            - answerContent: Gym
            - defaultSelected: true
          - row:
            - answerId: C3
            - answerContent: Library
            - defaultSelected: false
  - L-Interest:
    - rows:
      - row:
        - attrId: I1
        - attrName: Photography
        - selected: false
      - row:
        - attrId: I2
        - attrName: Gardening
        - selected: true

### changed-no-items

- state: changed-empty
- cases:
  - A-Load.P2.changed-empty
- samples:
  - L-Question:
    - rows: []
  - L-Interest:
    - rows: []

### reload-failed

- state: fetch-error
- cases:
  - A-Load.P2.fetch-failed

## Validations

### V2:V-RequiredQuestion Required answers

- target: E-Answer
- run: server
- when: The entry POST passed V3 and the retained definition has items.
- check: Each required question in the retained definition has at least one answer.
- rules:
  - Use retained questions with nonblank IDs. For a duplicated ID, use the first retained required flag. Exclude submitted rows outside the retained definition.
  - A retained required question counts as unanswered when its row is absent from the submission.
  - Count only selected IDs that also appear among the candidates submitted for that same question. The candidate list for this check comes from the submission.
  - Record all unanswered required question IDs. An empty optional answer is allowed.
- messages:
  - Enter an answer for this question.

### V3:V-DefinitionVersion Questionnaire definition version

- target: definitionVersion
- run: server
- when: A definition is retained. Check before the empty-definition test and V2.
- check: The supplied version is present, nonempty and equal to the retained version.

## Business Rules

### R1:R-RetainedDefinition Choose the trusted definition

- description: The authenticated session supplies the member ID. The successful entry GET retains the question IDs, texts, required flags and interest IDs. Exclude blank IDs when retaining the definition. The retained question definition determines which answers are required, even if a display row has no ID.
- description: Derive the version from the ordered question IDs, question texts, required flags and interest IDs. Candidate IDs, candidate labels and selections do not affect the version.

### R2:R-PrepareRows Prepare the lists for display and submission

- description: Discard a candidate when both its ID and label are blank. Discard a question when its ID and text are both blank and it has no candidates left. Discard an interest when both its attribute ID and label are blank.
- description: The input type code "1" means multiple choice. The required code "1" shows the required badge. Start with an option selected when its flag is "1" or equals "true" ignoring case. Start with an interest selected only when its flag is "1".

### R3:R-RestoreInput Restore saved choices by ID

- description: Replace defaults for an existing question ID with the saved candidate IDs for that question. Preserve a cleared selection. Added options on that question remain unselected unless their ID was saved. A new question uses its current defaults. Use the last saved entry for a repeated ID.
- description: Restore both selection and deselection for a saved interest ID. A new interest uses its current initial choice. Use the last saved entry for a repeated ID.

## Notes

### Review the examples

In the original submission Q1 is a required question with no row sent. Q2 is required and sends only A as a candidate with B as its selected ID, so Q2 is also unanswered. Q3 is optional and its empty selection is allowed. Correcting Q2 to A leaves Q1's error. Sending a valid answer for Q1 as well lets the submission pass V2 and continue to review.

In `reordered-after-error` the new order is Q3, Q2. Q1 has no destination, and Q2 gets the message below its radio options. In `all-questions-returned` the order is Q3, Q2, Q1, so the second and third rows each receive the same message. In `duplicate-question-after-error` both Q2 rows display the message. In `both-lists-after-error` the error stays with Q2 and the interest selection and deselection are restored by attribute ID. `questions-removed-interests-remain` and `questions-removed-no-items` show the available and disabled Review buttons when all question rows are gone. In `reload-failed` the retrieval error replaces the form.

`violation-keys-unspecified` and `no-violation-keys` keep the same displayed Q2 to compare missing keys and explicit zero keys. `display-rows-unspecified` supplies violation keys only, allowing the comparison with a missing display sample. `selection-mode-unspecified` supplies a question with candidates and leaves the choice mode unresolved. The review details show the available sample data for each case.

### HTTP examples

The POST keys identify both the question and its candidates. For Q3, the first two choices have the same label but different IDs. Selecting both yields the following entries.

```text
questionList[2].questionId = Q3
questionList[2].questionContent = Facilities you use
questionList[2].answerOptions[0].answerId = C1
questionList[2].answerOptions[0].answerContent = Gym
questionList[2].answerOptions[1].answerId = C2
questionList[2].answerOptions[1].answerContent = Gym
questionList[2].answerOptions[2].answerId = C3
questionList[2].answerOptions[2].answerContent = Library
questionList[2].chosenOptionIds = C1
questionList[2].chosenOptionIds = C2
```

Clearing Q3 omits only the two `chosenOptionIds` entries. The specification declares that parameter once. A single-choice answer supplies at most one selected ID. In `empty-selection-vs-empty-id`, the first question has its blank ID selected and sends one `chosenOptionIds` entry with an empty value. The second question has no selection and omits the key. These examples describe the UI and HTTP values. The server may convert a single empty value to an empty list.

An unchecked interest still sends both `attrId` and `attrName`. It omits `interestFlg` for that row. The displayed `selected` property supplies the checkbox state. The checked row sends `interestFlg=1`.

Only the entry GET reads the current lists. If tab B changes the retained definition before tab A submits, tab A's version fails V3, the retained input and field errors are cleared, and the next entry GET consumes the change notice. A matching version can accompany a retained definition with no valid IDs even when the screen had display rows. A visible, enabled Review button indicates available display input. The POST still checks the retained definition and required answers.
