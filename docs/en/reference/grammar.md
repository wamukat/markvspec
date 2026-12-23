# Grammar

<!-- markvspec-coverage:reference.page.grammar -->

MarkVSpec reads headings, lists, tables and paragraphs after Markdown parsing. Heading levels, section titles, list text and nesting determine their meaning. Markdown handles indentation, line wrapping and inline formatting.

- **Read an ID.** Find `element_id` under [lexical tokens](#lexical-tokens). The sequence `"E-" , id_name` means a fixed prefix followed by a name. See [IDs and markers](ids.md) for examples.
- **Place a section.** Follow [document](#document) to [recognized sections](#recognized-sections) and compare the [recommended order](sections.md).
- **Check a process.** Compare [action grammar](#action-grammar) with [action examples](actions.md). For syntax that parses with a warning, check [non-canonical forms](#non-canonical-forms) and [semantic constraints](#semantic-constraints).

Use this page to check how MarkVSpec parses and validates a specification.

## EBNF Notation

All productions on this page use EBNF:

- `=` defines a production.
- `;` ends a production.
- `"literal"` is exact source text after Markdown block parsing.
- `|` separates alternatives.
- `[ x ]` means optional.
- `{ x }` means zero or more repetitions.
- Parentheses group alternatives.
- `? … ?` describes a condition in words. For example, `? Markdown level-1 heading block ?` means a level-one Markdown heading. Omit the question marks in your specification.

Tokens such as `inline_text` and `prose_line` are natural-language tokens.
They are intentionally bounded by Markdown block parsing and the semantic rules
below, rather than by a character-level lexer.

## Lexical Tokens

```ebnf
letter = "A" | ... | "Z" | "a" | ... | "z" ;
digit = "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" ;
name_char = letter | digit | "-" | "_" ;
name = name_char , { name_char } ;
id_char = ? Unicode letter (L), number (N) or ASCII hyphen ? ;
id_name = id_char , { id_char } ;

screen_id = "SCR-" , name ;
layout_id = "L-" , id_name ;
panel_id = "P-" , id_name ;
element_id = "E-" , id_name ;
action_id = "A-" , id_name ;
rule_id = "R-" , id_name ;
validation_id = "V-" , id_name ;
form_group_id = "F-" , id_name ;
partial_id = "PRT-" , id_name ;
template_id = "TPL-" , name ;
error_code = "ERR-" , id_name ;
object_id = screen_id | layout_id | panel_id | element_id | action_id | rule_id
          | validation_id | form_group_id | partial_id | template_id | error_code ;

marker = ? 1–12 ASCII letters, digits, underscores or hyphens, starting with a letter or digit ? ;
viewport = name ;
state_name = name ;
slot_name = name ;
process_marker = "P" , digit , { digit } ;
http_method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE" ;
property_key = letter , { letter | digit | "-" | "_" | " " } ;
h1 = ? Markdown level-1 heading block ? ;
h2 = ? Markdown level-2 heading block ? ;
h3 = ? Markdown level-3 heading block ? ;
h4 = ? Markdown level-4 heading block ? ;
bullet = ? Markdown bullet list item at the current semantic nesting level ? ;
heading = h1 | h2 | h3 | h4 | ? Markdown heading level 5 or 6 ? ;
list = ? Markdown list block ? ;
table = ? Markdown table block ? ;
inline_text = ? non-empty Markdown inline text after trimming ? ;
prose_line = ? Markdown paragraph text not consumed as a structured item ? ;
markdown_block = heading | list | table | prose_line | ? fenced code, block quote, or other preserved Markdown block ? ;
section_block = entity_heading | named_heading | subsection_heading | bullet | markdown_block ;
section_prose = prose_line | markdown_block ;
entity_prose = prose_line | markdown_block ;
expression = ? non-empty semantic expression text ? ;
reference = object_id , [ "." , name , { "." , name } ] ;
value_ref = element_id , ".value" ;
key_value = property_key , ":" , inline_text ;
outcome_item = bullet , ( key_value | display_block | update_block | params_block ) ;
params_block = "params:" , { bullet , ? parameter name ? , ":" , expression } ;
display_block = "display:" , ? indented list of target and payload properties ? ;
update_block = "update:" , ? indented list of update properties such as target, mode and fragment ? ;
request_item = bullet , http_method , inline_text
             | bullet , "params:" , { request_param }
             | bullet , key_value ;
request_param = bullet , ? request key ? , ":" , expression , [ bullet , "send when:" , expression ] ;
sync_detail = service_call | expression ;
service_call = service_name , [ "(" , [ inline_text ] , ")" ] ;
service_name = name , { "." , name } ;
```

Use `panel_id` only for placement in Layout or Slot group headings and child references under `Items`. Use `layout_id` for a marker or an action `target`. See [Layout groups](layout.md#groups).

## Document

This production covers screens. A body can be parsed without front matter, but validation requires `id`, `type` and `title`. See [file types](file-format.md) for template, partial and project IDs.

```ebnf
document = [ front_matter ] , screen_heading , { top_level_block } ;
front_matter = "---" , yaml_mapping , "---" ;
yaml_mapping = ? YAML mapping used only for document metadata ? ;
screen_heading = h1 , screen_id , [ inline_text ] ;

top_level_block = section | prose_line ;
section = recognized_section | unknown_section ;
unknown_section = h2 , inline_text , { markdown_block } ;
```

`unknown_section` is preserved as source text where possible, but it does not enter the canonical render model or validation model.

## Recognized Sections

```ebnf
recognized_section = states_section
                   | layout_section
                   | slot_section
                   | slots_section
                   | elements_section
                   | form_groups_section
                   | entry_points_section
                   | events_section
                   | actions_section
                   | screen_data_section
                   | view_context_section
                   | view_context_samples_section
                   | preview_scenarios_section
                   | field_validations_section
                   | cross_field_validations_section
                   | validations_section
                   | business_rules_section
                   | error_codes_section
                   | history_fields_section
                   | history_section ;

states_section = h2 , ( "States" ) , { section_block } ;
layout_section = h2 , ( "Layout" | "Layout:" viewport ) , { section_block } ;
slot_section = h2 , ( "Slot:" slot_name [":" viewport] ) , { section_block } ;
slots_section = h2 , ( "Slots" ) , { section_block } ;
elements_section = h2 , ( "Elements" ) , { section_block } ;
form_groups_section = h2 , ( "Form Groups" ) , { section_block } ;
entry_points_section = h2 , ( "Entry Points" ) , { section_block } ;
events_section = h2 , ( "Events" ) , { section_block } ;
actions_section = h2 , ( "Actions" ) , { section_block } ;
screen_data_section = h2 , ( "Screen Data" ) , { section_block } ;
view_context_section = h2 , ( "View Context" ) , { section_block } ;
view_context_samples_section = h2 , ( "View Context Samples" ) , { section_block } ;
preview_scenarios_section = h2 , ( "Preview Scenarios" ) , { section_block } ;
field_validations_section = h2 , ( "Field Validations" ) , { section_block } ;
cross_field_validations_section = h2 , ( "Cross-field Validations" ) , { section_block } ;
validations_section = h2 , ( "Validations" ) , { section_block } ;
business_rules_section = h2 , ( "Business Rules" ) , { section_block } ;
error_codes_section = h2 , ( "Error Codes" ) , { section_block } ;
history_fields_section = h2 , ( "History Fields" ) , { section_block } ;
history_section = h2 , ( "History" ) , { section_block } ;
```

The recommended section order is:

`States, Layout:<viewport>/Slot:<name>, Slots, Elements, Form Groups, Entry Points, Events, Actions, Screen Data, View Context, View Context Samples, Preview Scenarios, Field Validations, Cross-field Validations, Validations, Business Rules, Error Codes, History Fields, History`

## Entity Headings

```ebnf
entity_heading = element_heading | action_heading | other_heading ;
element_heading = h3 , [ marker , ":" ] , element_id , inline_text ;
other_heading = ? section-specific heading for a layout, panel, form group, validation, business rule or error code ? ;
named_heading = h3 , name , [ inline_text ] ;
subsection_heading = h4 , inline_text ;
```

The `inline_text` after an element ID gives its type (`Input` in `### E-Email Input`). After an action ID it gives the action name (`Save` in `### A-Save Save`). Include both in their respective headings. See `action_heading` in [Action Grammar](#action-grammar). The marker prefix is optional. It is used when previews or generated reference views should display a short marker.

## Structured Item Classification

An unknown [element type](./elements.md#common-types) such as `Widget` triggers a warning. An undefined property such as `customFlag: true` on a known element survives in the output as an extension with an info diagnostic. It has no guaranteed visual effect. A line flagged with the `unrepresented-source-text` warning, such as `- raw note` directly under a Process, remains only in the source. Move commentary to Notes or use a supported property for a requirement.
<!-- Generated from packages/core/src/grammar-definition.ts. Run npm run docs:grammar after editing the definition. -->

### Action Top-Level Items

| Item | Classification | Output | Diagnostic | Description |
| --- | --- | --- | --- | --- |
| `#### Data` | canonical | yes | - | Screen data declarations. |
| `#### From` | canonical | yes | - | Action source states subsection. |
| `#### Pn: Process` | canonical | yes | - | Marked process step subsection. |
| `#### Otherwise` | canonical | yes | - | Fallback outcome subsection. |
| `Triggered` | non-canonical | no | warning | Legacy trigger wrapper. Use Element action or Events. |

### Action Process Items

In this table, `validation` supplies the result of an input check. In the [Login example](./actions.md#receive-and-result), indent `validation: V-LoginForm.result` one level under the step’s `receive:`.

| Item | Classification | Output | Diagnostic | Description |
| --- | --- | --- | --- | --- |
| `request` | canonical | yes | - | HTTP request block. |
| `receive` | canonical | yes | - | External result block. |
| `sync` | canonical | yes | - | Synchronous service or calculation detail. |
| `server` | canonical | yes | - | Server-side service call detail. HTTP method/path belongs under request. |
| `response` | canonical | yes | - | Response classification detail. |
| `validation` | canonical | yes | - | Validation process detail. |
| `when` | canonical | yes | - | Process guard. |
| `skip when` | canonical | yes | - | Skip guard. |
| `parallel` | canonical | yes | - | Parallel process group. |
| `resolve` | canonical | yes | - | Resolve process group. |
| `case` | canonical | yes | - | Process result branch. |
| `state` | canonical | yes | - | Immediate state transition effect. |
| `navigate` | canonical | yes | - | Immediate navigation effect. |
| `display` | canonical | yes | - | Display effect block. |
| `update` | canonical | yes | - | Partial update effect block. |
| `model` | canonical | yes | - | Structured model side effect. |
| `view` | canonical | yes | - | Structured view side effect. |
| `stop` | canonical | yes | - | Process case flow directive. |
| `save` | canonical | yes | - | Case transfer. |
| `restore` | canonical | yes | - | Case transfer. |
| `consume` | canonical | yes | - | Case transfer. |
| `discard` | canonical | yes | - | Case transfer. |
| `send when` | canonical | yes | - | Guard one request parameter. |
| `after initial display` | canonical | yes | - | Start an action once after initial display. |
| `continue` | canonical | yes | - | Process case flow directive. |
| `Effects` | non-canonical | no | warning | Legacy effect wrapper. |
| `input` | non-canonical | no | warning | Old process wrapper label. |
| `inputs` | non-canonical | no | warning | Old process wrapper label. |
| `condition` | non-canonical | no | warning | Old process wrapper label. |
| `conditions` | non-canonical | no | warning | Old process wrapper label. |
| `cases` | non-canonical | no | warning | Old process wrapper label. |

### Element Structured Properties

- `marker`
- `label`
- `label src`
- `placeholder src`
- `description`
- `help`
- `help src`
- `hint`
- `message`
- `message src`
- `sample`
- `source`
- `purpose`
- `text`
- `value`
- `src`
- `format`
- `initial value`
- `required`
- `readonly`
- `optional`
- `visible when`
- `hidden when`
- `disabled when`
- `variant`
- `tone`
- `validation`
- `input rule`
- `error text`
- `action`
- `action event`

Compare [type-specific keys](elements.md#common-types) with [common properties](elements.md#common-properties). Undefined properties are preserved extension items and receive information diagnostics.

### Layout Metadata Properties

Write these keys before `#### Items`. A [layout mode](layout.md#modes) occupies its own bullet. See [property values](layout.md#properties), [parent and child conditions](layout.md#conditions) and [warnings for missing viewports](layout.md#viewport).

- `active when`
- `align`
- `columns`
- `description`
- `disabled when`
- `enabled when`
- `gap`
- `hidden when`
- `justify`
- `marker`
- `overlay`
- `partial`
- `purpose`
- `selected when`
- `variant`
- `visible when`
- `wrap`

Undefined layout metadata is a preserved extension item and receives an information diagnostic.

### Slot Definition Properties

- `required`
- `default`
- `purpose`
- `description`

Compare [slot declarations and content](sections.md#slots). Undefined slot definition properties do not enter the render model and receive warning diagnostics.

### Section Structured Items

A dash in Diagnostic means the key alone raises no diagnostic. Values and placement can still trigger warnings. In Field Validations, for example, `scope: field` is redundant and `run` must be `client`. Unknown keys directly under Form Groups, Preview Scenarios or Business Rules produce an `Unknown structured item` warning and are omitted from output.

#### Form Groups

List one input ID per bullet under [fields](sections.md#form-groups).

| Item | Classification | Output | Diagnostic | Description |
| --- | --- | --- | --- | --- |
| `marker` | canonical | yes | - | Group marker, e.g. `F1`. |
| `description` | canonical | yes | - | Description of the group. |
| `purpose` | canonical | yes | - | Reason for grouping these fields. |
| `fields` | canonical | yes | - | List of field IDs. |
| `submit` | canonical | yes | - | Submission action, e.g. `submit: A-Submit`. |

#### View Context

Declare a [display variable](sections.md#view-context) with `type` and `values`.

| Item | Classification | Output | Diagnostic | Description |
| --- | --- | --- | --- | --- |
| `type` | canonical | yes | - | Use `boolean` for true or false and `enum` for named choices. |
| `values` | canonical | yes | - | Available choices. Append `*` to the default. |

#### View Context Samples

Select a [sample](sections.md#view-context-samples) by name with `view` in a scenario.

| Item | Classification | Output | Diagnostic | Description |
| --- | --- | --- | --- | --- |
| `view context key` | represented-extension | yes | - | Sample value keyed by View Context definition. |

#### Preview Scenarios

A [baseline named after a state](sections.md#preview-scenarios) takes only `samples` and `route`. Other names require `state`.

| Item | Classification | Output | Diagnostic | Description |
| --- | --- | --- | --- | --- |
| `state` | canonical | yes | - | Name of the state to display. |
| `model` | canonical | yes | - | Model used in this scenario. |
| `view` | canonical | yes | - | Sample name from View Context Samples. |
| `route` | canonical | yes | - | Example path parameters or fragment. |
| `samples` | canonical | yes | - | Values to display in elements and repeated rows. |
| `before` | canonical | yes | - | Place this scenario before the named state or scenario. |
| `cases` | canonical | yes | - | References to outcomes such as `A-SubmitLogin.P1.invalid`. |

#### Preview Scenario Route Entries

Indent each name and value under [route](sections.md#preview-scenarios).

| Item | Classification | Output | Diagnostic | Description |
| --- | --- | --- | --- | --- |
| `route parameter key` | represented-extension | yes | - | Route sample value keyed by screen route parameters. |

#### Preview Scenario Sample Entries

Indent each element ID under [samples](sections.md#preview-scenarios). Nest table and list rows under `rows`.

| Item | Classification | Output | Diagnostic | Description |
| --- | --- | --- | --- | --- |
| `element id` | represented-extension | yes | - | Sample value keyed by Element id. |
| `source row key` | represented-extension | yes | - | Sample row value keyed by source data columns. |

#### Validations

Nest a [message](validations.md#error-messages) under each constraint to vary the text.

| Item | Classification | Output | Diagnostic | Description |
| --- | --- | --- | --- | --- |
| `marker` | canonical | yes | - | Validation marker, e.g. `V1`. |
| `description` | canonical | yes | - | What this validation checks. |
| `target` | canonical | yes | - | Field, form group or incoming value to check. |
| `scope` | canonical | yes | - | Derived from the section. Explicit use raises a warning. |
| `run` | canonical | yes | - | Values other than `client` raise a warning. |
| `inputs` | canonical | yes | - | Field IDs to compare in a cross-field validation. |
| `rules` | canonical | yes | - | Rules included in this validation. |
| `constraints` | canonical | yes | - | Requirements such as `required` or `email`. |
| `check` | canonical | yes | - | Test, e.g. `check: digits, final 1..100`. |
| `when` | canonical | yes | - | Condition for running the check. |
| `message` | canonical | yes | - | Text to show on failure. |
| `messages` | canonical | yes | - | Messages on failure. Refer to them as `V-SubmitRequest.messages`. |
| `error code` | canonical | yes | - | ID declared in Error Codes. |

#### Business Rules

Compare [inputs](rules.md#inputs-expressions-and-mappings) and [named results](rules.md#named-decisions).

| Item | Classification | Output | Diagnostic | Description |
| --- | --- | --- | --- | --- |
| `marker` | canonical | yes | - | Rule marker, e.g. `R1`. |
| `description` | canonical | yes | - | Decision, e.g. `description: A registered email cannot be reused.` |
| `when` | canonical | yes | - | Condition, e.g. `when: account.status is locked`. |
| `effect` | canonical | yes | - | Effect, e.g. `effect: disable E-SignInButton`. |
| `message` | canonical | yes | - | Wording, e.g. `message: Account is locked.` |
| `messages` | canonical | yes | - | List of messages. Nonempty entries take precedence over `message`. |
| `appliesTo` | canonical | yes | - | Document the subject, e.g. `appliesTo: E-Name`. |
| `priority` | canonical | yes | - | Document priority, e.g. `priority: high`. |

#### Error Codes

In the [declaration](sections.md#error-codes), `ER1` is the marker and `ERR-EMAIL-ALREADY-REGISTERED` the ID.

| Item | Classification | Output | Diagnostic | Description |
| --- | --- | --- | --- | --- |
| `marker` | canonical | yes | - | Code marker, e.g. `ER1`. |
| `business rule` | canonical | yes | - | Required. ID of the violated rule. |
| `target` | canonical | yes | - | Required. Destination such as `E-EmailInput.error`. |
| `message` | canonical | yes | - | Required. Text for the error code table. |
| `display` | canonical | yes | - | Required. Display mode such as `inline`. |
| `tone` | canonical | yes | - | Intent of the message, e.g. `danger`. |
| `description` | canonical | yes | - | Cause or recovery instructions. |

#### History Fields

| Item | Classification | Output | Diagnostic | Description |
| --- | --- | --- | --- | --- |
| `label` | canonical | yes | - | Column heading. Defaults to the key. |
| `required` | canonical | yes | - | Set to `true` to require an entry. Defaults to false. |
| `type` | canonical | yes | - | `string` (default) or `date`. |

#### History

Compare [custom keys](history.md#history-fields) with [the start of the entry body](history.md#entry-metadata).

| Item | Classification | Output | Diagnostic | Description |
| --- | --- | --- | --- | --- |
| `field key` | represented-extension | yes | - | History entry metadata keyed by History Fields. |

### Nested element items and display values

#### Element Tabs Items

Put the [panel](../guide/gallery.md#part-tabs) under the tab name.

| Item | Classification | Output | Diagnostic | Description |
| --- | --- | --- | --- | --- |
| `panel` | canonical | yes | - | Region shown when selected. |
| `action` | canonical | yes | - | Action ID for selection. |
| `active when` | canonical | yes | - | Condition for selecting this tab. |

#### Element Accordion Items

Put [panel and open when](../guide/gallery.md#part-accordion) under the item name.

| Item | Classification | Output | Diagnostic | Description |
| --- | --- | --- | --- | --- |
| `panel` | canonical | yes | - | Region shown when expanded. |
| `action` | canonical | yes | - | Action ID for the item. |
| `open when` | canonical | yes | - | Condition for expanding this item. |

#### Element ActionMenu Items

Nest the [action ID](../guide/gallery.md#part-actionmenu) under the menu item.

| Item | Classification | Output | Diagnostic | Description |
| --- | --- | --- | --- | --- |
| `action` | canonical | yes | - | Action ID invoked by this item. |
| `tone` | canonical | yes | - | Meaning of this choice. |
| `disabled when` | canonical | yes | - | Condition that disables this item. |

#### Element Display Value Properties

Write `label` and `value` at the same depth. Nest metadata under the relevant property.

| Item | Classification | Output | Diagnostic | Description |
| --- | --- | --- | --- | --- |
| `value` | canonical | yes | - | Input or selection value. |
| `label` | canonical | yes | - | Display value property. |
| `placeholder` | canonical | yes | - | Display value property. |
| `text` | canonical | yes | - | Read-only text. |
| `message` | canonical | yes | - | Display value property. |
| `hint` | canonical | yes | - | Display value property. |
| `href` | canonical | yes | - | Link destination. |
| `src` | canonical | yes | - | Display value property. |
| `alt` | canonical | yes | - | Display value property. |

#### Element Display Value Metadata

See [source types and examples](elements.md#element-source-metadata).

| Item | Classification | Output | Diagnostic | Description |
| --- | --- | --- | --- | --- |
| `kind` | canonical | yes | - | Value type such as fixed text or data. |
| `source` | canonical | yes | - | Source of the value. |
| `format` | canonical | yes | - | Display format. |

## Action Grammar

Indent `params:` under a [navigation case](actions.md#navigation) or [server operation](rules.md#action-result-cases), then indent each argument one more level (`params_block`). Only HTTP request parameters (`request_param`) take a nested `send when`, at most once per parameter. A step’s `result:` lists expected results. Match responses with `response` under `case:`.

To read a validation result, use `receive_block` as the `process_item`. Inside it, `validation: V-LoginForm.result` is a `key_value`. Writing `validation: V-LoginForm` directly under the step triggers a warning. Under `receive`, some mistakes go undetected. [Check the ID and the result suffix](./actions.md#receive-and-result).

In a [process branch](./actions.md#case-and-otherwise), only one of stop and continue may appear, last in the case. Neither applies to Otherwise. Start the collecting step’s name with Resolve for [parallel steps](./actions.md#parallel-and-resolve).

```ebnf
actions_section = h2 , "Actions" , { action_entity | section_prose } ;
action_entity = action_heading , { action_item | entity_prose } ;
action_heading = h3 , [ marker , ":" ] , action_id , inline_text ;

action_item = data_block | from_block | process_block | otherwise_block ;
data_block = h4 , "Data" , { bullet , data_declaration } ;
data_declaration = ? action data name and type with nested source, scope or fields ? ;
from_block = h4 , "From" , { bullet , state_name } ;
otherwise_block = h4 , "Otherwise" , { outcome_item } ;

process_block = h4 , process_marker , ":" , "Process" , inline_text ,
                { process_item | process_case | immediate_effect } ;
process_item = request_block | receive_block | sync_block | server_block
             | result_block | when_item | skip_when_item | parallel_group | resolve_group ;
request_block = bullet , "request:" , { request_item } ;
result_block = bullet , "result:" , { bullet , inline_text } ;
receive_block = bullet , "receive:" , { bullet , key_value | bullet , reference } ;
sync_block = bullet , "sync:" , { bullet , sync_detail | bullet , key_value } ;
server_block = bullet , "server:" , { bullet , service_call | bullet , key_value | bullet , params_block } ;
when_item = bullet , "when:" , expression ;
skip_when_item = bullet , "skip when:" , expression ;
parallel_group = bullet , "parallel:" , name ;
resolve_group = bullet , "resolve:" , name ;
process_case = bullet , "case:" , letter , { name_char } , { outcome_item } , [ flow_directive ] ;
flow_directive = bullet , "stop" | bullet , "continue" ;
immediate_effect = bullet , ( "state:" | "navigate:" | "model:" | "view:" ) , expression
                 | bullet , ( display_block | update_block ) ;
```

## Non-Canonical Forms

Use [the process and case example](actions.md#case-and-otherwise) to write outcomes inside each case. The following forms are recognized only for diagnostics or compatibility.

- `Triggered`: Legacy trigger wrapper. Use Element action or Events.
- `Effects`: Legacy effect wrapper.
- `input`: Old process wrapper label.
- `inputs`: Old process wrapper label.
- `condition`: Old process wrapper label.
- `conditions`: Old process wrapper label.
- `cases`: Old process wrapper label.
- HTTP method/path entries such as `POST /login` under `server:`. Put them under `request:`.
- Raw framework attributes such as htmx attributes, CSS selectors, raw colors, pixel dimensions and CSS classes. Use [relative width presets](elements.md#width) on supported inputs.

## Semantic Constraints

These constraints are intentionally outside the EBNF body:

- One document represents one screen.
- Only one state may be marked as initial with `*`.
- Referenced `E-*`, `L-*`, `A-*`, `R-*`, `V-*`, `ERR-*`, and `SCR-*` IDs should exist in the related document set. Check [uniqueness across viewports](ids.md#sharing-ids-across-viewports).
- `Heading` uses `level: 1` through `level: 6`.
- `variant` is priority: `primary`, `secondary`, or `tertiary`.
- `tone` is semantic intent: `neutral`, `info`, `success`, `warning`, or `danger`.
- `display` and `update` describe user-visible results and partial replacement semantics, not raw framework attributes.
- View Context definitions are limited to `boolean` or `enum`.
- `server:` does not represent an HTTP request. HTTP requests are written under `request:`.

## Sync Diagnostics

See [process steps](actions.md#blocks) for a `sync:` example. Value-less service or calculation entries and key/value entries under `sync:` are standard process details, not extension item information diagnostics. Unknown process detail blocks outside the canonical Action EBNF may still be retained as extension data with information diagnostics.
