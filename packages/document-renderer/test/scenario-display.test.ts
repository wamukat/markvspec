import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";
import { composeMarkVSpecTemplate, parseMarkVSpec } from "@markvspec/core";
import { parseFragment, serialize, type DefaultTreeAdapterMap } from "parse5";
import { renderDesignDocumentHtml } from "../src/design/document.js";
import { registerPartialPreviews } from "../src/design/partial-preview.js";
import { renderStaticDesignDocumentHtml } from "../src/index.js";

function documentFor(example: string) {
  return renderStaticDesignDocumentHtml(parseMarkVSpec(readFileSync(resolve("../../examples", example + ".vspec.md"), "utf8")));
}

function messageArea(html: string, anchor: string) {
  const view = html.split('id="view-' + anchor + '"')[1]?.split('class="wireframe-section">')[1]?.split('class="state-screen-subheading"')[0];
  assert.ok(view, anchor);
  const area = view.split('data-mm-id="L-MessageArea"')[1]?.split("</section>")[0];
  assert.ok(area, anchor);
  return area;
}

test("login errors replace the wireframe placeholder only in the matching scenario", () => {
  const html = documentFor("04-real-world-screens/login-basic");
  for (const viewport of ["mobile", "desktop"]) {
    const prefix = "SCR-LOGIN." + viewport + ".idle.";
    assert.match(messageArea(html, prefix), /mm-layout-placeholder/);
    for (const [scenario, text] of [
      ["idle-validation-error", "Enter both email and password."],
      ["idle-request-error", "The login request could not be sent."],
      ["idle-auth-error", "The email address or password is incorrect."],
      ["idle-service-error", "Sign-in is temporarily unavailable. Please try again."]
    ] as const) {
      const area = messageArea(html, prefix + scenario);
      assert.ok(area.includes(text), prefix + scenario);
      assert.doesNotMatch(area, /mm-layout-placeholder/);
    }
  }
});

test("submit failures use the banner area while a duplicate email uses only its field", () => {
  const html = documentFor("03-actions/form-submit-flow");
  const prefix = "SCR-FORM-SUBMIT-FLOW.desktop.idle.";
  for (const scenario of ["idle-submit-error", "idle-submit-response-error"]) {
    assert.match(messageArea(html, prefix + scenario), /Request could not be submitted\./);
  }
  for (const scenario of ["", "idle-duplicate-email", "idle-validation-error"]) {
    assert.match(messageArea(html, prefix + scenario), /mm-layout-placeholder/);
  }
});

test("login recovery and form submission policies reach the exported specification", () => {
  const login = documentFor("04-real-world-screens/login-basic").replace(/\s+/g, " ");
  assert.match(login, /Always start with a blank password/);
  assert.match(login, /Clear the previous error before each attempt/);
  assert.match(login, /On a 401, a server error \(5xx\), or a timeout.*keep the email and device preference, clear the password/);
  assert.match(login, /5xx or timeout/);
  const form = documentFor("03-actions/form-submit-flow").replace(/\s+/g, " ");
  assert.match(form, /Pressing Enter in Email submits the form. Run this action once per submission/);
  assert.match(form, /Ignore further submissions while submitting/);
});

type HtmlNode = DefaultTreeAdapterMap["node"];

function findNode(node: HtmlNode, match: (attrs: Map<string, string>, element: DefaultTreeAdapterMap["element"]) => boolean): DefaultTreeAdapterMap["element"] | undefined {
  if ("attrs" in node && match(new Map(node.attrs.map(({ name, value }) => [name, value])), node)) return node;
  if ("childNodes" in node) {
    for (const child of node.childNodes) {
      const found = findNode(child, match);
      if (found) return found;
    }
  }
  return undefined;
}

function viewWireframe(doc: HtmlNode, viewport: string, title: string) {
  const view = findNode(doc, attrs => attrs.get("data-viewport") === viewport && attrs.get("data-state-view-title") === title);
  assert.ok(view, title + " " + viewport);
  const wireframe = findNode(view, attrs => attrs.get("class") === "wireframe-section");
  assert.ok(wireframe, title);
  return serialize(wireframe);
}

