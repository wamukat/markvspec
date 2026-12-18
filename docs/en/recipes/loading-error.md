# Loading And Error

<div id="when-to-use"></div>

<div id="target-result"></div>

## Distinguish an empty list from a failed request

In [Async Fetching](../../../examples/showcase/async-loading.html), compare `fetching`, `loaded`, `empty` and `fetch-error` under **State Views**. Zero rows give “No items are available.” A failure gives “Items could not be loaded.”

Compare the **mobile** views in the English example. The empty message sits below the status area. The error appears inside it.

![The empty view shows No items are available.](../../assets/walkthrough/async-empty.png) ![The failed request shows Items could not be loaded.](../../assets/walkthrough/async-error.png)

That example starts with **Refresh**. For an automatic request when the screen opens, use the excerpt below.

For an automatic request, separate the [pre-initial and initial states](../reference/sections.md#states). The `+` in `before-load+` marks where `page.load` starts before display. The `*` in `loading*` marks the first view while the request is pending.

The excerpt covers waiting, an empty result, failure and retry. To show rows as well, first locate `E-ItemsTable` under `Elements` in [Async Fetching](../../../examples/showcase/async-loading.html) and its entry in `Layout` → `Items`. The first defines the table and the second places it.

1. Add the excerpt to a new screen. Both `page.load` and the retry button call `A-LoadItems`. This version uses `loading` while waiting and `error` after failure.
2. Adjust `/items` and the empty and error messages. The excerpt omits the list for `loaded`. Define a table such as `E-ItemsTable` from the example and add it to `Items`.
3. With the sample text, switch to `empty` and check for “No items yet”. Switch to `error` and check that “Could not load items” replaces it and the Retry button appears.

<div id="minimal-shape"></div>

## Define the initial request and retry

This is a screen body example. In a new `.vspec.md` file, place it under the
front matter and `# SCR-* ...` screen heading.

```markdown markvspec-fragment section=screen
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
- E-EmptyMessage
- E-ErrorMessage
- E-RetryButton

## Elements

### E-LoadingMessage Text

- visible when: loading
- text: Loading items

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

- States before and after the request are readable.
- Loading, loaded, empty, and error are separately traceable.
- Empty and failure are separate cases.
- Message and retry placement is clear to the reader.
- Each required trigger is present, such as initial load, retry, or filter change.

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
