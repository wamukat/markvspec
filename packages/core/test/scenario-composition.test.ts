import assert from "node:assert/strict";
import test from "node:test";
import { parseReaderDocument } from "../src/parser.js";
import {
  buildReaderModel,
  buildStateScreenReadModels,
  composeMarkVSpecTemplate,
  loadMarkVSpecProject,
  markScenarioDocumentPath,
  parseMarkVSpec,
  readerPartialViews,
  renderMarkVSpecHtml,
  scenarioCompositionDiagnostics,
  resolveScenarioComposition,
  templatePreviewForComposition,
  type ReaderPlacementView
} from "../src/index.js";

const templateSource = [
  "---",
  "type: template",
  "id: TPL-Frame",
  "title: Frame",
  "---",
  "# TPL-Frame Frame",
  "",
  "## States",
  "- closed*",
  "- open",
  "",
  "## Layout: desktop",
  "### L-Frame Frame",
  "- stack",
  "#### Items",
  "- slot: main",
  "",
  "## Slots",
  "### main Main",
  "- required",
  "",
  "## Actions",
  "### A-Load Load",
  "#### From",
  "- closed",
  "#### P1: Process Open",
  "- case: failed",
  "  - state: open",
  "",
  "## View Context",
  "### member",
  "- type: boolean",
  "- scope: shared",
  "- values:",
  "  - true",
  "  - false",
  "",
  "## View Context Samples",
  "### default",
  "- ${view.member}: true",
  "### guest",
  "- ${view.member}: true",
  "",
  "## Preview Scenarios",
  "### frame-open",
  "- state: open",
  "- cases:",
  "  - A-Load.P1.failed",
  "### member-open",
  "- state: open",
  "- view: guest"
].join("\n");

const childSource = [
  "---",
  "type: partial",
  "id: PRT-News",
  "title: News",
  "---",
  "# PRT-News News",
  "",
  "## States",
  "- loaded*",
  "- error",
  "",
  "## Layout: desktop",
  "### L-Panel Panel",
  "- stack",
  "#### Items",
  "- E-Message",
  "",
  "## Elements",
  "### E-Message Text",
  "- value: news",
  "",
  "## Actions",
  "### A-Load Load",
  "#### From",
  "- loaded",
  "#### P1: Process Load",
  "- case: failed",
  "  - state: error",
  "",
  "## Preview Scenarios",
  "### loaded",
  "- samples:",
  "  - E-Message: old",
  "### error",
  "- samples:",
  "  - E-Message: baseline error",
  "### refresh-failed",
  "- state: error",
  "- cases:",
  "  - A-Load.P1.failed",
  "- samples:",
  "  - E-Message: refresh failed"
].join("\n");

const screenSource = [
  "---",
  "type: screen",
  "id: SCR-Board",
  "title: Board",
  "template: { id: TPL-Frame, src: ./frame.vspec.md }",
  "references:",
  "  partials:",
  "    PRT-News: ./news.vspec.md",
  "---",
  "# SCR-Board Board",
  "",
  "## States",
  "- ready*",
  "- fixed",
  "  - requires:",
  "    - ${view.member}: false",
  "",
  "## Slot: main",
  "### L-Main Main",
  "- stack",
  "#### Items",
  "- L-News",
  "- L-Mirror",
  "### L-News News",
  "- stack",
  "- partial:",
  "  - id: PRT-News",
  "  - states:",
  "    - ready: loaded",
  "### L-Mirror Mirror",
  "- stack",
  "- partial:",
  "  - id: PRT-News",
  "  - states:",
  "    - ready: loaded",
  "",
  "## Actions",
  "### A-Load Load",
  "#### From",
  "- fixed",
  "#### P1: Process Show",
  "- case: failed",
  "  - state: ready",
  "",
  "## View Context Samples",
  "### default",
  "- ${view.member}: true",
  "### guest",
  "- ${view.member}: false",
  "",
  "## Preview Scenarios",
  "### guest-refresh",
  "- state: ready",
  "- view: guest",
  "- template:",
  "  - scenario: frame-open",
  "- partials:",
  "  - L-News:",
  "    - scenario: refresh-failed",
  "- cases:",
  "  - A-Load.P1.failed"
].join("\n");