function sharedScenarioDoc(name: string) {
  return readFileSync(resolve("../../examples/05-reuse", name + ".vspec.md"), "utf8");
}

function withMobileLayout(source: string) {
  const layout = /## Layout: desktop[\s\S]+?(?=\n## )/u.exec(source)?.[0];
  assert.ok(layout);
  return source.replace(layout, layout.replace("desktop", "mobile") + "\n" + layout);
}

test("composed state views isolate shared values, frame state and the selected partial placement", () => {
  const screenSource = sharedScenarioDoc("shared-board")
    .replace("- L-News\n", "- L-News\n- L-SecondaryNews\n")
    .replace("- hidden when: ${view.member}", "- hidden when: ${view.member}\n- hidden when: expanded")
    .replace("## Elements", `### L-SecondaryNews Related news

- stack
- partial:
  - id: PRT-NEWS
  - states:
    - ready: loaded
    - visitor: loaded

## Elements`)
    + `
### public-refresh-failed-menu-closed

- state: ready
- view: public
- partials:
  - L-News:
    - scenario: refresh-failed

### member-refresh-failed

- state: ready
- partials:
  - L-News:
    - scenario: refresh-failed

### contradictory-member

- state: visitor
- view: default
`;
  const screen = parseMarkVSpec(screenSource);
  const frame = parseMarkVSpec(withMobileLayout(sharedScenarioDoc("shared-frame")
    .replace("- E-MenuContent\n- slot: content", "- L-Menu\n- slot: content")
    .replace("## Slots", `### L-Menu Menu content

- stack
- visible when: expanded

#### Items

- E-MenuContent

## Slots`)
    .replaceAll("- visible when: expanded", "- visible when: expanded\n- hidden when: ready")));
  const partial = parseMarkVSpec(withMobileLayout(sharedScenarioDoc("shared-news.partial")));
  const result = composeMarkVSpecTemplate(frame, screen);
  const partials = new Map([["PRT-NEWS", partial]]);
  registerPartialPreviews(result, partials, new Map());
  const documents = [
    renderStaticDesignDocumentHtml(result, { documentResult: screen, partials }),
    renderDesignDocumentHtml(result, "", { documentResult: screen })
  ];

  for (const document of documents.map(html => parseFragment(html))) {
    for (const viewport of ["mobile", "desktop"]) {
      const ready = viewWireframe(document, viewport, "ready");
      const visitor = viewWireframe(document, viewport, "visitor");
      const publicFailed = viewWireframe(document, viewport, "ready / public-refresh-failed");
      const publicMenuClosed = viewWireframe(document, viewport, "ready / public-refresh-failed-menu-closed");
      const memberFailed = viewWireframe(document, viewport, "ready / member-refresh-failed");
      assert.match(ready, /Account/u);
      assert.doesNotMatch(ready, /Sign in|Help and settings/u);
      assert.match(visitor, /Sign in/u);
      assert.match(visitor, /Join to receive updates/u);
      assert.doesNotMatch(visitor, /Account/u);
      assert.match(publicFailed, /Sign in/u);
      assert.match(publicFailed, /Help and settings/u);
      assert.match(publicFailed, /Join to receive updates/u);
      assert.doesNotMatch(publicFailed, /Account/u);
      const publicView = findNode(document, attrs => attrs.get("data-viewport") === viewport && attrs.get("data-state-view-title") === "ready / public-refresh-failed");
      assert.ok(publicView);
      const displaySpec = findNode(publicView, (attrs, element) => attrs.get("class") === "element-detail-group" && serialize(element).includes("Display Content Spec"));
      assert.ok(displaySpec);
      const menuSpec = findNode(displaySpec, (_attrs, element) => element.tagName === "tr" && serialize(element).includes("E-MenuContent"));
      const screenSpec = findNode(displaySpec, (_attrs, element) => element.tagName === "tr" && serialize(element).includes("E-Join"));
      const layoutSpec = findNode(publicView, (_attrs, element) => element.tagName === "tr" && serialize(element).includes('data-mm-ref-id="L-Menu"'));
      assert.ok(menuSpec);
      assert.ok(screenSpec);
      assert.ok(layoutSpec);
      for (const spec of [menuSpec, layoutSpec]) {
        assert.match(serialize(spec), /<li>visible: expanded<\/li>/u);
        assert.match(serialize(spec), /<li>hidden: ready \[not evaluated in preview\]<\/li>/u);
      }
      assert.match(serialize(screenSpec), /<li>hidden: expanded \[not evaluated in preview\]<\/li>/u);
      assert.match(publicMenuClosed, /Sign in/u);
      assert.match(publicMenuClosed, /Join to receive updates/u);
      assert.doesNotMatch(publicMenuClosed, /Account|Help and settings/u);
      assert.match(memberFailed, /Account/u);
      assert.doesNotMatch(memberFailed, /Sign in|Help and settings|Join to receive updates/u);
      assert.equal(ready.match(/Library opens on Monday/gu)?.length, 2);
      for (const diagram of [publicFailed, publicMenuClosed, memberFailed]) {
        const wireframe = parseFragment(diagram);
        const news = findNode(wireframe, attrs => attrs.get("data-mm-id") === "L-News");
        const related = findNode(wireframe, attrs => attrs.get("data-mm-id") === "L-SecondaryNews");
        assert.ok(news);
        assert.ok(related);
        assert.match(serialize(news), /Refresh failed\. Try again\./u);
        assert.doesNotMatch(serialize(news), /Library opens/u);
        assert.match(serialize(related), /Library opens/u);
        assert.doesNotMatch(serialize(related), /Refresh failed/u);
        assert.match(diagram, />News<\/h1>/u);
      }
      assert.equal(findNode(document, attrs => attrs.get("data-state-view-title") === "visitor / contradictory-member"), undefined);
    }
  }
  const template = parseFragment(renderStaticDesignDocumentHtml(frame));
  assert.match(viewWireframe(template, "desktop", "closed"), /Account/u);
  assert.match(viewWireframe(template, "desktop", "expanded / show-menu"), /Help and settings/u);
});

