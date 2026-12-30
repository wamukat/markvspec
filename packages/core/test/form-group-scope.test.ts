import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";
import { parseFragment, type DefaultTreeAdapterTypes } from "parse5";
import {
  composeMarkVSpecTemplate,
  parseMarkVSpec,
  renderMarkVSpecHtml,
  renderMarkVSpecHtmlFragment
} from "../src/index.js";

const fixturePath = resolve("test/fixtures/slot-form-group");
const screenSource = readFileSync(resolve(fixturePath, "screen.vspec.md"), "utf8");
const templateSource = readFileSync(resolve(fixturePath, "shell.vspec.md"), "utf8");

function withoutTemplate(source: string): string {
  return source.replace(/^template:\n(?:  .+\n)+/mu, "");
}

function formGroupMarkersByRenderKey(html: string): Array<[string, string]> {
  const markers: Array<[string, string]> = [];
  function readElements(node: DefaultTreeAdapterTypes.Node, layoutKey?: string): void {
    if ("tagName" in node) {
      if (node.tagName === "section") {
        layoutKey = node.attrs.find(({ name }) => name === "data-mm-render-key")?.value;
      }
      if (layoutKey && node.attrs.some(({ name, value }) => name === "data-mm-marker-category" && value === "form-group")) {
        const [label] = node.childNodes;
        assert(label && "value" in label);
        markers.push([layoutKey, label.value]);
      }
    }
    if ("childNodes" in node) {
      for (const child of node.childNodes) {
        readElements(child, layoutKey);
      }
    }
  }
  readElements(parseFragment(html));
  return markers;
}

test("renders the same FormGroup marker with a reference link in whole and fragment views", () => {
  const template = parseMarkVSpec(templateSource);
  const standalone = parseMarkVSpec(withoutTemplate(screenSource.replace("## Slot: content", "## Layout: desktop")));
  const defaultSlot = parseMarkVSpec(screenSource);
  const desktopOverride = screenSource
    .slice(screenSource.indexOf("## Slot: content"), screenSource.indexOf("## Elements"))
    .replace("## Slot: content", "## Slot: content: desktop")
    .replaceAll("L-Form", "L-DesktopForm");
  const overrideSlot = parseMarkVSpec(screenSource.replace("## Elements", desktopOverride + "## Elements"));
  for (const result of [template, standalone, defaultSlot, overrideSlot]) {
    assert.deepEqual(result.diagnostics, []);
  }

  const cases = [
    { result: standalone, viewport: "desktop", key: "layout:desktop:L-Form" },
    { result: composeMarkVSpecTemplate(template, defaultSlot), viewport: "desktop", key: "slot-content:content:default:L-Form" },
    { result: composeMarkVSpecTemplate(template, defaultSlot), viewport: "mobile", key: "slot-content:content:default:L-Form" },
    { result: composeMarkVSpecTemplate(template, overrideSlot), viewport: "desktop", key: "slot-content:content:desktop:L-DesktopForm" },
    { result: composeMarkVSpecTemplate(template, overrideSlot), viewport: "mobile", key: "slot-content:content:default:L-Form" }
  ];
  for (const { result, viewport, key } of cases) {
    assert.deepEqual(result.diagnostics, []);
    for (const state of ["loaded", "error"]) {
      const expectedMarkers = [[key, "F1"]];
      const options = {
        viewport, state, showIds: true, includeStyles: false,
        markerLink: (id: string) => `#${id}`
      };
      const whole = renderMarkVSpecHtml(result, options);
      const fragment = renderMarkVSpecHtmlFragment(result, key, options);
      assert(fragment, key);
      assert.deepEqual(formGroupMarkersByRenderKey(whole), expectedMarkers);
      assert.deepEqual(formGroupMarkersByRenderKey(fragment.html), expectedMarkers);
      assert(whole.includes(fragment.html), key);
      assert.match(fragment.html, /href="#F-Change"><code[^>]+>F1<\/code>/u);

      const hidden = { ...options, markerVisibility: { formGroup: false } };
      assert.deepEqual(formGroupMarkersByRenderKey(renderMarkVSpecHtml(result, hidden)), []);
      assert.deepEqual(formGroupMarkersByRenderKey(renderMarkVSpecHtmlFragment(result, key, hidden)?.html ?? ""), []);
    }
  }
});

