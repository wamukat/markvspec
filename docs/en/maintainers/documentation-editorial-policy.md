# Editing user documentation

A new reader should be able to use the current release without knowing its history. Before documenting a feature, write down the task the reader wants to complete. Use that task to choose a destination.

## Check what readers understand on their own

Give fresh readers the text in order, without search, questions or later sections. Record their understanding and doubts before each decision. At the end, ask them to explain the main point in their own words. For concepts, check that they can explain the problem and why the approach helps.

Test navigation by menus and links separately from site search. Keep full-text coverage audits and the existing five questions separate too. Compare each language with the initial and previous versions. Hold handoff and acceptance for missing evidence, advance exposure, misunderstandings, regressions or unresolved differences. Repeat with fresh readers after fixes.

## Choose a page by the reader’s question

| Question | Destination | What to include |
| --- | --- | --- |
| When would I use this, and why? | [Guide](../guide/index.md) | Start with a problem a newcomer can recognize. Compare choices, show a minimal action and explain what to check in the preview. |
| Where does this syntax apply and what does it do? | [Reference](../reference/index.md) | Organize entries by name. Include syntax, meaning, scope, accepted values, defaults, restrictions, diagnostics and effects on output where applicable. |
| How do I combine features to build this screen? | [Recipes](../recipes/index.md) | Give reproducible steps and checks for the finished screen. |
| Which example fits my screen? | [Examples](../examples/index.md) | Use case, steps to try and details to compare in the Markdown and preview |
| How do I update existing files? | [Migration guide](../guide/migration.md) | Affected versions, impact, edits and steps to verify the result |
| What changed in this release? | [Release notes](./release-notes-0.9.0.md) | Changes by version with links to details and migration steps |

Extend the relevant section first. Add a section only if a distinct question remains. Keep prerequisites, constraints, outcomes and example destinations consistent across Japanese and English. Phrase each explanation naturally in its language.

## Name what readers edit and what they check

Use *screen specification* for the document under review, the file name for what to open, and *Markdown* for the text to edit. Call the live view the *preview*. Name the exported HTML or PDF when discussing distribution. Use *documentation* for usage instructions, or name the guide or reference page directly.

When translating *source* into Japanese, choose the term that fits the task, such as 画面仕様書, the `.vspec.md` file, or the Markdown text. Avoid 原稿 and 正本 for these concepts. Use ドキュメント for usage instructions.

- To explain where to edit, write “Edit the `.vspec.md` file and export the PDF again.”
- To explain syntax, write “Define elements and rules with headings and bullets. Use tables for supplementary explanations.”

After editing or translating and before publishing, run this check from the repository root.

```sh
git grep -nE '正本|原稿' -- docs/ja README.ja.md scripts
```

Check prose, headings, link text and image descriptions, including new files. For generated pages, edit the generator. Preserve anchors for published links, exact UI quotations and explanations of the terms themselves. Record the reason for each exception during review.

## Connect the guide and reference

For example, have the reader move a button above a paragraph in the guide. Explain why the label stays the same. In the reference, specify what `Items` in a `Layout` can point to, which values `gap` accepts and how a parent’s visibility affects its children.

1. **Choose a home for the rule.** Give related rules a heading on the page readers already consult. Create a dedicated page when readers repeatedly have to cross several sections to piece together the syntax and constraints. The two tables of contents can differ.
2. **Link to the answer.** List the search term and task in the index and link to the relevant page or heading. Link syntax in the guide directly to its specification. Where readers need help choosing, link the reference back to a worked decision in the guide.
3. **Check for duplication and gaps.** Both pages can use a short example. Maintain the complete value list and exceptions in one reference entry. Record any specification found only in a guide, example or vocabulary list as a gap in the [coverage audit](./reference-coverage-audit.md).

For states, the guide should help readers decide whether to distinguish waiting for authentication from entering credentials. The reference should explain where to put the initial-state marker `*` and what restrictions apply. Check both paths in each language.

## What the headings convey

Before readers see the body, use the [heading-only assessment](../../../skills/markvspec-docs-review/references/headings.md) to check the central message and the level of detail among sibling headings separately. Identify examples as such. In Concepts, first explain the upkeep of image-based specifications and how plain text helps readers trace changes and connect actions to their effects. Product introductions focus on writing one Markdown specification, previewing the screen and agreeing on its behavior. AI is optional. A brief note may explain that explicit conditions and targets leave less room for interpretation even when sharing a specification with an AI assistant. Explain specific AI features where readers need them. At handoff and acceptance, compare both languages before and after editing against independent readings, the body and rendered contents. Resolve omissions, failures, regressions and disagreements.