function compose(source = screenSource, frame = templateSource, news = childSource) {
  const definition = parseMarkVSpec(source);
  const template = parseMarkVSpec(frame);
  const child = parseMarkVSpec(news);
  markScenarioDocumentPath(child, "news.vspec.md");
  const result = composeMarkVSpecTemplate(template, definition, "frame.vspec.md", "board.vspec.md");
  const previews = new Map([["PRT-News", child]]);
  const extra = resolveScenarioComposition(result, "ready", definition.previewScenarios[0], previews);
  return { definition, result, template, child, previews, extra };
}

test("resolves view values, cases and samples within their owner and host", () => {
  const { result, template, child, definition, previews, extra } = compose();
  assert.deepEqual(result.diagnostics.filter(d => d.severity === "error"), []);
  assert.deepEqual(extra.diagnostics, []);
  const views = buildStateScreenReadModels(result, result, "desktop", undefined, { partialPreviews: previews });
  assert.equal(views.find(view => view.stateViewTitle === "ready / guest-refresh")?.sourceStateId, "fixed");
  assert.equal(extra.screen.result, definition);
  assert.equal(extra.screen.viewValues.member, false);
  assert.equal(extra.template?.result, template);
  assert.equal(extra.template?.viewValues.member, false);
  assert.equal(extra.template?.stateName, "open");
  assert.equal(extra.template?.sourcePath, "frame.vspec.md");
  assert.equal(extra.partials.get("L-News")?.result, child);
  assert.equal(extra.partials.get("L-News")?.stateName, "error");
  assert.equal(extra.partials.get("L-News")?.samples[0]?.value, "refresh failed");
  assert.equal(extra.partials.get("L-Mirror")?.samples[0]?.value, "old");
  assert.deepEqual(extra.partials.get("L-News")?.viewValues.member, undefined);
  assert.equal(extra.partials.get("L-News")?.sourcePath, "news.vspec.md");
  assert.equal(resolveScenarioComposition(result, "ready", undefined, previews).template?.stateName, "closed");
  assert.equal(resolveScenarioComposition(result, "fixed", undefined, previews).screen.viewValues.member, false);
  assert.equal(resolveScenarioComposition(template, "closed").screen.viewValues.member, true);
  assert.equal(resolveScenarioComposition(result, "ready").screen.viewValues.member, true);
});

const multiViewportFrame = templateSource.replace("## Slots", `## Layout: mobile
### L-Frame Frame
- stack
#### Items
- slot: main

## Slots`);

function screenWithMobileSlot(mobileMain: string) {
  const desktopMain = screenSource.slice(screenSource.indexOf("## Slot: main"), screenSource.indexOf("## Actions"));
  return screenSource.replace(desktopMain, desktopMain + mobileMain);
}

const mobileSlot = `## Slot: main: mobile
### L-Main Mobile main
- stack
#### Items
- L-News
### L-News Mobile news
- stack
- partial:
  - id: PRT-News
  - states:
    - ready: error

`;

test("resolves mapped partial states and samples for the current viewport's slot content", () => {
  const source = screenWithMobileSlot(mobileSlot);
  const { result, previews } = compose(source, multiViewportFrame);
  const readModel = buildReaderModel({ entry: "board.vspec.md", sources: new Map([
    ["board.vspec.md", source], ["frame.vspec.md", multiViewportFrame], ["news.vspec.md", childSource]
  ]) });
  assert.ok(readModel.ok);
  assert.deepEqual(readModel.diagnostics.filter(diagnostic => diagnostic.severity === "error"), []);
  for (const [viewport, stateName, sample] of [["desktop", "loaded", "old"], ["mobile", "error", "baseline error"]]) {
    const resolved = resolveScenarioComposition(result, "ready", undefined, previews, viewport).partials.get("L-News");
    assert.equal(resolved?.stateName, stateName);
    assert.equal(resolved?.samples[0]?.value, sample);
    const views = buildStateScreenReadModels(result, result, viewport, undefined, { partialPreviews: previews });
    assert.equal(views.find(view => view.stateViewTitle === "ready")?.scenarioComposition?.partials.get("L-News")?.stateName, stateName);
    const surface: ReaderPlacementView | undefined = readModel.model.documents.get("board.vspec.md")?.views.find(v => v.view.viewport === viewport && v.view.stateViewTitle === "ready");
    assert.ok(surface);
    assert.equal(readerPartialViews(readModel.model, surface).find(partial => partial.layout.id === "L-News")?.target?.view.stateName, stateName);
  }
  assert.equal(resolveScenarioComposition(result, "ready", undefined, previews).partials.get("L-News")?.stateName, "loaded");
});