test("case evidence and child samples follow the selected placement at each viewport", () => {
  const source = sharedScenarioDoc("shared-board");
  const slot = source.slice(source.indexOf("## Slot: content"), source.indexOf("## Elements"));
  const desktop = slot.replace("## Slot: content", "## Slot: content: desktop");
  const mobile = slot.replace("## Slot: content", "## Slot: content: mobile")
    .replace("Latest news", "News on mobile").replace("ready: loaded", "ready: failed");
  const variants = [
    ["visible", mobile],
    ["hidden", mobile.replace("### L-News News on mobile\n\n- stack", "### L-News News on mobile\n\n- stack\n- visible when: visitor")],
    ["absent", mobile.replaceAll("L-News", "L-MobileNews")]
  ];
  const frame = parseMarkVSpec(withMobileLayout(sharedScenarioDoc("shared-frame")));
  const newsSource = sharedScenarioDoc("shared-news.partial");
  const partials = new Map([["PRT-NEWS", parseMarkVSpec(newsSource)]]);
  const scenarioLine = newsSource.split("\n").findIndex(line => line === "### refresh-failed") + 1;
  const caseLine = newsSource.split("\n").findIndex(line => line === "- case: failure") + 1;

  for (const [variant, mobileSlot] of variants) {
    const screen = parseMarkVSpec(source.replace(slot, desktop + mobileSlot));
    const result = composeMarkVSpecTemplate(frame, screen);
    registerPartialPreviews(result, partials, new Map());
    for (const html of [
      renderStaticDesignDocumentHtml(result, { documentResult: screen, partials }),
      renderDesignDocumentHtml(result, "", { documentResult: screen })
    ]) {
      const document = parseFragment(html);
      const title = "ready / public-refresh-failed";
      const desktopView = findNode(document, attrs => attrs.get("data-viewport") === "desktop" && attrs.get("data-state-view-title") === title);
      assert.ok(desktopView);
      const desktopCases = findNode(desktopView, attrs => attrs.get("class") === "scenario-cases");
      assert.ok(desktopCases);
      const desktopRefs = serialize(desktopCases);
      assert.match(desktopRefs, /Latest news（refresh-failed）/u);
      assert.match(desktopRefs, /A-Refresh\.P1\.failure/u);
      assert.match(desktopRefs, new RegExp(`data-mm-source-start-line="${scenarioLine}" data-mm-source-document="PRT-NEWS"`));
      assert.match(desktopRefs, new RegExp(`data-mm-source-start-line="${caseLine}" data-mm-source-document="PRT-NEWS"`));
      assert.match(desktopRefs, /data-mm-source-document="TPL-BOARD"/u);
      assert.match(viewWireframe(document, "desktop", "ready"), /Library opens on Monday/u);
      assert.match(viewWireframe(document, "desktop", title), /Refresh failed\. Try again\./u);

      const mobileView = findNode(document, attrs => attrs.get("data-viewport") === "mobile" && attrs.get("data-state-view-title") === title);
      if (variant === "hidden") {
        assert.equal(mobileView, undefined);
        assert.doesNotMatch(viewWireframe(document, "mobile", "ready"), /L-News|Refresh failed/u);
      } else {
        assert.ok(mobileView);
        const mobileFigure = viewWireframe(document, "mobile", title);
        const mobileCases = findNode(mobileView, attrs => attrs.get("class") === "scenario-cases");
        assert.ok(mobileCases);
        assert.match(viewWireframe(document, "mobile", "ready"), /News unavailable/u);
        if (variant === "visible") {
          assert.match(mobileFigure, /Refresh failed\. Try again\./u);
          assert.match(serialize(mobileCases), /News on mobile（refresh-failed）/u);
        } else {
          assert.match(mobileFigure, /News unavailable/u);
          assert.doesNotMatch(serialize(mobileCases), /A-Refresh\.P1\.failure|refresh-failed）/u);
        }
      }
    }
  }
});