Introduce the design choice, show a concrete decision and let readers look up details and limits when needed. Readers should understand why button priority matters before they encounter restrictions on dimensions. For direct entry, explain or point to prerequisites before readers need them.

## Example of heading and placement

Opening Elements with “Choose display values in 0.8.0” asks beginners to read expressions before defining an element. Show a minimal element with a fixed label first. Then use “Bind labels and values to data” to supply data to that element. Introduce a shared decision for visibility and required checks after the basics of validation.

Name ordinary headings after the task or subject. Updating the number alone leaves the reading order unchanged. Keep version numbers where they help readers decide compatibility, reproduce a CLI result with a pinned command or follow a brief migration link. Explain why the version matters. Identify the affected versions in migration guides and release notes.

## Compare revisions before acceptance

1. Follow `skills/markvspec-docs-review/SKILL.md` before editing. Record the baseline commit and the Japanese and English pages in scope. Freeze the reader goal, five questions (the first is required), answer criteria and weights. If the scope or criteria change, evaluate all versions again under the same conditions.
2. Have four independent reviewers read the sources without version labels. Cover the beginner, practitioner, technical reviewer and technical writer perspectives. A question passes with at least three correct answers. Check answers against the quoted source. Verify the rendered tables, diagrams, destinations and example behavior separately.
3. Compare totals, individual dimensions and correct answers per question against both the original and the preceding revision. Investigate any lower total, a drop of 20 percentage points or more on a dimension, a lost answer, a split vote or a gap of 15 points or more between reviewers on the same version. Keep the original questions even when the total rises.
4. Fix and reassess any failed required question, technical error or loss of essential diagrams, examples or steps without an equivalent replacement. For other flags, have an independent reviewer check the correction or follow the alternate path and document the impact. Hold acceptance while findings or missing evidence remain. An average score alone cannot establish readiness.
5. Before handoff, record the commits, pages, scoring conditions, location of results, disposition of each flag, output checks and independent review in the ticket or change record. At acceptance, compare that evidence with the actual output.

For a new page, compare the previous path to the same goal. If none existed, record an initial score and mark the change as unavailable. For deletions, moves, splits and merges, map old destinations to new ones and verify that readers can still complete the same tasks. Check the counterpart even for a single-language edit.

### Check what each user needs and can skip

Before editing, fix one primary user, goal, available tools, excluded assumptions and success criteria per page across both languages.

- A evaluates adoption using only a browser.
- B creates a first screen with VS Code and the extension.
- C edits existing specifications and can preview them in the extension.
- D validates and distributes their own project's documents with Node.js and the CLI available.
- E reviews delivered HTML or PDF files.

Exclude MarkVSpec developers and maintainers from every audience. Require no product source or build. Exclude maintenance documents from scoring. Reviewers must set aside their own technical knowledge.

Check choices on an index, the path through a guide, or the target entry and nearby text in a reference. Length alone cannot decide the score. For each version, language and page, a reader and an editorial reviewer independent of the author separately record both scores, the passages and their impact.

| Axis | 2 | 1 | 0 |
|---|---|---|---|
| Sufficiency | Can finish independently | Must infer or search | Cannot proceed |
| Relevance | Can easily skip unrelated details | Must sort through repetition or directions for others | Likely to take the wrong action or make the wrong decision |

Even if B answers all questions correctly, a warning about avoiding a development CLI in the procedure scores 1 for relevance. A complete extension workflow with optional CLI steps under a separate heading earns 2 on both axes.

Hold incomplete assessments. Fix and reassess any candidate zero or decline from the first or previous version for either reviewer. Independently review any 1 or disagreement. Fix and reassess remaining obstacles. Record decisions and evidence even for dismissed findings. Never offset a finding with another axis, language or the total. Unresolved findings block handoff and acceptance.

### Put prerequisites before decisions

Before editing, freeze each page’s user, goal, purpose, first question, prerequisites and observable result across languages. The following sequences allow flexible headings and lengths.

- Concepts go from problem to idea to example.
- Introductions and guides lead from goal to setup, action, result and extension. An exercise may open with a worked example.
- Recipes show the intended result and requirements before steps, verification and troubleshooting. Warn before an action that could discard edits.
- Specifications introduce meaning and use, syntax and examples, rules, then constraints and diagnostics. Explain placement before troubleshooting Layout. Limitations can start with symptoms, migrations with versions and dictionaries with direct lookup.
- For menus and indexes check prerequisite knowledge and distance to a common task. Users can arrange elements before learning about screen data. Source section order serves a different purpose.

Score the opening, prerequisite order in the body and menu paths separately from continuity and placement. Award 4 for clear branches and direct entry, 3 for a complete main path, 2 for backtracking or sorting through exceptions, 1 for a misleading opening or entry, and 0 for contradictions preventing completion.