test("diagnoses a selected placement hidden on one viewport and rejects that viewport's example", () => {
  const source = screenWithMobileSlot(mobileSlot.replace("### L-Main Mobile main\n- stack", "### L-Main Mobile main\n- stack\n- visible when: fixed"));
  const { result, previews } = compose(source, multiViewportFrame);
  const diagnostics = scenarioCompositionDiagnostics(result, previews);
  assert.deepEqual(diagnostics, [{
    severity: "error",
    sourcePath: "board.vspec.md",
    line: source.split("\n").findIndex(line => line.trim() === "- scenario: refresh-failed") + 1,
    message: "Preview Scenario guest-refresh selects partial placement L-News which is not visible in state ready for viewport mobile."
  }]);
  const models = (viewport: string) => buildStateScreenReadModels(result, result, viewport, undefined, { partialPreviews: previews });
  assert.ok(models("desktop").some(view => view.stateViewTitle === "ready / guest-refresh"));
  assert.ok(models("mobile").some(view => view.stateViewTitle === "ready"));
  assert.ok(!models("mobile").some(view => view.stateViewTitle === "ready / guest-refresh"));
});

test("distinguishes width-specific placements from selections hidden in every width", () => {
  const source = screenWithMobileSlot(mobileSlot.replaceAll("L-News", "L-NarrowNews"));
  const { result, previews } = compose(source, multiViewportFrame);
  assert.deepEqual(scenarioCompositionDiagnostics(result, previews), []);
  const mobile = buildStateScreenReadModels(result, result, "mobile", undefined, { partialPreviews: previews })
    .find(view => view.stateViewTitle === "ready / guest-refresh");
  assert.ok(mobile);
  assert.equal(mobile.scenarioComposition?.partials.has("L-News"), false);
  assert.equal(mobile.scenarioComposition?.partials.get("L-NarrowNews")?.stateName, "error");
  assert.equal(mobile.scenarioComposition?.partials.get("L-NarrowNews")?.scenario, undefined);

  const hidden = compose(screenWithMobileSlot(mobileSlot)
    .replaceAll("- stack\n- partial:", "- stack\n- visible when: fixed\n- partial:"), multiViewportFrame);
  const diagnostics = scenarioCompositionDiagnostics(hidden.result, hidden.previews);
  assert.equal(diagnostics.length, 2);
  for (const width of ["desktop", "mobile"]) {
    assert.ok(diagnostics.some(diagnostic => diagnostic.message.endsWith(`for viewport ${width}.`)));
    assert.ok(!buildStateScreenReadModels(hidden.result, hidden.result, width, undefined, { partialPreviews: hidden.previews })
      .some(view => view.stateViewTitle === "ready / guest-refresh"));
  }
});

test("keeps mapped states by concrete slot placement and rejects ambiguous Layout IDs", () => {
  const frame = templateSource.replace("- slot: main", "- slot: main\n- slot: sidebar")
    .replace("## Actions", "### sidebar Sidebar\n- required\n\n## Actions");
  const sidebar = `## Slot: sidebar
### L-News Sidebar news
- stack
- partial:
  - id: PRT-News
  - states:
    - ready: error

`;
  const source = screenSource.replace("## Actions", sidebar + "## Actions");
  const { result, previews } = compose(source, frame);
  const baseline = resolveScenarioComposition(result, "ready", undefined, previews, "desktop");
  assert.deepEqual([...baseline.partialsByPlacement.values()].filter(child => child.placement?.id === "L-News")
    .map(child => [child.placement?.name, child.stateName]), [
    ["News", "loaded"],
    ["Sidebar news", "error"]
  ]);
  const read = (board: string) => buildReaderModel({ entry: "board.vspec.md", sources: new Map([
    ["board.vspec.md", board], ["frame.vspec.md", frame], ["news.vspec.md", childSource]
  ]) });
  const valid = read(source.replace("- partials:\n  - L-News:\n    - scenario: refresh-failed\n", ""));
  assert.ok(valid.ok);
  const board: ReaderPlacementView[] | undefined = valid.model.documents.get("board.vspec.md")?.views;
  assert.ok(board);
  const ready = board.find(surface => surface.view.stateViewTitle === "ready");
  assert.ok(ready);
  assert.deepEqual(readerPartialViews(valid.model, ready).filter(child => child.layout.id === "L-News")
    .map(child => [child.layout.name, child.target?.view.stateName]), [
    ["News", "loaded"],
    ["Sidebar news", "error"]
  ]);
  const invalid = read(source);
  assert.equal(invalid.ok, false);
  const diagnostic = invalid.diagnostics.find(item => item.message.includes("ambiguous partial placement L-News"));
  assert.equal(diagnostic?.severity, "error");
  assert.equal(diagnostic?.sourcePath, "board.vspec.md");
  assert.equal(source.split("\n")[diagnostic!.line! - 1]?.trim(), "- scenario: refresh-failed");
});