test("isolates state mappings when two slots reuse the same Layout and partial IDs", () => {
  const screenSource = sharedScenarioDoc("shared-board").replace("## Elements", `## Slot: sidebar

### L-News Sidebar news

- stack
- partial:
  - id: PRT-NEWS
  - states:
    - ready: failed

## Elements`);
  const screen = parseMarkVSpec(screenSource);
  const frame = parseMarkVSpec(sharedScenarioDoc("shared-frame")
    .replace("- slot: content", "- slot: content\n- slot: sidebar")
    .replace("## Elements", "### sidebar Sidebar\n\n- required\n\n## Elements"));
  const result = composeMarkVSpecTemplate(frame, screen);
  const partials = new Map([["PRT-NEWS", parseMarkVSpec(sharedScenarioDoc("shared-news.partial"))]]);
  registerPartialPreviews(result, partials, new Map());
  for (const html of [
    renderStaticDesignDocumentHtml(result, { documentResult: screen, partials }),
    renderDesignDocumentHtml(result, "", { documentResult: screen })
  ]) {
    const document = parseFragment(html);
    const ready = parseFragment(viewWireframe(document, "desktop", "ready"));
    const main = findNode(ready, attrs => attrs.get("data-mm-render-key") === "slot-content:content:default:L-News");
    const sidebar = findNode(ready, attrs => attrs.get("data-mm-render-key") === "slot-content:sidebar:default:L-News");
    assert.ok(main);
    assert.ok(sidebar);
    assert.match(serialize(main), /Library opens on Monday/u);
    assert.doesNotMatch(serialize(main), /News unavailable/u);
    assert.match(serialize(sidebar), /News unavailable/u);
    assert.doesNotMatch(serialize(sidebar), /Library opens on Monday/u);
    assert.equal(findNode(document, attrs => attrs.get("data-state-view-title") === "ready / public-refresh-failed"), undefined);
  }
});

