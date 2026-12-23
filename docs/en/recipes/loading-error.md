# Loading And Error

<div id="when-to-use"></div>

<div id="target-result"></div>

## Distinguish an empty list from a failed request

In [Async Fetching](../../../examples/showcase/async-loading.html), compare `fetching`, `loaded`, `empty` and `fetch-error` under **State Views**. Zero rows give “No items are available.” A failure gives “Items could not be loaded.”

### Start with the Refresh button

Copy the example’s **Markdown source** to `async.vspec.md` in VS Code. Follow `E-RefreshButton` to `A-RefreshItems`. Its `From` list allows a first request in `idle` and a retry in `fetch-error`, plus updates from `loaded` and `empty`.

Change `path: /items` to `path: /tasks` in P1. Leave `route: /async-loading` alone. Save and run `MarkVSpec: Open Preview`. In **Action Details**, check for `GET /tasks`. An unchanged endpoint produces the same wireframes. No network request runs in preview.

Compare the **mobile** views in the English example. While waiting, Refresh is disabled and a spinner appears. On success, the table shows two sample rows.

![Fetching items appears inside the status area and Refresh is disabled](../../assets/walkthrough/async-fetching-en.png)

![The loaded table contains Account setup and Billing review, with Refresh available again](../../assets/walkthrough/async-loaded-en.png)

Follow `A-RefreshItems.P1.response` to `A-HandleItemsResponse`. Check that a successful response with no rows leads to `empty` and a failed response leads to `fetch-error`. A send failure goes straight to `fetch-error`. Compare each case’s `state` with the message’s `visible when` condition. The empty message sits below the status area. The error appears inside it.

![The empty view shows No items are available.](../../assets/walkthrough/async-empty-en.png)

![The failed request shows Items could not be loaded.](../../assets/walkthrough/async-error-en.png)

To try an automatic request, start a separate file below.

For an automatic request, separate the [pre-initial and initial states](../reference/sections.md#states). The `+` in `before-load+` marks where `page.load` starts before display. The `*` in `loading*` marks the first view while the request is pending.

The example below includes the table so you can compare the loaded and empty states.

1. Save the complete screen below. Both `page.load` and the retry button call `A-LoadItems`. This version uses `loading` while waiting and `error` after failure.
2. Change `/items` to `/tasks` in the shared request and save.
3. With the sample text, switch to `empty` and check for “No items yet”. Switch to `error` and check that “Could not load items” replaces it and the Retry button appears.

<div id="minimal-shape"></div>

## Define the initial request and retry

Save the full example as `items.vspec.md` before adapting it.

```markdown markvspec
---
id: SCR-ITEMS
type: screen
title: Items
locale: en
---

# SCR-ITEMS Items

## States

- before-load+
- loading*
- loaded
- empty
- error

## Layout: mobile

### L-Content Content area

- stack
- gap: md

#### Items

- E-LoadingMessage
- E-ItemsTable
- E-EmptyMessage
- E-ErrorMessage
- E-RetryButton

## Elements

### E-LoadingMessage Text

- visible when: loading
- text: Loading items

### E-ItemsTable Table

- source: data
- Columns:
  - name: Name
  - status: Status
- sample rows:
  - row:
    - name: Account setup
    - status: Ready
- visible when: loaded

### E-EmptyMessage Text

- visible when: empty
- text: No items yet

### E-ErrorMessage Text

- visible when: error
- text: Could not load items
- tone: danger

### E-RetryButton Button

- label: Retry
- visible when: error
- action: A-LoadItems

## Events

- page.load: A-LoadItems

## Actions

### A-LoadItems Load items

#### From

- before-load
- loaded
- empty
- error

#### P1: Process Request items

- request:
  - method: GET
  - path: /items
- case: sent
  - state: loading
- case: send-failed
  - state: error

### A-HandleItemsResponse Handle items response

#### From

- loading

#### P1: Process Apply items response

- receive:
  - response: A-LoadItems.P1.response
- case: success
  - response: 200 item list
  - state: loaded
- case: empty
  - response: 200 empty list
  - state: empty
- case: failure
  - response: network error or 5xx
  - state: error
```

## Authoring Notes

- Make `loading` explicit as the temporary state around the request.
- Empty is not failure. Model it as a valid response with a separate `case:`.
- Put error messages, empty messages, and retry buttons in elements so their placement is clear.
- If retry exists, connect the Retry button to the same load action with `action: A-*`.
- For initial data loading, write `page.load` in `## Events`.

## Verify

1. In `items.vspec.md`, check that both `page.load` and `E-RetryButton.action` point to `A-LoadItems`. Its `From` must allow `before-load` and `error`.
2. Reopen preview and check **Action Details** for `GET /tasks` and `sent` → `loading`. If you see `/items`, correct P1 in this file. Follow `A-LoadItems.P1.response` into the second action.
3. In **State Views**, compare “Loading items”, the Account setup row, “No items yet” and “Could not load items”. Only `error` offers Retry. If two results overlap, inspect the corresponding elements’ `visible when` lines.

## Common Pitfalls

- Omitting loading leaves the in-flight UI undefined.
- Combining empty and error makes user messaging and response handling ambiguous.
- Writing only `success` and leaving failure in prose makes the failure path easy to miss.
- Spinner size and animation duration are not the main purpose of MarkVSpec. Express user-visible meaning with `E-LoadingMessage` and `state: loading`.
- Do not turn response notes into a full API specification. Keep only the conditions needed for screen branching.

## Related Example

- [Async Fetching](../../../examples/showcase/async-loading.html): Request, loading, loaded, empty, and error states.
- [Display Updates](../../../examples/showcase/display-effects.html): User-visible feedback such as messages, toasts, and dialogs.

## Related Reference

- [States Guide](../guide/states.md)
- [Actions Guide](../guide/actions.md)
- [Elements Reference](../reference/elements.md)
- [Actions Reference](../reference/actions.md)
- [Limitations Reference](../reference/limitations.md)
