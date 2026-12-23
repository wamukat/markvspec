# First Screen

Rename a button to see how the specification separates its wording from its behavior.

<div id="create-it"></div>

## Create Hello Screen and rename its button

1. With the MarkVSpec extension installed, open an empty folder in VS Code. Save the [complete Hello Screen example](./index.md#hello-source) as `hello.vspec.md`.
2. Run `MarkVSpec: Open Preview` from the Command Palette.

Under `## Elements`, find `E-ContinueButton`. Replace `- label: Continue` with `- label: Next` and save.

**Before and after** — Compare the two IDs beside the button.

![Continue beside E-ContinueButton and A-Continue](../../assets/walkthrough/continue.png) ![Next beside the same two IDs](../../assets/walkthrough/next.png)

Only the button label changes. Its `action: A-Continue` still leaves the screen in `idle`.

<div id="what-to-check"></div>

## What This File Represents

`hello.vspec.md` is the smallest useful unit for writing one screen as reviewable
Markdown. It does not define implementation components or CSS. It puts the
screen information in this order:

- `id` / `type` / `title` / `route`: document metadata.
- `# SCR-*`: the screen heading, readable title, and screen ID.
- `States`: screen states used by preview and actions.
- `Layout`: screen groups and item order.
- `Elements`: headings, prose, buttons, and other semantic UI pieces.
- `Actions`: changes caused by user interaction.

You do not need a complete specification on the first pass. Aim for enough
states, elements, layout, and actions to produce a meaningful wireframe preview.

<div id="what-to-change-next"></div>

## Adapt Hello Screen to your own screen

When you adapt Hello Screen to your own screen, change it in this order:

1. Update Front Matter `id`, `title`, and `route`. Match the ID and title in the first heading. For example, use `# SCR-VISIT Book a visit` for `id: SCR-VISIT` and `title: Book a visit`.
2. Replace `Elements` labels and text with real screen copy.
3. Reorder `Layout` `Items` to match the screen.
4. Update button and link `action` references to match the intended behavior.

When you need inputs, validation, or server requests, use [Guide](../guide/index.md)
and [Recipes](../recipes/index.md) instead of stretching the Hello Screen example.

<div id="next"></div>

## Explore the preview

- [Preview](./preview.md)