test("a frame case that replaces the parent of a selected partial excludes the scenario and its cases", () => {
  const screen = parseMarkVSpec(sharedScenarioDoc("shared-board"));
  const frame = parseMarkVSpec(sharedScenarioDoc("shared-frame").replace("- case: open\n  - state: expanded",
    "- case: open\n  - state: expanded\n  - display:\n    - target: L-Frame\n    - element: E-Visitor"));
  const result = composeMarkVSpecTemplate(frame, screen);
  assert.ok(result.diagnostics.some(d => d.severity === "error" && d.message.includes("which is not visible")));
  const partials = new Map([["PRT-NEWS", parseMarkVSpec(sharedScenarioDoc("shared-news.partial"))]]);
  registerPartialPreviews(result, partials, new Map());
  for (const html of [
    renderStaticDesignDocumentHtml(result, { documentResult: screen, partials }),
    renderDesignDocumentHtml(result, "", { documentResult: screen })
  ]) {
    const document = parseFragment(html);
    assert.match(viewWireframe(document, "desktop", "ready"), /Library opens on Monday/u);
    assert.equal(findNode(document, attrs => attrs.get("data-state-view-title") === "ready / public-refresh-failed"), undefined);
  }
});

test("a hidden nested selection excludes the enclosing scenario only at the affected viewport", () => {
  const screen = parseMarkVSpec(sharedScenarioDoc("shared-board"));
  const frame = parseMarkVSpec(withMobileLayout(sharedScenarioDoc("shared-frame")));
  const news = parseMarkVSpec(withMobileLayout(sharedScenarioDoc("shared-news.partial").replace("## Elements", `- L-Extra

### L-Extra Extra
- stack
- visible when: failed
- partial:
  - id: PRT-EXTRA

## Elements`))
    .replace("- visible when: failed", "- visible when: loaded")
    .replace("- samples:", "- partials:\n  - L-Extra:\n    - scenario: details\n- samples:"));
  const extra = parseMarkVSpec(`---
id: PRT-EXTRA
type: partial
title: Extra
---
# PRT-EXTRA Extra

## States
- idle*

## Layout: desktop
### L-ExtraPanel Extra panel
- stack
#### Items
- E-Details

## Elements
### E-Details Text
- value: Additional details

## Preview Scenarios
### details
- state: idle
`);
  const result = composeMarkVSpecTemplate(frame, screen);
  const partials = new Map([["PRT-NEWS", news], ["PRT-EXTRA", extra]]);
  registerPartialPreviews(result, partials, new Map());
  for (const html of [
    renderStaticDesignDocumentHtml(result, { documentResult: screen, partials }),
    renderDesignDocumentHtml(result, "", { documentResult: screen })
  ]) {
    const document = parseFragment(html);
    const title = "ready / public-refresh-failed";
    const desktop = viewWireframe(document, "desktop", title);
    assert.match(desktop, /Refresh failed\. Try again\./u);
    assert.match(desktop, /Additional details/u);
    const desktopView = findNode(document, attrs => attrs.get("data-viewport") === "desktop" && attrs.get("data-state-view-title") === title);
    assert.ok(desktopView);
    const cases = findNode(desktopView, attrs => attrs.get("class") === "scenario-cases");
    assert.ok(cases);
    assert.match(serialize(cases), /A-Refresh\.P1\.failure/u);
    assert.equal(findNode(document, attrs => attrs.get("data-viewport") === "mobile" && attrs.get("data-state-view-title") === title), undefined);
    assert.match(viewWireframe(document, "mobile", "ready"), /Library opens on Monday/u);
  }
});