test("a case that replaces a selected host's ancestor makes the placement unavailable", () => {
  const replacedFrame = templateSource.replace("  - state: open", "  - state: open\n  - display:\n    - target: L-Frame\n    - element: E-Alternative")
    .replace("## Actions", "## Elements\n### E-Alternative Text\n- value: Replacement\n\n## Actions");
  const replacedScreen = screenSource.replace("  - state: ready", "  - state: ready\n  - display:\n    - target: L-Main\n    - element: E-Alternative")
    .replace("## Actions", "## Elements\n### E-Alternative Text\n- value: Replacement\n\n## Actions");
  for (const [screen, frame] of [[screenSource, replacedFrame], [replacedScreen, templateSource]]) {
    const source = compose(screen, frame);
    assert.equal(source.extra.diagnostics.find(item => item.message.includes("not visible in state ready"))?.sourcePath, "board.vspec.md");
    assert.equal(source.extra.partials.has("L-News"), false);
  }
});

test("a Slot that refers to itself terminates during composition and preview", () => {
  const source = screenSource.replace("- L-Mirror", "- L-Mirror\n- slot: main");
  const { result, previews, extra } = compose(source);
  assert.deepEqual(extra.diagnostics, []);
  assert.equal(extra.partials.get("L-News")?.scenario?.name, "refresh-failed");
  assert.ok(buildStateScreenReadModels(result, result, "desktop", undefined, { partialPreviews: previews })
    .some(view => view.stateViewTitle === "ready / guest-refresh"));
  assert.match(renderMarkVSpecHtml(result), /Layout cycle skipped: L-Main/u);
});

test("bounds recursive scenario selection without rejecting unselected partials", () => {
  const selection = (id: string, child?: string) => parseMarkVSpec(`---
type: partial
id: ${id}
title: Panel
---

# ${id} Panel

## States
- idle*

## Layout: desktop
### L-Panel Panel
- stack
${child ? `- partial:
  - id: ${child}
` : ""}
## Preview Scenarios
### selected
- state: idle
${child ? `- partials:
  - L-Panel:
    - scenario: selected
` : ""}`);
  const chain = Array.from({ length: 12 }, (_, index) => selection(`PRT-N${index}`, index < 11 ? `PRT-N${index + 1}` : undefined));
  const parts = new Map(chain.slice(1).map((doc, index) => [`PRT-N${index + 1}`, doc]));
  const atLimit = resolveScenarioComposition(chain[1], "idle", chain[1].previewScenarios[0], parts, "desktop");
  assert.deepEqual(atLimit.diagnostics, []);
  const beyondLimit = resolveScenarioComposition(chain[0], "idle", chain[0].previewScenarios[0], parts, "desktop");
  assert.equal(beyondLimit.diagnostics.length, 1);
  assert.match(beyondLimit.diagnostics[0].message, /maximum depth 10/u);
  const root = selection("PRT-Root", "PRT-Child");
  const child = selection("PRT-Child", "PRT-Root");
  const cyclic = new Map([["PRT-Root", root], ["PRT-Child", child]]);
  assert.match(resolveScenarioComposition(root, "idle", root.previewScenarios[0], cyclic).diagnostics[0].message, /circular partial reference PRT-Root/u);
  assert.deepEqual(resolveScenarioComposition(root, "idle", undefined, cyclic).diagnostics, []);
  assert.equal(resolveScenarioComposition(root, "idle", undefined, cyclic).partials.get("L-Panel")?.stateName, "idle");
});

