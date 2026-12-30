// Shared by the grammar and the task-specific property tables.
export const grammarItemNotesEn = {
  "element.common-property": {
    marker: "Match an element in the diagram to its row in the table.",
    label: "Field name or button caption, e.g. `label: Reserve`.",
    "label src": "Source for the label.",
    "placeholder src": "Source for the prompt in an empty field.",
    description: "Description in the screen element summary.",
    help: "Instructions for using the control.",
    "help src": "Source for the instructions.",
    hint: "Short input hint.",
    message: "Notification text. On Toast a nonempty message takes precedence over text.",
    "message src": "Source for the notification text.",
    sample: "Example value for preview.",
    source: "Fallback source type such as `data`. Put reference expressions in properties such as `value`.",
    purpose: "Why the screen needs this element.",
    text: "Read-only copy, e.g. `text: Saved`.",
    value: "Input value or reference, e.g. `value: ${model.profile.name}`.",
    src: "Resource location, e.g. `src: cover.png`.",
    format: "Display format. The preview may not reproduce it.",
    "initial value": "Value initially shown in an input.",
    required: "Marks required input. Define checks and messages separately.",
    readonly: "Prevents editing the value.",
    optional: "Allows omission.",
    "visible when": "Condition for showing the element, e.g. `visible when: done`.",
    "hidden when": "Condition for hiding the element.",
    "disabled when": "Keep visible but disable interaction, e.g. `disabled when: waiting`.",
    validation: "Check associated with the element.",
    "input rule": "Constraint in the input specification. Nest `max length: 40` here.",
    "error text": "Description of an input error.",
    action: "Action ID, e.g. `action: A-Reserve`.",
    "action event": "Trigger, e.g. `action event: change`."
  },
  "form-group.property": {
    marker: "Group marker, e.g. `F1`.",
    description: "Description of the group.",
    purpose: "Reason for grouping these fields.",
    fields: "List of field IDs.",
    submit: "Submission action, e.g. `submit: A-Submit`."
  },
  "view-context.property": {
    type: "Use `boolean` for true or false and `enum` for named choices.",
    scope: "Use `scope: shared` in a template to expose the value to its screens.",
    values: "Available choices. Append `*` to the default."
  },
  "preview-scenario.property": {
    state: "Name of the state to display.",
    model: "Model used in this scenario.",
    view: "Sample name from View Context Samples.",
    route: "Example path parameters or fragment.",
    samples: "Values to display in elements and repeated rows.",
    before: "Place this scenario before the named state or scenario.",
    cases: "References to outcomes such as `A-SubmitLogin.P1.invalid`.",
    template: "Shared frame selection. Write the template’s additional scenario name under `scenario:`.",
    partials: "Partial selections by host Layout ID. Under each ID, write the partial’s additional scenario name under `scenario:`."
  },
  "validation.property": {
    marker: "Validation marker, e.g. `V1`.",
    description: "What this validation checks.",
    target: "Field, form group or incoming value to check.",
    scope: "Derived from the section. Explicit use raises a warning.",
    run: "Optional check location. Use `client` or `server` once under a validation. Omit the property if unspecified. Empty, unknown, multiple or repeated values are errors.",
    inputs: "Field IDs to compare in a cross-field validation.",
    rules: "Rules included in this validation.",
    constraints: "Requirements such as `required` or `email`.",
    check: "Test, e.g. `check: digits, final 1..100`.",
    when: "Condition for running the check.",
    message: "Text to show on failure.",
    messages: "Messages on failure. Refer to them as `V-SubmitRequest.messages`.",
    "error code": "ID declared in Error Codes."
  },
  "business-rule.property": {
    marker: "Rule marker, e.g. `R1`.",
    description: "Decision, e.g. `description: A registered email cannot be reused.`",
    appliesTo: "Document the subject, e.g. `appliesTo: E-Name`.",
    priority: "Document priority, e.g. `priority: high`.",
    when: "Condition, e.g. `when: account.status is locked`.",
    effect: "Effect, e.g. `effect: disable E-SignInButton`.",
    message: "Wording, e.g. `message: Account is locked.`",
    messages: "List of messages. Nonempty entries take precedence over `message`."
  },
  "error-code.property": {
    marker: "Code marker, e.g. `ER1`.",
    "business rule": "Required. ID of the violated rule.",
    target: "Required. Destination such as `E-EmailInput.error`.",
    message: "Required. Text for the error code table.",
    display: "Required. Display mode such as `inline`.",
    tone: "Intent of the message, e.g. `danger`.",
    description: "Cause or recovery instructions."
  },
  "element.tab-item.property": {
    panel: "Region shown when selected.",
    action: "Action ID for selection.",
    "active when": "Condition for selecting this tab."
  },
  "element.accordion-item.property": {
    panel: "Region shown when expanded.",
    action: "Action ID for the item.",
    "open when": "Condition for expanding this item."
  },
  "element.action-menu-item.property": {
    action: "Action ID invoked by this item.",
    tone: "Meaning of this choice.",
    "disabled when": "Condition that disables this item."
  },
  "element.display-value-property": {
    value: "Input or selection value.",
    text: "Read-only text.",
    href: "Link destination."
  },
  "element.display-value-metadata": {
    kind: "Value type such as fixed text or data.",
    source: "Source of the value.",
    format: "Display format."
  },
  "history-field.property": {
    label: "Column heading. Defaults to the key.",
    required: "Set to `true` to require an entry. Defaults to false.",
    type: "`string` (default) or `date`."
  }
};