test("state requirements survive the default sample and preserve blank and zero input examples", () => {
  const frame = parseMarkVSpec(withMobileLayout(sharedScenarioDoc("shared-frame")));
  const screen = parseMarkVSpec(`---
id: SCR-POINT
type: screen
title: Point exchange
template: TPL-BOARD
---

# SCR-POINT Point exchange

## States

- guest-error*
  - requires:
    - \${view.member}: false
    - \${view.pointMode}: editable
- member-error
  - requires:
    - \${view.member}: true
    - \${view.pointMode}: editable

## Slot: content

### L-Exchange Point exchange

- stack

#### Items

- E-Point
- E-Error

## Elements

### E-Point Input

- label: Exchange points
- visible when: \${view.pointMode} = editable

### E-Error Text

- value: Enter 1 to 2,000 points.

## View Context

### pointMode

- type: enum
- values:
  - fixed*
  - editable

## View Context Samples

### default

- \${view.member}: true
- \${view.pointMode}: fixed

## Preview Scenarios

### blank

- state: member-error

### zero

- state: member-error
- samples:
  - E-Point: 0
`);
  const result = composeMarkVSpecTemplate(frame, screen);
  for (const html of [
    renderStaticDesignDocumentHtml(result, { documentResult: screen }),
    renderDesignDocumentHtml(result, "", { documentResult: screen })
  ]) {
    const doc = parseFragment(html);
    for (const viewport of ["mobile", "desktop"]) {
      const guest = viewWireframe(doc, viewport, "guest-error");
      assert.match(guest, /data-mm-id="E-Point"/u);
      assert.match(guest, /Sign in/u);
      assert.doesNotMatch(guest, /Account/u);
      for (const [scenario, value] of [["blank", ""], ["zero", "0"]]) {
        const diagram = parseFragment(viewWireframe(doc, viewport, "member-error / " + scenario));
        const input = findNode(diagram, attrs => attrs.get("data-mm-id") === "E-Point");
        assert.ok(input);
        assert.equal(input.attrs.find(attr => attr.name === "value")?.value ?? "", value);
        assert.match(serialize(diagram), /Account/u);
        assert.equal(serialize(diagram).match(/Enter 1 to 2,000 points\./gu)?.length, 1);
      }
    }
  }
});

test("renders repeat rows and their input mapping in the static, preview, and print documents", () => {
  const source = readFileSync(resolve("../../examples/08-contracts/repeated-questions.vspec.md"), "utf8");
  const result = parseMarkVSpec(source);
  for (const html of [
    renderStaticDesignDocumentHtml(result),
    renderDesignDocumentHtml(result, ""),
    renderDesignDocumentHtml(result, "", { pdf: true })
  ]) {
    const doc = parseFragment(html);
    const mixed = viewWireframe(doc, "desktop", "questions-only / questions-mixed");
    assert.equal((mixed.match(/type="radio"/gu) ?? []).length, 2);
    assert.equal((mixed.match(/type="checkbox"/gu) ?? []).length, 5);
    assert.equal((mixed.match(/>Library<\/label>/gu) ?? []).length, 2);
    assert.match(mixed, /data-mm-id="E-RequiredBadge"[^>]*>Required/);
    assert.doesNotMatch(mixed, /Gardening/);
    assert.match(html, /Repeat source[^<]*.*?data\.questionList/u);
    for (const text of ["Multiple selection when", "answerOptions", "answerContent", "answerId", "defaultSelected"]) {
      assert.ok(html.includes(text), text);
    }
    const choiceSpecRow = findNode(doc, (_attrs, node) => node.tagName === "tr" && serialize(node).includes("Multiple selection when"));
    assert.ok(choiceSpecRow);
    assert.match(serialize(choiceSpecRow), /mm-source-chip-data/u);
    assert.doesNotMatch(serialize(choiceSpecRow), /mm-source-chip-fixed/u);

    const none = viewWireframe(doc, "desktop", "empty / none");
    assert.doesNotMatch(none, /data-mm-id="L-Question"|data-mm-id="L-Interest"|rows not supplied/);
    assert.match(none, /<button[^>]*data-mm-id="E-Review"[^>]*disabled/u);
    const unknown = viewWireframe(doc, "desktop", "both / unknown-values");
    assert.match(unknown, /selection mode not evaluated/);
    assert.doesNotMatch(unknown, /type="radio"|data-mm-id="E-RequiredBadge"/);
    assert.match(viewWireframe(doc, "desktop", "both / unspecified-lists"), /rows not supplied/);
  }
});