test("reports missing, hidden and conflicting selections at their respective source lines", () => {
  const conflict = compose(screenSource.replace("scenario: frame-open", "scenario: member-open"));
  const disagreement = conflict.extra.diagnostics.find(d => d.message.includes("screen resolves"));
  assert.equal(disagreement?.sourcePath, "board.vspec.md");
  assert.match(disagreement?.message ?? "", /frame\.vspec\.md:\d+/u);

  const hidden = compose(screenSource.replace("### L-Main Main\n- stack", "### L-Main Main\n- stack\n- visible when: fixed"));
  assert.ok(hidden.extra.diagnostics.some(d => d.sourcePath === "board.vspec.md" && d.message.includes("not visible")));
  const badHost = compose(screenSource.replace("  - L-News:", "  - L-Bad:"));
  assert.ok(badHost.extra.diagnostics.some(d => d.message.includes("missing partial placement L-Bad")));
  const badChild = compose(screenSource.replace("scenario: refresh-failed", "scenario: unknown"));
  assert.ok(badChild.extra.diagnostics.some(d => d.message.includes("reference unknown is missing")));
  const mismatch = compose(screenSource, templateSource, childSource.replace("  - state: error", "  - state: loaded"));
  assert.ok(mismatch.extra.diagnostics.some(d => d.severity === "error" && d.sourcePath === "news.vspec.md"
    && d.code === "previewScenario.caseDestinationMismatch"));
  const ambiguous = compose(screenSource.replace("scenario: frame-open", "scenario: unknown"));
  assert.ok(ambiguous.extra.diagnostics.some(d => d.severity === "error" && d.sourcePath === "board.vspec.md"
    && d.message.includes("reference unknown is missing")));
});

test("rejects ambiguous selected case declarations in either order and parser", () => {
  const { result, definition } = compose();
  for (const parse of [parseMarkVSpec, parseReaderDocument]) {
    for (const states of [["error", "loaded"], ["loaded", "error"]]) {
      const source = childSource.replace("- case: failed\n  - state: error", [
        "- case: failed",
        `  - state: ${states[0]}`,
        "- case: success",
        "  - state: loaded",
        "- case: failed",
        `  - state: ${states[1]}`
      ].join("\n"));
      const child = parse(source);
      markScenarioDocumentPath(child, "news.vspec.md");
      const extra = resolveScenarioComposition(result, "ready", definition.previewScenarios[0], new Map([["PRT-News", child]]));
      const lines = source.split("\n").flatMap((line, index) => line === "- case: failed" ? [index + 1] : []);
      const caseDiagnostics = extra.diagnostics.filter(diagnostic => diagnostic.code?.startsWith("previewScenario."));
      assert.deepEqual(caseDiagnostics, [{
        severity: "error",
        code: "previewScenario.ambiguousCase",
        sourcePath: "news.vspec.md",
        line: child.previewScenarios[2].cases[0].location.line,
        message: `Preview Scenario refresh-failed references ambiguous case A-Load.P1.failed declared at lines ${lines.join(", ")}.`
      }]);
      assert.equal(extra.partials.get("L-News")?.scenario, undefined);
    }

    const source = childSource.replace("- case: failed\n", "- case: failed\n  - response: 400 failed\n  - response: 500 failed\n");
    const child = parse(source);
    const extra = resolveScenarioComposition(result, "ready", definition.previewScenarios[0], new Map([["PRT-News", child]]));
    assert.deepEqual(extra.diagnostics, []);
    assert.equal(extra.partials.get("L-News")?.scenario?.name, "refresh-failed");
  }
});

