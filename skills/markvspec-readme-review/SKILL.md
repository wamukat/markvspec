---
name: markvspec-readme-review
description: "Improve or review MarkVSpec README files. Use when creating, rewriting, scoring, or polishing README.md / README.ja.md, especially for public OSS-facing clarity, Japanese wording quality, quick start accuracy, screenshots, examples, and user-facing product positioning."
---

# MarkVSpec README Review

Use this skill when the user asks to create, rewrite, evaluate, or improve the
MarkVSpec README. The goal is a public OSS README that a first-time user can
understand, try, and trust.

## Core Rule

Write for humans evaluating the product, not for maintainers explaining the
implementation. Start from the user's job and the product value. Introduce DSL
details only when they help the reader try or judge the tool.

Do not overrate the README. If wording is mixed-language, vague, internally
focused, or confusing, call that out directly and lower the score.

If the user gives a baseline score, accept that score as the working premise
unless they explicitly ask for an independent score. You may add your own
assessment, but do not argue the user's score upward before addressing the
concrete defects they identified.

## Inputs To Inspect

Before rewriting, inspect the current project state:

- `README.md` and `README.ja.md`
- `AGENTS.md` for the intended language split and documentation policy
- `package.json`
- `packages/cli/package.json`
- `packages/vscode-extension/package.json`
- `examples/01-basics/hello-screen.vspec.md`
- one real-world example under `examples/04-real-world-screens/`
- `docs/ja/examples/index.md` and `docs/en/README.md` when links or
  documentation routes are being changed

Use external README examples only for structure and readability patterns. Do not
copy their product claims or tone wholesale.

Useful reference patterns:

- GitHub `awesome-copilot/create-readme`: concise OSS README, avoid dumping
  license/contributing/changelog sections when dedicated files exist.
- `readme-generator`: research first, analyze the project, lead with human value,
  keep quick start runnable.

## Quality Bar

A 100-point MarkVSpec README should:

1. State what MarkVSpec is in one plain sentence.
2. Explain who it is for and what problem it solves before explaining syntax.
3. Show the product with a real screenshot or generated example near the top.
4. Provide a runnable quick start in a small number of steps.
5. Make VS Code extension usage and CLI usage both discoverable.
6. Link to examples that actually exist.
7. Describe what MarkVSpec is not, so expectations are clear.
8. Explain the authoring model with short examples, not a full DSL dump.
9. Keep Japanese README prose natural and consistent.
10. Avoid unexplained internal vocabulary.
11. Avoid half-translated phrases such as "Markdown source" or "static HTML
    preview" in Japanese prose; use natural Japanese such as "Markdown の記述" and
    "HTML 表示" unless quoting a command or official product label.
12. Avoid terms like "安定 ID" and "marker" unless the README first explains who
    uses them and why the reader needs to care. Prefer "画面部品の名前" for
    introductory copy.
13. Keep implementation details behind user-facing benefits.
14. Use tables only when they improve scanning.
15. Keep commands accurate for the current package names and extension ID.
16. Keep screenshots, alt text, and captions aligned with what the image shows.
17. Put deeper DSL references in docs links instead of bloating the README.
18. Use consistent language per file: Japanese README in Japanese, English README
    in English, with code and command names left as literals.
19. Mention limitations honestly without making the product sound weaker than it
    is.
20. End with clear next links: docs, examples, marketplace, or website.

## Language Responsibility

MarkVSpec's project notes currently define `README.md` as the English project
overview and `README.ja.md` as the Japanese project overview. If the files do
not match that responsibility, treat it as a README defect.

Before a bilingual rewrite:

1. Compare `AGENTS.md` with the actual language of `README.md` and
   `README.ja.md`.
2. If they conflict, state the conflict explicitly.
3. Prefer restoring the documented split: English in `README.md`, Japanese in
   `README.ja.md`, unless the user gives a different product/OSS strategy.
4. Keep the two files structurally aligned, but write each one naturally in its
   own language. Do not make the Japanese version a literal translation of the
   English version, or vice versa.

Follow the [project verification policy](../../AGENTS.md). Distinguish the
repository README, extension README and site landing page. Trace shared examples
and screenshots once per applicable version, then verify each entry point in
context. A changed command, linked page or installation step can invalidate a
quick start even when its text is unchanged. Keep separate scores and evidence
for each required document and language.

## Review Workflow

Follow the [project guidance on roles and model selection](../../AGENTS.md#司令塔とモデルの選択).
Delegate link and command checks, image inspection, and independent assessment
to the corresponding roles. The lead checks their evidence against the README
claims and decides what to revise in each language.

1. Read the inputs above and note mismatches between README claims and project
   reality.
2. Score the current README out of 100. Use a strict public-facing standard:
   90+ excellent, 75 usable but clearly improvable, 60 understandable with major
   gaps, 45 confusing or inconsistent, below 30 misleading or hard to try.
   When the user supplied a baseline score, present it as the starting point and
   use the score rubric to explain what must change, not to dismiss the premise.
3. List the concrete improvements needed before editing. For substantial rewrites,
   produce 10-20 improvements depending on the user's request.
4. Rewrite the README with the smallest structure that can carry the product:
   opening value, proof/screenshot, use cases, install, quick start, basics,
   common tasks, examples, docs links.
5. Re-read every heading, caption, and table cell for reader value. Delete
   explanations that exist only because the implementation has a concept.
6. Check screenshots and generated images when the README uses them:
   - confirm the file exists
   - inspect the image when possible
   - verify the caption and alt text describe what the reader can actually see
7. Check links and commands when feasible.
8. Run the repository's README validation command if available. In this project,
   prefer `npm run check:readme-release` after README edits.

Only report a check as completed when you actually performed it in the current
task. If a scenario, sandbox, or user instruction prevents file edits, image
inspection, command execution, or link verification, report that item as
unverified instead of describing it as passed.

## Japanese Wording Rules

Use natural product Japanese:

- Prefer "Markdown で画面仕様を書く" over literal translations.
- Prefer "表示例" or "HTML 表示" over "static HTML preview" in Japanese prose.
- Use "画面仕様書" for the specification, "Markdown の記述" for its contents, and the file name for editing instructions.
- Prefer "画面部品の名前" over "安定 ID" in introductory explanations.
- Explain the actor when saying "参照する": who refers to what, and for what
  task.
- Avoid foregrounding "低忠実度" unless the point is expectation-setting. The
  value is shared structure and behavior, not that the preview is low fidelity.

## Output Shape

When reporting back after edits:

- State the created or changed files.
- State the baseline score used, the strict score you assign after the change,
  and residual risks. Avoid claiming 100/100 if external publication state,
  screenshots, examples, or links were not fully verified.
- State the validation command and result.
- Keep the explanation concise; the README itself is the main artifact.
