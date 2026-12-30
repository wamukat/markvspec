# Element gallery

To let people compare all options before picking one, use **RadioGroup**. To save space, use **Select**. If some questions allow one answer and others allow several, see the [ChoiceGroup example](#part-choicegroup).

The pictures below show 35 built-in types. Open **Show source** under a picture to see the declaration. All pictures come from the [same screen](../../../docs-site/public/manual-files/parts-en.vspec.md) in the desktop viewport and the ready state, with markers hidden. Select a picture to enlarge it. The controls in the pictures are static.

## Add a choice to a screen

1. Open the [registration exercise](index.md#workshop). Copy the [Select declaration](#part-select) to the end of `## Elements`.
2. In the layout’s `#### Items`, insert `- "Billing": E-Select` before `- E-ContinueButton`.
3. Look above the button for **Yearly**. Compare `initial value` with the **Monthly** choice in RadioGroup below. To try another value, edit the source.

Keep each ID unique. Check the [layout](layout.md) and [type-specific properties](../reference/elements.md) if the control does not appear.

## Choose one or more options

Use radio buttons to expose all options or a select box to save space. A description such as “Choose at most two” explains a limit but does not enforce it.

<div id="part-choicegroup"></div>

Use [ChoiceGroup](../reference/elements.md#choice-group) when each question determines whether one or several options can be selected. The [repeated questions and interests example](../../../examples/08-contracts/repeated-questions.vspec.md) shows how different rows can use different selection modes.

<div id="part-radiogroup" class="gallery-item">

**RadioGroup**
Compare all choices and pick one

![RadioGroup preview. Compare all choices and pick one](../../assets/gallery-en/RadioGroup.png)

<details>
<summary>Show source for RadioGroup</summary>

```markdown markvspec-skip reason=requires-cross-section-context
### E-RadioGroup RadioGroup

- initial value: Monthly
- options:
  - Monthly
  - Yearly
```

</details>

</div>

<div id="part-select" class="gallery-item">

**Select**
Show only the current choice until the list opens

![Select preview. Show only the current choice until the list opens](../../assets/gallery-en/Select.png)

<details>
<summary>Show source for Select</summary>

```markdown markvspec-skip reason=requires-cross-section-context
### E-Select Select

- initial value: Yearly
- options:
  - Monthly
  - Yearly
```

</details>

</div>

<div id="part-checkboxgroup" class="gallery-item">

**CheckboxGroup**
Choose several notification channels independently

![CheckboxGroup preview. Choose several notification channels independently](../../assets/gallery-en/CheckboxGroup.png)

<details>
<summary>Show source for CheckboxGroup</summary>

```markdown markvspec-skip reason=requires-cross-section-context
### E-CheckboxGroup CheckboxGroup

- initial value: Email
- options:
  - Email
  - App
```

</details>

</div>

<div id="part-multiselect" class="gallery-item">

**MultiSelect**
Select multiple entries in a list

![MultiSelect preview. Select multiple entries in a list](../../assets/gallery-en/MultiSelect.png)

<details>
<summary>Show source for MultiSelect</summary>

```markdown markvspec-skip reason=requires-cross-section-context
### E-MultiSelect MultiSelect

- initial value: Basic
- options:
  - Basic
  - Advanced
  - Professional
```

</details>

</div>

<div id="part-checkbox" class="gallery-item">

**Checkbox**
Record agreement to a single statement

![Checkbox preview. Record agreement to a single statement](../../assets/gallery-en/Checkbox.png)

<details>
<summary>Show source for Checkbox</summary>

```markdown markvspec-skip reason=requires-cross-section-context
### E-Checkbox Checkbox

- label: I agree to the terms
```

</details>

</div>

<div id="part-switch" class="gallery-item">

**Switch**
Turn automatic renewal on or off

![Switch preview. Turn automatic renewal on or off](../../assets/gallery-en/Switch.png)

<details>
<summary>Show source for Switch</summary>

```markdown markvspec-skip reason=requires-cross-section-context
### E-Switch Switch

- label: Auto-renew
- initial value: true
```

</details>

</div>

## Collect input

Some date and file controls look similar. Compare the constraints in the source and the input specification before choosing a type.

<div id="part-input" class="gallery-item">

**Input**
Enter one line of text

![Input preview. Enter one line of text](../../assets/gallery-en/Input.png)

<details>
<summary>Show source for Input</summary>

```markdown markvspec-skip reason=requires-cross-section-context
### E-Input Input

- type: email
- placeholder: name@example.com
```

</details>

</div>

<div id="part-textarea" class="gallery-item">

**Textarea**
Enter a longer request

![Textarea preview. Enter a longer request](../../assets/gallery-en/Textarea.png)

<details>
<summary>Show source for Textarea</summary>

```markdown markvspec-skip reason=requires-cross-section-context
### E-Textarea Textarea

- rows: 3
- placeholder: Requests
```

</details>

</div>

<div id="part-numberinput" class="gallery-item">

**NumberInput**
Set a minimum, maximum and step

![NumberInput preview. Set a minimum, maximum and step](../../assets/gallery-en/NumberInput.png)

<details>
<summary>Show source for NumberInput</summary>

```markdown markvspec-skip reason=requires-cross-section-context
### E-NumberInput NumberInput

- min: 1
- max: 10
- step: 1
- initial value: 2
```

</details>

</div>

<div id="part-dateinput" class="gallery-item">

**DateInput**
Enter a date within a range

![DateInput preview. Enter a date within a range](../../assets/gallery-en/DateInput.png)

<details>
<summary>Show source for DateInput</summary>

```markdown markvspec-skip reason=requires-cross-section-context
### E-DateInput DateInput

- min: 2026-01-01
- initial value: 2026-04-01
```

</details>

</div>

<div id="part-datepicker" class="gallery-item">

**DatePicker**
Choose a date

![DatePicker preview. Choose a date](../../assets/gallery-en/DatePicker.png)

<details>
<summary>Show source for DatePicker</summary>

```markdown markvspec-skip reason=requires-cross-section-context
### E-DatePicker DatePicker

- initial value: 2026-04-01
```

</details>

</div>

<div id="part-timeinput" class="gallery-item">

**TimeInput**
Specify a time

![TimeInput preview. Specify a time](../../assets/gallery-en/TimeInput.png)

<details>
<summary>Show source for TimeInput</summary>

```markdown markvspec-skip reason=requires-cross-section-context
### E-TimeInput TimeInput

- initial value: 09:30
```

</details>

</div>

<div id="part-fileinput" class="gallery-item">

**FileInput**
Choose one PDF file

![FileInput preview. Choose one PDF file](../../assets/gallery-en/FileInput.png)

<details>
<summary>Show source for FileInput</summary>

```markdown markvspec-skip reason=requires-cross-section-context
### E-FileInput FileInput

- accept: .pdf
```

</details>

</div>

<div id="part-fileupload" class="gallery-item">

**FileUpload**
Attach multiple PNG files

![FileUpload preview. Attach multiple PNG files](../../assets/gallery-en/FileUpload.png)

<details>
<summary>Show source for FileUpload</summary>

```markdown markvspec-skip reason=requires-cross-section-context
### E-FileUpload FileUpload

- accept: .png
- multiple
```

</details>

</div>

## Start an action

Button and ActionMenu refer to `A-Edit`. Define the [action](actions.md) or replace its ID with one from your screen. The link uses a URL directly.

<div id="part-button" class="gallery-item">

**Button**
Start one primary action

![Button preview. Start one primary action](../../assets/gallery-en/Button.png)

<details>
<summary>Show source for Button</summary>

```markdown markvspec-skip reason=requires-cross-section-context
### E-Button Button

- label: Edit registration
- variant: primary
- action: A-Edit
```

</details>

</div>

<div id="part-link" class="gallery-item">

**Link**
Open the terms in another page

![Link preview. Open the terms in another page](../../assets/gallery-en/Link.png)

<details>
<summary>Show source for Link</summary>

```markdown markvspec-skip reason=requires-cross-section-context
### E-Link Link

- label: Terms
- href: https://example.com/terms
```

</details>

</div>

<div id="part-actionmenu" class="gallery-item">

**ActionMenu**
Offer several actions in a menu

![ActionMenu preview. Offer several actions in a menu](../../assets/gallery-en/ActionMenu.png)

<details>
<summary>Show source for ActionMenu</summary>

```markdown markvspec-skip reason=requires-cross-section-context
### E-ActionMenu ActionMenu

- label: Actions
- open when: ready
- items:
  - Edit
    - action: A-Edit
```

</details>

</div>

## Explain the result

Use a banner for an issue that still needs attention and a toast for a short confirmation. Specify the outcome that displays it in the action.

<div id="part-spinner" class="gallery-item">

**Spinner**
Indicate that a request is in progress

![Spinner preview. Indicate that a request is in progress](../../assets/gallery-en/Spinner.png)

<details>
<summary>Show source for Spinner</summary>

```markdown markvspec-skip reason=requires-cross-section-context
### E-Spinner Spinner

- label: Sending
```

</details>

</div>

<div id="part-banner" class="gallery-item gallery-wide">

**Banner**
Keep a warning visible while the reader corrects an entry

![Banner preview. Keep a warning visible while the reader corrects an entry](../../assets/gallery-en/Banner.png)

<details>
<summary>Show source for Banner</summary>

```markdown markvspec-skip reason=requires-cross-section-context
### E-Banner Banner

- tone: warning
- text: Check your email address
```

</details>

</div>

<div id="part-toast" class="gallery-item">

**Toast**
Briefly confirm a save

![Toast preview. Briefly confirm a save](../../assets/gallery-en/Toast.png)

<details>
<summary>Show source for Toast</summary>

```markdown markvspec-skip reason=requires-cross-section-context
### E-Toast Toast

- text: Saved
- duration: short
- placement: top-right
```

</details>

</div>

<div id="part-badge" class="gallery-item">

**Badge**
Show a short status beside an item

![Badge preview. Show a short status beside an item](../../assets/gallery-en/Badge.png)

<details>
<summary>Show source for Badge</summary>

```markdown markvspec-skip reason=requires-cross-section-context
### E-Badge Badge

- text: Received
- tone: success
```

</details>

</div>

<div id="part-dialog" class="gallery-item gallery-wide">

**Dialog**
Ask for a decision and include a way to edit

![Dialog preview. Ask for a decision and include a way to edit](../../assets/gallery-en/Dialog.png)

<details>
<summary>Show source for Dialog</summary>

```markdown markvspec-skip reason=requires-cross-section-context
### E-Dialog Dialog

- title: Confirm registration
- content: You selected yearly billing.
- actions: E-Button
```

</details>

</div>

## Reveal more information

An `anchor` points to an existing element. A `panel` points to a layout. Define the referenced layouts, such as `L-Plan` and `L-Pay`, in every viewport where they are used.

<div id="part-tooltip" class="gallery-item">

**Tooltip**
Give a hint near a field

![Tooltip preview. Give a hint near a field](../../assets/gallery-en/Tooltip.png)

<details>
<summary>Show source for Tooltip</summary>

```markdown markvspec-skip reason=requires-cross-section-context
### E-Tooltip Tooltip

- anchor: E-Input
- placement: top
- text: Enter your contact details
```

</details>

</div>

<div id="part-popover" class="gallery-item">

**Popover**
Explain an action near its button

![Popover preview. Explain an action near its button](../../assets/gallery-en/Popover.png)

<details>
<summary>Show source for Popover</summary>

```markdown markvspec-skip reason=requires-cross-section-context
### E-Popover Popover

- anchor: E-Button
- placement: bottom-start
- text: You can edit this later
```

</details>

</div>

<div id="part-tabs" class="gallery-item gallery-wide">

**Tabs**
Switch between panels

![Tabs preview. Switch between panels](../../assets/gallery-en/Tabs.png)

<details>
<summary>Show source for Tabs</summary>

```markdown markvspec-skip reason=requires-cross-section-context
### E-Tabs Tabs

- items:
  - Plan
    - panel: L-Plan
    - active when: ready
  - Payment
    - panel: L-Pay
```

</details>

</div>

<div id="part-accordion" class="gallery-item gallery-wide">

**Accordion**
Expand details under several headings

![Accordion preview. Expand details under several headings](../../assets/gallery-en/Accordion.png)

<details>
<summary>Show source for Accordion</summary>

```markdown markvspec-skip reason=requires-cross-section-context
### E-Accordion Accordion

- items:
  - Benefits
    - panel: L-Gift
    - open when: ready
  - Notes
    - panel: L-Note
```

</details>

</div>

<div id="part-disclosure" class="gallery-item gallery-wide">

**Disclosure**
Reveal a single panel

![Disclosure preview. Reveal a single panel](../../assets/gallery-en/Disclosure.png)

<details>
<summary>Show source for Disclosure</summary>

```markdown markvspec-skip reason=requires-cross-section-context
### E-Disclosure Disclosure

- label: Details
- panel: L-Detail
- open when: ready
```

</details>

</div>

## Present information

Use Text for a short value and Paragraph for instructions. In a table, match each sample key to a column. The Image example is a placeholder for a plan comparison.

<div id="part-heading" class="gallery-item">

**Heading**
Introduce a section

![Heading preview. Introduce a section](../../assets/gallery-en/Heading.png)

<details>
<summary>Show source for Heading</summary>

```markdown markvspec-skip reason=requires-cross-section-context
### E-Heading Heading

- level: 2
- text: Registration
```

</details>

</div>

<div id="part-text" class="gallery-item">

**Text**
Show a short value

![Text preview. Show a short value](../../assets/gallery-en/Text.png)

<details>
<summary>Show source for Text</summary>

```markdown markvspec-skip reason=requires-cross-section-context
### E-Text Text

- text: Annual plan
```

</details>

</div>

<div id="part-paragraph" class="gallery-item gallery-wide">

**Paragraph**
Explain what to check

![Paragraph preview. Explain what to check](../../assets/gallery-en/Paragraph.png)

<details>
<summary>Show source for Paragraph</summary>

```markdown markvspec-skip reason=requires-cross-section-context
### E-Paragraph Paragraph

- text: Check your registration. Go back to correct any mistakes.
```

</details>

</div>

<div id="part-image" class="gallery-item">

**Image**
Reserve space for a picture with alternative text

![Image preview. Reserve space for a picture with alternative text](../../assets/gallery-en/Image.png)

<details>
<summary>Show source for Image</summary>

```markdown markvspec-skip reason=requires-cross-section-context
### E-Image Image

- src: plan.png
- alt: Plan comparison
```

</details>

</div>

<div id="part-icon" class="gallery-item">

**Icon**
Add a named symbol

![Icon preview. Add a named symbol](../../assets/gallery-en/Icon.png)

<details>
<summary>Show source for Icon</summary>

```markdown markvspec-skip reason=requires-cross-section-context
### E-Icon Icon

- name: user-round
- label: Subscriber
```

</details>

</div>

<div id="part-divider" class="gallery-item gallery-wide">

**Divider**
Separate groups visually

![Divider preview. Separate groups visually](../../assets/gallery-en/Divider.png)

<details>
<summary>Show source for Divider</summary>

```markdown markvspec-skip reason=requires-cross-section-context
### E-Divider Divider
```

</details>

</div>

<div id="part-list" class="gallery-item gallery-wide">

**List**
List related steps

![List preview. List related steps](../../assets/gallery-en/List.png)

<details>
<summary>Show source for List</summary>

```markdown markvspec-skip reason=requires-cross-section-context
### E-List List

- items: Verify identity, Confirm contact details
```

</details>

</div>

<div id="part-table" class="gallery-item gallery-wide">

**Table**
Compare values in columns

![Table preview. Compare values in columns](../../assets/gallery-en/Table.png)

<details>
<summary>Show source for Table</summary>

```markdown markvspec-skip reason=requires-cross-section-context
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
```

</details>

</div>