test("checks composed View Context declarations, values and explicit conflicts", () => {
  const missingDefault = compose(screenSource.replace("### default\n- ${view.member}: true\n", ""));
  assert.ok(missingDefault.result.diagnostics.some(d => d.message.includes("State ready leaves shared View Context member unresolved")));
  assert.equal(missingDefault.extra.screen.viewValues.member, false);
  const invalid = compose(screenSource.replace("### guest\n- ${view.member}: false", "### guest\n- ${view.member}: maybe"));
  assert.ok(invalid.result.diagnostics.some(d => d.message.includes("unsupported value maybe")));
  const noLeakage = compose(screenSource.replace("### guest\n- ${view.member}: false", "### guest\n- ${view.missing}: false"));
  assert.equal(noLeakage.extra.screen.viewValues.member, true);
  assert.ok(noLeakage.result.diagnostics.some(d => d.message.includes("missing view context missing")));
  const duplicate = compose(screenSource.replace("## View Context Samples", "## View Context\n### member\n- type: boolean\n- values:\n  - true\n  - false\n\n## View Context Samples"));
  assert.ok(duplicate.result.diagnostics.some(d => d.message.includes("redeclares a shared key")));
  const explicit = compose(screenSource.replace("### guest-refresh\n- state: ready\n- view: guest", "### guest-refresh\n- state: fixed\n- view: default"));
  const invalidExplicit = resolveScenarioComposition(explicit.result, "fixed", explicit.definition.previewScenarios[0], explicit.previews);
  assert.ok(invalidExplicit.diagnostics.some(d => d.code === "previewScenario.viewConflictsWithRequires"));
});

test("retains screen-state visibility for a legacy template with its own state declaration", () => {
  const screen = parseMarkVSpec(screenSource.slice(0, screenSource.indexOf("## Actions"))
    .replace(/- fixed\n  - requires:\n    - .+/, "- fixed"));
  const template = parseMarkVSpec(templateSource.slice(0, templateSource.indexOf("## Actions")));
  const result = composeMarkVSpecTemplate(template, screen);
  const composition = resolveScenarioComposition(result, "fixed");
  assert.equal(composition.template?.stateName, "fixed");
  assert.equal(templatePreviewForComposition(composition), undefined);
});

test("preserves legacy template baseline data and alternate previews in a composed screen", () => {
  const frame = [
    "---",
    "id: TPL-Legacy",
    "type: template",
    "title: Legacy frame",
    "---",
    "# TPL-Legacy Legacy frame",
    "## States",
    "- ready*",
    "## Layout: desktop",
    "### L-Frame Frame",
    "- stack",
    "#### Items",
    "- E-Label",
    "## Elements",
    "### E-Label Text",
    "- value: Original",
    "## Preview Scenarios",
    "### ready",
    "- samples:",
    "  - E-Label: Frame baseline",
    "### alternate",
    "- state: ready",
    "- samples:",
    "  - E-Label: Frame alternative"
  ].join("\n");
  const screen = [
    "---",
    "id: SCR-Legacy",
    "type: screen",
    "title: Legacy screen",
    "template: { id: TPL-Legacy, src: ./frame.vspec.md }",
    "---",
    "# SCR-Legacy Legacy screen",
    "## States",
    "- ready*"
  ].join("\n");

  const result = composeMarkVSpecTemplate(parseMarkVSpec(frame), parseMarkVSpec(screen));
  const views = buildStateScreenReadModels(result, result, "desktop");
  assert.deepEqual(result.diagnostics, []);
  assert.deepEqual(views.map(view => [view.stateViewTitle, view.scenarioSamples[0]?.value]), [
    ["ready", "Frame baseline"],
    ["ready / alternate", "Frame alternative"]
  ]);
});

test("project and Reader load selected child diagnostics from the child's file", () => {
  const project = "---\ntype: project\nscreens:\n  - id: SCR-Board\n    path: ./board.vspec.md\n---";
  const sources = new Map([
    ["test.vspec.project.md", project],
    ["board.vspec.md", screenSource],
    ["frame.vspec.md", templateSource],
    ["news.vspec.md", childSource.replace("  - state: error", "  - state: loaded")]
  ]);
  const projectResult = loadMarkVSpecProject(project, { projectPath: "test.vspec.project.md", readFile: file => sources.get(file) });
  const reader = buildReaderModel({ entry: "board.vspec.md", sources });
  for (const result of [projectResult, reader]) {
    assert.ok(result.diagnostics.some(d => d.severity === "error" && d.code === "previewScenario.caseDestinationMismatch"
      && d.sourcePath === "news.vspec.md" && sources.get("news.vspec.md")?.split("\n")[d.line! - 1]?.includes("A-Load.P1.failed")));
  }
});
