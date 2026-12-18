# MarkVSpec extension development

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
