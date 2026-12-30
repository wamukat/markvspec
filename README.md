# MarkVSpec

<p>
  <img src="assets/markvspec-icon.svg" alt="MarkVSpec" width="96">
</p>

**Write a screen specification in Markdown and preview it as you edit.**

Describe the layout and the outcome of each action in one Markdown file per screen. Open it in VS Code to review the specification alongside a live preview and agree on the behavior with your team before implementation.

For a login screen, compare the form before submission and during authentication. [How MarkVSpec works](https://wamukat.github.io/markvspec/en/concepts/)

- Check the wireframe as you edit.
- Export HTML or PDF for review.
- Use Git diffs to see exactly what changed.

日本語の説明は [README.ja.md](README.ja.md) を参照してください。

![Login specification source next to the MarkVSpec VS Code preview](assets/MarkVSpec.gif)

## Try It

1. [Open the registration form in your browser](https://wamukat.github.io/markvspec/examples/editor/form-submit-flow.html). No installation is required.
2. Under `E-SubmitButton`, change `- label: Submit` to `- label: Apply`. Check the button in the preview and confirm that the action is still `A-SubmitRequest`. The preview sends no request.
3. Use **Download** to save your version. [Continue editing in VS Code](https://wamukat.github.io/markvspec/en/start/preview/) or [try a different control](https://wamukat.github.io/markvspec/en/guide/gallery/).

### Preview a file in VS Code

You do not need to clone this repository to try MarkVSpec.

If you’re upgrading from 0.9.6 to 0.10.0, see [what changes when validation omits `run`](https://wamukat.github.io/markvspec/en/guide/migration/#validation-run-migration).

1. Install the VS Code extension from the
   [VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=wamukat.markvspec).

   ```sh
   code --install-extension wamukat.markvspec
   ```

2. Open your downloaded `.vspec.md` file in VS Code. For a fresh example, create `hello.vspec.md` in any folder.

3. For the fresh example, paste the Hello Screen source from the
   [Start guide](https://wamukat.github.io/markvspec/en/start/) and save it.

4. Select the file tab, press **F1** and run the following command. Check for Apply in the edited form or Continue in Hello Screen.

   ```text
   MarkVSpec: Open Preview
   ```

## Where To Go Next

- [Try the registration example in your browser](https://wamukat.github.io/markvspec/en/guide/#workshop)
- [Website](https://wamukat.github.io/markvspec/)
- [Start in 5 minutes](https://wamukat.github.io/markvspec/en/start/)
- [Examples](https://wamukat.github.io/markvspec/examples/)
- [Edit an existing specification in the Guide](https://wamukat.github.io/markvspec/en/guide/)
- [Look up property values and constraints in the Reference](https://wamukat.github.io/markvspec/en/reference/)
- [Recipes](https://wamukat.github.io/markvspec/en/recipes/)