test("classic HTML and print distinguish the control rule from the matched server check", () => {
  for (const [suffix, required, condition, check] of [
    ["", "Element: no<br>Server: V2", "The entry POST passed V3", "Each required question in the retained definition"],
    ["-ja", "画面要素: いいえ<br>サーバー: V2", "入力 POST で V3 を通過", "保持定義にある必須質問すべて"]
  ]) {
    const source = readFileSync(resolve("../../examples/08-contracts/repeated-question-errors" + suffix + ".vspec.md"), "utf8");
    const result = parseMarkVSpec(source);
    for (const html of [renderStaticDesignDocumentHtml(result), renderDesignDocumentHtml(result, "", { pdf: true })]) {
      const doc = parseFragment(html);
      const row = findNode(doc, (_, node) => node.tagName === "tr" && serialize(node).includes("<td>ChoiceGroup</td>")
        && serialize(node).includes("E-Answer") && serialize(node).includes("answerOptions"));
      assert.ok(row);
      const cells = serialize(row);
      assert.ok(cells.includes(required), cells);
      assert.ok(cells.includes(condition) && cells.includes(check));
      assert.equal(cells.split(check).length, 2);
      for (const viewport of ["desktop", "mobile"]) {
        const wire = viewWireframe(doc, viewport, "questions-error / reordered-after-error");
        const answers = wire.split('data-mm-id="E-Answer"');
        assert.equal(answers.length, 3);
        assert.doesNotMatch(answers[0], /data-mm-id="E-Required"/u);
        assert.match(answers[1], /data-mm-id="E-Required"/u);
      }
    }
  }
});

test("row action details retain exact numeric keys and distinguish two rounded IDs", () => {
  const source = readFileSync(resolve("../../examples/08-contracts/repeated-question-errors.vspec.md"), "utf8")
    .replaceAll("questionId: Q1", "questionId: 9007199254740993")
    .replaceAll("questionId: Q2", "questionId: 9007199254740992");
  const result = parseMarkVSpec(source);
  const html = renderStaticDesignDocumentHtml(result);
  assert.match(html, /<code>9007199254740993<\/code> → No matching row/u);
  assert.match(html, /<code>9007199254740992<\/code> → Row 2/u);
});

test("display samples and violation details preserve authored numeric keys in both languages", () => {
  for (const suffix of ["", "-ja"]) {
    const source = readFileSync(resolve("../../examples/08-contracts/repeated-question-errors" + suffix + ".vspec.md"), "utf8");
    for (const [violation, display, matched] of [
      ["9007199254740992", "9007199254740993", false],
      ["9007199254740993", "9007199254740993.0", true],
      ["1e309", '"1e309"', false]
    ] as const) {
      const sample = source.replace("questionId: Q2\n\n### reordered-after-error", "questionId: " + violation + "\n\n### reordered-after-error")
        .replace(/(### reordered-after-error[^]*?questionId: )Q2/u, "$1" + display);
      const result = parseMarkVSpec(sample);
      const html = renderStaticDesignDocumentHtml(result);
      const target = matched ? (suffix ? "2行目" : "Row 2") : (suffix ? "一致する表示行なし" : "No matching row");
      assert.ok(html.includes(`<code>${violation}</code> → ${target}`));
      const doc = parseFragment(html);
      for (const viewport of ["desktop", "mobile"]) {
        const title = "questions-error / reordered-after-error";
        const view = findNode(doc, attrs => attrs.get("data-viewport") === viewport && attrs.get("data-state-view-title") === title);
        assert.ok(view);
        assert.ok(serialize(view).includes(`<strong>questionId</strong> <code>${display}</code>`));
        assert.equal(viewWireframe(doc, viewport, title).includes('data-mm-field-error-for="E-Answer"'), matched);
      }
    }
  }
});
