# MarkVSpec VS Code Extension

Describe a screen’s layout and behavior in one Markdown file (`.vspec.md`). Share the file with your AI assistant, then use MarkVSpec in VS Code to review the same specification alongside a live wireframe. Diagnostics and syntax highlighting help you edit the file.

[See how MarkVSpec works](https://wamukat.github.io/markvspec/en/concepts/)

画面の配置と動作を一つの Markdown ファイルに書いて AI に伝えます。同じファイルを VS Code で開き、仕様書と画面を並べて確認できます。[MarkVSpec の考え方](https://wamukat.github.io/markvspec/ja/concepts/)

## Get Started

For your first screen, copy the Markdown from [Hello Screen](https://wamukat.github.io/markvspec/en/start/#hello-source)
into a new file in VS Code. Save it as `hello.vspec.md`.
If you already have a `.vspec.md` file, open it instead.

With the file active, open the preview in any of these ways:

- Run `MarkVSpec: Open Preview` from the Command Palette.
- Click **Open Preview** at the top right of the editor. Look for a magnifying glass over a split window, just before the HTML and PDF icons.
- Right-click the file in Explorer and select `Open Preview`.

![Open Preview is the first icon here, followed by HTML and PDF export](assets/preview-tools.png)

For Hello Screen, keep the Markdown on the left. In the preview on the right, find **State Views → mobile → idle**.
Change the button label from `Continue` to `Next` and watch the wireframe update.

![The Continue label in hello.vspec.md matches the button in the preview](assets/preview-hello.png)

[Open the screenshot at full size](https://raw.githubusercontent.com/wamukat/MarkVSpec/main/packages/vscode-extension/assets/preview-hello.png)

If the preview does not update, check the **Problems** panel for diagnostics
and run `MarkVSpec: Refresh Preview` from the Command Palette.

Use `MarkVSpec: Export Static HTML` to write a standalone HTML file for the
active MarkVSpec document. Use `MarkVSpec: Export PDF` when you need a PDF.

For current preview/export limitations, including PDF export requirements, see
[Known limitations](https://wamukat.github.io/markvspec/en/reference/limitations/).

## Updating to 0.9.0

Open the login example to compare states by viewport and follow individual outcomes in the flowchart. Update the CLI alongside the extension for consistent PDF output. Revalidate nested request keys. The CLI still reports nested parameters as blocked during evaluation.

## Updating from 0.7.1

Use the [migration guide](https://wamukat.github.io/markvspec/en/guide/migration/) to review new diagnostics and align the extension and CLI versions. Explore Screen Data, Entry Points and named decisions in the [contract examples](https://github.com/wamukat/markvspec/tree/main/examples/08-contracts).

## Repository Examples

Browse the [example gallery](https://wamukat.github.io/markvspec/examples/) or open these files in the repository.

- `examples/01-basics/hello-screen.vspec.md` is the smallest useful document.
- `examples/04-real-world-screens/login-basic.vspec.md` covers a compact authentication flow with validation feedback scenarios.
- `examples/02-states/async-loading.vspec.md` covers request send and response states.
- `examples/02-states/scenario-samples.vspec.md` covers Preview Scenario data variations over baseline Element samples.
- `examples/02-states/responsive-profile.vspec.md` covers mobile and desktop layouts.
- `examples/03-actions/event-triggers.vspec.md` covers non-click events and lifecycle triggers.
- `examples/03-actions/form-submit-flow.vspec.md` covers validation, server call, and navigation.
- `examples/03-actions/single-field-validation.vspec.md` covers focused single-field validation contracts.
- `examples/03-actions/toast-feedback.vspec.md` covers non-modal toast feedback and targetless toast display.
- `examples/03-actions/parallel-initial-load.vspec.md` covers parallel server calls and `Resolve`.
- `examples/04-real-world-screens/notice-detail.vspec.md` covers Display Content Spec fields.
- `examples/04-real-world-screens/profile-edit-rich.vspec.md` covers extended form, media, list, and dialog element types.
- `examples/04-real-world-screens/search-list.vspec.md` covers search, filters, pagination, and table sample rows.
- `examples/05-reuse/template-shell.vspec.md` covers template slots.
- `examples/05-reuse/profile-page-with-template.vspec.md` covers template composition, route params, partial host metadata, and `display.partial` refresh.
- `examples/05-reuse/profile-summary.partial.vspec.md` covers partial routes and partial-local states.
- `examples/06-structured-sections/history-and-errors.vspec.md` covers Error Codes, History Fields, and History.

The active examples use short heading markers such as `L1`, `1`, and `A1` for
preview readability; MarkVSpec references still use stable IDs such as
`L-LoginPage`, `E-PageTitle`, and `A-SubmitLogin`.

## Local Development

From the repository root:

```sh
npm install
npm run build
```

Then open this repository in VS Code, select `Run MarkVSpec Extension`, press
`F5`, and open the preview from the editor title, Explorer context menu, or
`MarkVSpec: Open Preview` in the extension development host.

To install a locally built VSIX:

```sh
npm run package:vsix -w packages/vscode-extension
code --install-extension dist/markvspec-<version>.vsix
```

## Realtime Preview Smoke Check

Use this quick check after changing preview update behavior:

1. Open `examples/04-real-world-screens/login-basic.vspec.md`.
2. Run `MarkVSpec: Open Preview`.
3. Open the `MarkVSpec` output channel.
4. Toggle Layout, Element, and Action markers and confirm marker labels remain
   readable in the wireframe and generated document.
5. Edit an existing Element display value, such as a `value:` or `placeholder:`
   line, without saving.
6. Confirm the preview updates after the debounce window and the output contains
   `phase=fragment-patch`, `patchSuccess=true`, and `patchReason=applied`.
7. Add or remove an Element or Layout item.
8. Confirm the preview still updates and the output contains `phase=full-render`
   with a full render reason.

## Verification

```sh
npm run typecheck
npm test
npm run build
npm run package:vsix -w packages/vscode-extension
```
