# Screen Data

Use `## Screen Data` for values several actions need, `#### Data` inside an action for inputs local to that operation, and `## View Context` for display choices such as an active tab.

Suppose someone opens [Listing](../../../examples/showcase/listing.html) at `/listing?page=3`. A later action needs to know they’re on page 3. To make that possible, receive the page number from the URL and pass it to the screen’s search criteria.

## Read the page number from the URL

Listing declares `route: /listing` in its front matter. List the incoming parameters under `### GET route` in [`## Entry Points`](../reference/actions.md#entry-points). These two parameters differ in how long the screen needs them.

```markdown markvspec-skip reason=requires-cross-section-context
## Entry Points

### GET route

- params:
  - page:
    - target: ${model.検索条件.ページ番号}
    - on missing: 1
    - validation: V-Page
    - replace:
      - 0: 1
  - restoreInput:
    - type: boolean
    - on missing: false
```

- **Keep the page number for later.** The `target` on `page` specifies where the value goes. If the URL omits `page`, as in `/listing`, `on missing: 1` supplies the first page. An empty value such as `?page=` fails validation.
- **Use a flag only at startup.** Give `restoreInput` a type of `boolean`. It defaults to `false` when omitted. You can read `${entry.restoreInput}` only while receiving the parameters and initializing the screen.

Read `?page=0` as an input to the specification. Changing the address of the showcase page will only navigate your browser. The input check in `V-Page` accepts 0, then `replace` changes it to 1. The result passes the final check for a value of at least 1. See [the order of checks and defaults](../reference/actions.md#receiving-parameters).

## Pass the page number to the search criteria

Follow `target: ${model.検索条件.ページ番号}` to the declaration in `## Screen Data`. Listing uses the Japanese names `検索条件` for the search criteria and `ページ番号` for the page number.

```markdown markvspec-skip reason=requires-cross-section-context
## Screen Data

- 検索条件: object
  - source: GET route
  - scope: Listing
  - fields:
    - ページ番号: integer
    - 順序: string
    - 利用状態: string
```

Under `fields`, `ページ番号: integer` sets the type of the page number. The declaration identifies where the data comes from (`source: GET route`) and where you can use it (`scope: Listing`).

**Declaring the field alone leaves it unset.** Once the screen accepts the parameters, `target` directs the value 3 to the page number field. Later actions can read it as `${model.検索条件.ページ番号}`. The declaration does not save the value beyond the life of the screen.

## Follow a value into a request

Listing stops at the declaration. Switch to [Catalog](../../../examples/editor/catalog.html) and use **Download** to save `catalog.vspec.md`. Open the file in VS Code and run `MarkVSpec: Open Preview`. In **Entry Points**, trace `page` on `GET /catalog` to `${model.検索条件.ページ番号}`. In **Request parameters**, find the same expression under `A-Content.P1` for `GET /content`. The preview shows the connection. An unknown value there says nothing about network success.

To check values with the [CLI](../reference/cli.md#evaluation), save the following as `start.json` beside the screen.

```json
{"query":"page=3&usageStatus=","branch":"P1.allowed"}
```

Run this command in that directory after each change. It evaluates the selected branch locally without contacting a server.

```bash
markvspec evaluate catalog.vspec.md start.json
```

1. Find the number `3` in `input.model.検索条件.ページ番号`. In the top-level `requests` list, find `step` equal to `A-Content.P1`. Its `params` entry for `page` should have `status` of `send` and `value` of `3`. Change `page=3` to `page=0` and check that both values become `1`.
2. In that same step, empty `usageStatus` becomes `null`. Its `send when` condition excludes it, so its status is `omitted`. Set `usageStatus=1` and check for `send` and the string `"1"`.
3. Check **which requests run at startup** in `initialization.requests`. The allowed branch schedules `/content` after the first display. Switch to `P1.denied` and the list becomes empty. The top-level list still describes candidates.
4. Restore the original JSON and change just `page=3` to `page=`. Check `errors` for `Invalid page`. Correct the input before checking the model again.

## Separate action inputs from display choices

Group values shared by several actions in [`## Screen Data`](../reference/actions.md#screen-data). When a value belongs with a particular action, you can declare it alongside that action.

In [Registration](../../../examples/showcase/screen-data.html), the [`#### Data`](../reference/actions.md#action-data) subsection of `A-Send` in `## Actions` declares the form input (`登録入力`). The request reads the email address as `${model.登録入力.mailAddressPc}`. The line `scope: ready` specifies when the input is available. Moving the declaration to `## Screen Data` leaves both the reference and the scope unchanged.

For a choice that only affects the display, such as which tab to show, declare `selectedTab` in [`## View Context`](../reference/sections.md#view-context). Refer to it as `${view.selectedTab}` in a visibility condition. Use [View Context Samples](../reference/sections.md#view-context-samples) to compare the display for different selections.

Check [section order and reference scope](../reference/sections.md) and include only the sections your screen needs. Put [business decisions](./validation.md) in `## Business Rules` and requests or transfers between screens in [Actions](./actions.md).