test("keeps template and screen FormGroup markers on their owning layout with the same ID", () => {
  const template = parseMarkVSpec(templateSource
    .replaceAll("L-Shell", "L-Shared")
    .replaceAll("- slot: content", "- E-TemplateField\n- slot: content") + `
## Elements

### E-TemplateField Input

- label: Template field

## Form Groups

### F-Template Template form

- fields: E-TemplateField
`);
  const screen = parseMarkVSpec(screenSource
    .replace("## Slot: content", `## Slot: content

### L-Shared Screen field

- stack

#### Items

- E-ScreenField
`)
    .replace("## Elements", `## Elements

### E-ScreenField Input

- label: Screen field
`));
  const result = composeMarkVSpecTemplate(template, screen);
  assert.deepEqual(result.diagnostics, []);

  for (const viewport of ["desktop", "mobile"]) {
    const screenKey = "slot-content:content:default:L-Shared";
    const templateKey = `layout:${viewport}:L-Shared`;
    const screenMarkers = [["slot-content:content:default:L-Form", "F1"]];
    const allMarkers = [[templateKey, "F-Template"], ...screenMarkers];
    const options = { viewport, showIds: true, includeStyles: false };
    for (const showTemplateMarkers of [false, true]) {
      const renderOptions = { ...options, showTemplateMarkers };
      assert.deepEqual(formGroupMarkersByRenderKey(renderMarkVSpecHtml(result, renderOptions)),
        showTemplateMarkers ? allMarkers : screenMarkers);
      const screenFragment = renderMarkVSpecHtmlFragment(result, screenKey, renderOptions);
      assert(screenFragment);
      assert.match(screenFragment.html, /data-mm-id="E-ScreenField"/u);
      assert.deepEqual(formGroupMarkersByRenderKey(screenFragment.html), []);
      const templateFragment = renderMarkVSpecHtmlFragment(result, templateKey, renderOptions);
      assert(templateFragment);
      assert.deepEqual(formGroupMarkersByRenderKey(templateFragment.html),
        showTemplateMarkers ? allMarkers : screenMarkers);
    }
  }
});

test("uses document order when parent and child contain the same fields", () => {
  const result = parseMarkVSpec(withoutTemplate(screenSource).replace("## Slot: content", `## Layout: desktop

### L-Wrapper Wrapper

- stack

#### Items

- L-Form
`));
  assert.deepEqual(result.diagnostics, []);
  assert.deepEqual(formGroupMarkersByRenderKey(renderMarkVSpecHtml(result, { showIds: true })),
    [["layout:desktop:L-Wrapper", "F1"]]);
});

test("warns when FormGroup fields lack a common layout within any one scope", () => {
  const splitRoots = screenSource.replace(/### L1:L-Form[\s\S]+?(?=### L2:L-CurrentRegion)/u, "");
  const standalone = withoutTemplate(splitRoots).replace("## Slot: content", "## Layout: desktop");
  const splitSlots = splitRoots.replace("### L4:L-NewRegion", "## Slot: sidebar\n\n### L4:L-NewRegion");
  const splitSlotViewports = splitRoots
    .replace("## Slot: content", "## Slot: content: desktop")
    .replace("### L4:L-NewRegion", "## Slot: content: mobile\n\n### L4:L-NewRegion");
  const splitLayoutViewports = standalone.replace("### L4:L-NewRegion", "## Layout: mobile\n\n### L4:L-NewRegion");
  for (const source of [standalone, splitRoots, splitSlots, splitSlotViewports, splitLayoutViewports]) {
    const result = parseMarkVSpec(source);
    const diagnostics = result.diagnostics.filter(({ message }) => message.startsWith("FormGroup F-Change"));
    assert.deepEqual(diagnostics, [{
      severity: "warning",
      message: "FormGroup F-Change scope cannot be resolved to a layout group. Preview will show the form group only in details.",
      line: source.split("\n").findIndex((line) => line.startsWith("### F1:F-Change")) + 1
    }]);
    assert.deepEqual(formGroupMarkersByRenderKey(renderMarkVSpecHtml(result, { showIds: true })), []);
  }
});

test("preserves field and submit diagnostics without a scope warning for an undefined field", () => {
  const source = screenSource.replace("  - E-NewCode\n\n## Actions",
    "  - E-MissingCode\n  - E-Submit\n- submit: A-MissingSubmit\n\n## Actions");
  const diagnostics = parseMarkVSpec(source).diagnostics.filter(({ message }) => message.startsWith("FormGroup F-Change"));
  assert.deepEqual(diagnostics.map(({ severity, message, line }) => {
    assert(line !== undefined);
    return [severity, message, source.split("\n")[line - 1]];
  }), [
    ["error", "FormGroup F-Change field references missing element E-MissingCode.", "  - E-MissingCode"],
    ["warning", "FormGroup F-Change field E-Submit is Button, which is not an input element.", "  - E-Submit"],
    ["error", "FormGroup F-Change submit references missing action A-MissingSubmit.", "- submit: A-MissingSubmit"]
  ]);
});