For each language and target, independently investigate any individual score below 3, decline from the first or previous version, spread of 2 or more or split applicability. Document exemptions and dismissed concerns. Correct and reassess actual obstacles. Missing or unresolved evidence blocks handoff and acceptance regardless of total, structure, motivation or user scores.

### Review Japanese localization

Describe actions, conditions and outcomes in natural Japanese. For example, replace “standalone HTML comment を使う” with “本文と行を分けて HTML コメントを書く”. Preserve literal syntax, UI names, example messages, product names and abbreviations. Explain unfamiliar labels on first use. Check headings, prose, lists, tables, alternative text and generated content, including explanatory words styled as code. Letter counts cannot decide acceptance. Exclude English and maintenance pages from this language check. Record the reasons for exceptions and reassess misleading wording.

### Check structure and motivation separately

In v3, freeze all four reviewers’ answers based on the text alone. Then supply the navigation and related page information from the same revision without identifying the revision. Score topic coherence, continuity between sections and placement separately from 0 to 4. Keep these scores outside the existing eight dimensions worth 100 points. Recheck placement when navigation or related pages change, even if the text stays the same. Compare only results obtained under the same criteria.

For guides, ask what problem a beginner faces and what the concept helps them decide. Record the answer and its evidence from the introduction before the first syntax lesson. For indexes and reference entries, focus on finding the right entry. Explain whether the motivation question applies.

Require independent review for a mean below 3, a decline from the first or preceding revision, a spread of at least 2 points, disagreement or changes in applicability, or any failed motivation check. Record why a check does not apply. Hold acceptance for missing evidence or unresolved findings regardless of the overall score.

### Can readers finish the task?

Freeze the scope and success criteria before editing. Record three checks separately from reading scores. Cover affected paths for a change and all paths for a full audit or release.

1. Match features to user tasks. Follow each goal to a worked example and the relevant specification.
2. Give a first-time reviewer only the goal, environment and starting point. Record route selection, preparation, action, result verification and the predicted effect of one change separately. Direct links count. An index only needs to support the choice.
3. Include at least one previously unseen task in every round. Keep it fixed across revisions and log it after the comparison.

Compare each language with the initial and previous revisions. Save artifacts, distinguish observations from predictions and explain exclusions. Require independent checks at handoff and acceptance. Resolve missing coverage, failed required steps, regressions, missing evidence and disagreements before proceeding.

### Check results that look correct

Keep the [additional practical tasks](../../../skills/markvspec-docs-review/references/probes.md) separate from the 100-point score and the five first-use checks.

- For change requests and reviews, present a correct proposal and a plausible wrong one with the same appearance. Check whether readers accept the correct edit, explain the impact of the other and request only the necessary fix.
- For validation, export and distribution, keep previous results and change the input set. Match paths against intended inputs and deliverables. Verify that readers stop distribution after a failed run.
- When search paths change, try both goal phrases and feature names in Japanese and English. Record the top three distinct pages. Judge whether readers complete the task from search results, including alternative routes. Rank alone does not determine success.

Cover affected tasks and explain exclusions for routine edits. Full audits and releases require all three checks in both languages. Use probes.py and independent review to compare the frozen plan with observations for each revision. Resolve missing evidence, failures, regressions and disagreements before handoff and check again at acceptance.

## Before tagging

Run these commands at the repository root. Set the variable to the previous public tag. The diff compares the working tree with that tag. The searches cover tracked files and a historical example respectively.

```sh
previous=v0.9.0
git diff "$previous" -- docs/ja docs/en examples/README.md
git grep -nE '^#{1,6}[[:space:]]+.*[0-9]+\.[0-9]+\.[0-9]+' -- docs/ja docs/en examples/README.md
git grep -nE '^#{1,6}[[:space:]]+.*[0-9]+\.[0-9]+\.[0-9]+' v0.9.0 -- docs/ja docs/en examples/README.md
```

1. Review the diff and any new files. Classify matches by destination. The search finds candidates, including code samples and maintenance records. In the historical example, revise “Trace an input to the screen in 0.8.0” in the guide and keep “Upgrade from 0.8.0 to 0.9.0” in migration.
2. Read both introductions through the first example. Check that each advanced topic follows its prerequisites and the examples produce the described results in both languages.
3. Run `npm run check:docs-links` and `npm run check:docs-site`. Open the generated tables of contents, body links and examples in both languages. For renamed headings, test the published URL fragments too. Preserve old links or record the impact.
4. In the [release checklist](./release-checklist.md) verification record, include the comparison tag, pages read, changes to reading order, retained versions with reasons and link results. Include the same evidence in a Kanbalone comment when a ticket applies.
