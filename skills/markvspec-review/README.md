# Review your specification with `markvspec-review`

[日本語](README.ja.md)

Use this skill to check how a screen specification you or an AI wrote expresses decisions you have already made. For example, if you wrote “The submit button is disabled while sending,” ask how to make the preview reflect that intent. You can provide a `.vspec.md` file, a Markdown draft, or an excerpt. The AI edits files only when you also ask for edits.

## Get and register the skill

1. The `markvspec-review` folder containing this guide is the complete skill. If you already have the folder, proceed to step 2. If you’re reading this guide on GitHub, download and extract the source ZIP for the same revision as the README you’re viewing, or check out that revision, and use `skills/markvspec-review/`. Record the commit you used. The v0.9.5 release does not include this skill.
2. Follow your AI tool’s instructions to register the entire `markvspec-review` folder. Keep [SKILL.md](SKILL.md) and [references/](references/) together. For example, in Codex, copy the folder to `.agents/skills/markvspec-review/` at the root of the project that contains your spec, then start a new session there. [Codex skill setup](https://developers.openai.com/codex/skills)
3. To also check with the CLI, use Node.js 22 or later and npm. Run `npx @markvspec/cli@0.9.5 --version` and check that it prints `0.9.5`. The validation below uses the same CLI version.

## Ask for a review of your spec

Replace the filename in this example with your own. In Codex you can select the skill with `$markvspec-review`. If you supply an excerpt, include any relevant states and actions you have available.

> Use `markvspec-review` to review how `signup.vspec.md` is written. Leave the file untouched. Show the original text, what the current notation does, and the smallest change that expresses the same intent. List CLI 0.9.5 diagnostics separately from suggestions and tell me what you could not verify.

## Check the response against your spec

This example assumes `signup.vspec.md` declares a `submitting` state and a submit action that enters it, and neither the button nor its parent has a disabling condition.

> **CLI diagnostics.** CLI 0.9.5 reported zero errors and zero warnings with `validate --fail-on-warnings`.
>
> **Suggestion.** The `## Notes` section in `signup.vspec.md` says, “The submit button is disabled while sending.” Prose alone leaves the button active in the preview. Add `- disabled when: submitting` to `### E-Submit Button` under `## Elements` to keep the button visible and disable it in the existing `submitting` state.

The AI may suggest changes grounded in your spec even when the CLI reports no diagnostics. Check the quoted text, heading, and state name against the source. If two passages disagree, check both and decide which expresses the intended behavior. Leave open decisions unresolved. Any check that needed an unavailable CLI or referenced file is unverified.

## Try the suggestion on a copy

1. Copy the spec into a working folder and apply only the suggestion you want to test. If it references templates or partials, copy those too and preserve the folder structure. For an excerpt, prepare a test `.vspec.md` that includes the relevant states and elements.
2. If you have access to the CLI, run the following command from the folder containing the copy and check for errors and warnings. Substitute the name of your copy. If you can’t use the CLI, mark CLI validation as unverified and continue to step 3.

   ```sh
   npx @markvspec/cli@0.9.5 validate signup.vspec.md --fail-on-warnings
   ```

3. To check visibility or which controls are enabled, you need the MarkVSpec extension for VS Code. Open the copy, run **MarkVSpec: Open Preview**, and compare **State Views**. In the example, check that the submit button is enabled in the initial state and is visible but disabled in `submitting`.
4. Compare the copy with the original. Check that the only differences are the notation you tested and that existing IDs and transition targets match. Use the results to decide whether to apply the change to the original.
