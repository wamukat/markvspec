import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { composeMarkVSpecTemplate, parseMarkVSpec } from "@markvspec/core";
import { renderDesignDocumentHtml } from "../src/design/document.js";
import { renderStaticDesignDocumentHtml } from "../src/index.js";

function documents(source: string) {
  const result = parseMarkVSpec(source);
  return [
    renderStaticDesignDocumentHtml(result),
    renderDesignDocumentHtml(result, ""),
    renderDesignDocumentHtml(result, "", { pdf: true })
  ];
}

const parallel = readFileSync("../../examples/03-actions/parallel-initial-load.vspec.md", "utf8");
const receivers = ["A-InitialLoad.P1.response", "A-InitialLoad.P2.response"];
const text = (html: string) => html.replace(/<[^>]+>/gu, " ").replace(/\s+/gu, " ");

test("ordinary views list both responses without selecting one as the start event", () => {
  for (const order of [receivers, [...receivers].reverse()]) {
    const source = parallel.replace(receivers.join("\n  - response: "), order.join("\n  - response: "));
    assert.equal(parseMarkVSpec(source).actions[1].triggeredBy, order[0]);
    for (const html of documents(source)) {
      const detail = html.split('<article class="action-detail"')[2].split("</article>")[0];
      const rows = [...detail.matchAll(/<dt>Response source<\/dt><dd>(.*?)<\/dd>/gu)];
      assert.deepEqual(rows.map(match => text(match[1]).trim()), order);
      assert.doesNotMatch(detail, /<dt>Trigger<\/dt>/);
      assert.match(text(detail), /Response condition profile and points loaded.*idle.*stop process.*Response condition one or more calls failed.*initialize-error.*stop process/);
      const transitions = text(html.split('<article class="action-detail"')[0]);
      assert.ok(transitions.includes("A-HandleInitialLoadResponse.P1.ready"));
      assert.ok(transitions.includes("A-HandleInitialLoadResponse.P1.failed"));
      for (const entry of html.split('<article class="action-detail"')[0].matchAll(/<(?:td|li)>[^]*?<\/(?:td|li)>/gu)) {
        if (entry[0].includes("A-InitialLoad.P1.response")) assert.ok(entry[0].includes("A-InitialLoad.P2.response"));
      }
    }
  }
});

const probe = `---
id: SCR-CHECK
type: screen
title: Check
locale: ja
---

# SCR-CHECK Check

## States

- idle*

## Layout: desktop

### L-Page Page

- stack

#### Items

- E-Open

## Elements

### E-Open Button

- label: Open
- action: A-Open
- action event: change

## Actions

### A-Open Open

#### From
- idle

#### P1: Process Calculate
- sync:
  - calculate()
#### P2: Process Choose
- case: selected
  - update:
    - target: L-Page
    - mode: replace
    - fragment: notice
  - stop
- case: next
  - state: idle
  - stop
`;

test("a declared event, synchronous step and case update stay in their own scopes", () => {
  for (const html of documents(probe)) {
    const detail = html.split('<article class="action-detail"')[1].split("</article>")[0];
    const [first, second] = detail.split('class="process-card process-step-card"').slice(1);
    assert.match(text(detail).replaceAll(" ", ""), /E-Open\.change/);
    assert.match(text(first), /calculate\(\)/);
    assert.doesNotMatch(text(first), /ケース|notice|HTTP/);
    const [selected, next] = second.split("</dd>")[0].split("<strong>").slice(1);
    assert.match(text(selected), /selected.*(?:L-Page|Page).*replace.*notice.*処理を停止/);
    assert.doesNotMatch(text(next), /replace|notice/);
  }
});

test("only the matching scenario renders the dialog, its actions and stacked toasts", () => {
  const profile = readFileSync("../../examples/04-real-world-screens/profile-edit-rich.vspec.md", "utf8");
  const toast = readFileSync("../../examples/03-actions/toast-feedback.vspec.md", "utf8");
  for (const html of documents(profile)) {
    const [idle, dialog] = html.split('class="doc-section state-screen-section').slice(1);
    assert.doesNotMatch(idle, /data-mm-display-modal/);
    const drawing = dialog.split('class="wireframe-section">')[1].split("<aside")[0];
    assert.match(drawing, /data-mm-display-modal="E-DiscardDialog"[^]*E-CancelDiscardButton[^]*E-ConfirmDiscardButton/);
  }
  const html = renderStaticDesignDocumentHtml(parseMarkVSpec(toast));
  const stack = html.split('class="doc-section state-screen-section').find(s => s.startsWith('" data-state-view-title="idle / idle-toast-stack"'));
  assert.match(stack ?? "", /data-mm-display-toast="E-SavedToast"[^]*data-mm-display-toast="E-SyncQueuedToast"/);
});

test("an explicit element still starts the action when two responses are read later", () => {
  const source = parallel.replace("## Events", `### E-Open Button

- label: Open
- action: A-HandleInitialLoadResponse

## Events`);
  for (const html of documents(source)) {
    const detail = html.split('<article class="action-detail"')[2].split("</article>")[0];
    assert.match(text(detail).replaceAll(" ", ""), /Trigger.*E-Open\.clickElementlabelOpen/);
    assert.doesNotMatch(detail, /<dt>Response source<\/dt>/);
    assert.match(text(detail), /\.P1\.response.*\.P2\.response/);
  }
});

test("case references do not bind to a namesake in another receiving step", () => {
  const source = parallel.split("  - response: A-InitialLoad.P2.response")[0] + `- case: accepted
  - response: first
  - state: idle
#### P2: Process Read second
- receive:
  - response: A-InitialLoad.P2.response
- case: accepted
  - response: second
  - state: initialize-error
`;
  for (const html of documents(source)) {
    const transitions = text(html.split('<article class="action-detail"')[0]);
    assert.match(transitions, /A-HandleInitialLoadResponse\.P1\.accepted · Response source: A-InitialLoad\.P1\.response/);
    assert.match(transitions, /A-HandleInitialLoadResponse\.P2\.accepted · Response source: A-InitialLoad\.P2\.response/);
  }
});

test("a route parameter and conditional processing remain in their declared step", () => {
  const source = probe.replace("- sync:", "- when: idle\n- sync:").replace(
    /  - update:[^]*?  - stop/u, '  - navigate: SCR-NEXT\n  - params:\n    - status: "active"\n  - stop'
  );
  const html = renderStaticDesignDocumentHtml(parseMarkVSpec(source));
  const detail = html.split('<article class="action-detail"')[1].split("</article>")[0];
  assert.match(text(detail), /idle.*calculate\(\).*selected.*status: &quot;active&quot;.*SCR-NEXT.*next/);
  assert.equal(detail.match(/status:/g)?.length, 1);
});

function screenTransitionRows(source: string, pdf: boolean): string[][] {
  const html = renderDesignDocumentHtml(parseMarkVSpec(source), "", { pdf });
  const table = html.split("Screen Transitions").at(-1) ?? "";
  return [...table.matchAll(/<tr\b[^>]*>[^]*?<\/tr>/gu)]
    .map(row => [...row[0].matchAll(/<td\b[^>]*>[^]*?<\/td>/gu)].map(cell => text(cell[0]).trim()))
    .filter(row => row.length > 0);
}

test("screen transitions keep namesake cases in the action column, separate from response sources", () => {
  for (const second of receivers) {
    const source = parallel.split("  - response: A-InitialLoad.P2.response")[0] + `- case: accepted
  - response: first
  - navigate: SCR-FIRST
  - stop
#### P2: Process Read second
- receive:
  - response: ${second}
- case: accepted
  - response: second
  - navigate: SCR-SECOND
  - stop
`;
    for (const pdf of [false, true]) {
      const rows = screenTransitionRows(source, pdf);
      assert.equal(rows.length, 2);
      for (const [index, [origin, action, from, to]] of rows.entries()) {
        const expected = index === 0 ? receivers[0] : second;
        assert.equal(origin, second === receivers[0] ? expected : `Response source: ${expected} (page.load)`);
        assert.match(action, /Case: accepted/);
        assert.ok(action.includes(`A-HandleInitialLoadResponse.P${index + 1}.accepted`));
        assert.ok(!action.includes(`P${2 - index}.accepted`));
        assert.equal(from, "initializing");
        assert.equal(to, index === 0 ? "screen SCR-FIRST" : "screen SCR-SECOND");
      }
    }
  }
});

test("navigation without a receive does not turn a later step's case into a trigger", () => {
  for (const withCase of [true, false]) {
    const next = withCase ? "- case: accepted\n  - description: yes\n  - navigate: SCR-NEXT\n  - stop" : "- navigate: SCR-NEXT";
    const source = parallel.replace("  - state: idle\n  - stop", "  - continue") + `\n#### P2: Process Go ahead\n${next}\n`;
    for (const pdf of [false, true]) {
      const rows = screenTransitionRows(source, pdf);
      assert.equal(rows.length, 1);
      const [origin, action, , to] = rows[0];
      assert.equal(origin, "-");
      assert.equal(to, "screen SCR-NEXT");
      if (withCase) assert.match(action, /Case: accepted A-HandleInitialLoadResponse\.P2\.accepted/);
      else assert.doesNotMatch(action, /Case:|accepted/);
    }
  }
});

test("a single response does not conflate two steps with identically named cases", () => {
  for (const second of [
    "- receive:\n  - response: A-InitialLoad.P1.response\n- case: accepted\n  - response: second",
    "- case: accepted\n  - description: second"
  ]) {
    const source = parallel.split("  - response: A-InitialLoad.P2.response")[0] + `- case: accepted
  - response: first
  - state: idle
  - stop
#### P2: Process Read second
${second}
  - state: initialize-error
  - stop
`;
    for (const [i, html] of documents(source).entries()) {
      const [before, , after] = html.split('<article class="action-detail"');
      // The webview uses one transition matrix row, with idle and
      // initialize-error in adjacent columns. The exports include a case table.
      const rows = [...before.matchAll(/<tr\b[^>]*>[^]*?<\/tr>/gu)].map(row => row[0]);
      const matrix = rows.find(row => row.includes("A-HandleInitialLoadResponse.P1.accepted")) ?? "";
      const cells = [...matrix.matchAll(/<td\b[^>]*>[^]*?<\/td>/gu)].map(cell => text(cell[0]));
      const first = i === 1 ? cells[2] : rows.map(text).find(row => row.includes("initializing idle accepted")) ?? "";
      const secondRow = i === 1 ? cells[3] : rows.map(text).find(row => row.includes("initializing initialize-error accepted")) ?? "";
      assert.match(first, /A-HandleInitialLoadResponse\.P1\.accepted/);
      assert.doesNotMatch(first, /P2\.accepted/);
      assert.match(secondRow, /A-HandleInitialLoadResponse\.P2\.accepted/);
      assert.doesNotMatch(secondRow, /P1\.accepted/);
      if (i > 0) {
        const details = text(after.split("</article>")[0]);
        assert.match(details, /To: idle .*A-HandleInitialLoadResponse\.P1\.accepted/);
        assert.match(details, /To: initialize-error .*A-HandleInitialLoadResponse\.P2\.accepted/);
        assert.doesNotMatch(details, /To: initialize-error .*A-HandleInitialLoadResponse\.P1\.accepted/);
      }
    }
  }
});

test("each case owns its instructions and a repeating paper header", () => {
  const source = probe.replace("  - state: idle\n  - stop", "  - state: idle");
  for (const [index, html] of documents(source).entries()) {
    const card = html.split('<article class="action-detail"')[1].split("</article>")[0];
    assert.doesNotMatch(card, /process-flow-connector/);
    const tables = [...card.matchAll(/<table class="process-case">[^]*?<\/table>/gu)];
    assert.equal(tables.length, 2);
    for (const [i, [table]] of tables.entries()) {
      const head = table.split("</thead>")[0];
      assert.match(text(head), i ? /ケース next/ : /ケース selected/);
      assert.equal(head.includes("A-Open · P2"), index === 2);
      if (i) assert.doesNotMatch(table, /process-instruction|replace|notice/);
      else assert.match(text(table), /replace.*notice.*処理を停止/);
    }
    assert.doesNotMatch(text(card), /E-Open E-Open/);
  }
});

test("request parameters and the source link stay with the correct process", () => {
  const source = readFileSync("../../examples/04-real-world-screens/login-basic.vspec.md", "utf8");
  for (const [index, html] of documents(source).entries()) {
    const [, send, receive] = html.split('<article class="action-detail"');
    const [first, second] = send.split('class="process-card process-step-card"').slice(1);
    assert.doesNotMatch(first, /process-params/);
    const table = second.match(/<table class="process-params"[^]*?<\/table>/u)?.[0] ?? "";
    assert.match(text(table), /Parameters email .*E-EmailInput.*password .*E-PasswordInput.*rememberMe .*E-RememberMe/);
    assert.doesNotMatch(text(second), /Result result:|request\.params/);
    if (!index) {
      assert.match(receive, /href="#action-detail-A-SubmitLogin">A-SubmitLogin\.P2\.response/);
      assert.match(send, /id="action-detail-A-SubmitLogin"/);
    }
  }
});

test("paper transition indexes retain the parent and step when a summary moves to a new page", () => {
  const source = readFileSync("../../examples/04-real-world-screens/login-basic.vspec.md", "utf8");
  const receive = documents(source)[2].split('<article class="action-detail"')[2];
  const tables = [...receive.matchAll(/<table class="process-summary">[^]*?<\/table>/gu)];
  assert.equal(tables.length, 2);
  assert.match(text(tables[0][0]), /State Changes A-HandleLoginResponse P1 .*failure.* P1 .*unavailable/);
  assert.match(text(tables[1][0]), /Navigation A-HandleLoginResponse P1 .*success.*SCR-HOME/);
});

test("transition sources identify the action and scenarios identify the exact case", () => {
  const source = readFileSync("../../examples/03-actions/form-submit-flow.vspec.md", "utf8");
  for (const html of documents(source)) {
    const actions = [...html.matchAll(/<a [^>]*href="([^"]+)" data-mm-ref-id="(A-[^"]+)"/gu)];
    assert.ok(actions.length >= 4);
    for (const [, href, id] of actions) {
      assert.equal(href, "#action-detail-" + id);
      assert.ok(html.includes(`id="${href.slice(1)}"`));
    }
    for (const [scenario, ref] of [
      ["idle-submit-error", "A-SubmitRequest.P2.send-failed"],
      ["idle-submit-response-error", "A-HandleSubmitResponse.P1.failure"]
    ]) {
      const view = html.split(`data-state-view-title="idle / ${scenario}"`)[1].split('class="wireframe-section"')[0];
      assert.equal(text(view.split('class="scenario-cases">')[1].split("</div>")[0]).trim(), "Case: " + ref);
    }
  }
});

test("the input row retains both an authored value and its initial value", () => {
  const source = readFileSync("../../examples/04-real-world-screens/profile-edit-rich.vspec.md", "utf8");
  for (const html of documents(source)) {
    for (const view of html.split('class="doc-section state-screen-section').slice(1)) {
      assert.equal(view.match(/columns: 2/gu)?.length, 2);
      const row = view.split("<tr>").map(r => text(r.split("</tr>")[0])).find(s => s.includes("2026-06-01"));
      assert.match(row ?? "", /E-StartDate.*DatePicker.*2026-06-01.*fixed.*value: \$\{data\.availabilityStart\}/);
    }
  }
});

test("static definitions keep unnamed rule IDs, fields, validation inputs and submit links", () => {
  const source = readFileSync("../../examples/04-real-world-screens/login-basic.vspec.md", "utf8");
  const html = renderStaticDesignDocumentHtml(parseMarkVSpec(source));
  assert.match(text(html.split('id="business-rules"')[1]), /R1 R-AUTH-001/);
  const form = html.split('id="form-groups"')[1].split("</section>")[0];
  assert.match(form, /href="#action-detail-A-SubmitLogin"/);
  assert.match(text(form), /E-EmailInput.*E-PasswordInput.*E-RememberMe/);
  assert.doesNotMatch(form, /fields:|fields<\/code>/);
  const validation = html.split('id="validations"')[1].split("</section>")[0];
  assert.match(text(validation), /input : E-EmailInput, E-PasswordInput/);
  assert.doesNotMatch(validation, /inputs<\/code>/);
});

test("composed element references distinguish template actions from screen details", () => {
  const template = parseMarkVSpec(readFileSync("../../examples/05-reuse/template-shell.vspec.md", "utf8")
    .replace("L-Sidebar Sidebar", "L-Sidebar Sidebar\n\nSee #{A-Home} and #{R-Access}.")
    .replace("E-HomeLink Link", "E-HomeLink Button")
    .replace("E-ProfileLink Link", "E-ProfileLink ActionMenu")
    .replace("href: /mypage/profile", "items:\n  - Home\n    - action: A-Home")
    .replace("href: /mypage\n", "action: A-Home\n") + `
## Actions

### A-Home Go home

#### From
- idle

#### P1: Process Open
- case: success
  - state: idle
  - stop

## Business Rules

### R1:R-Access Access

- description: Members only.
`);
  const screen = parseMarkVSpec(readFileSync("../../examples/05-reuse/profile-page-with-template.vspec.md", "utf8"));
  const composed = composeMarkVSpecTemplate(template, screen);
  assert.deepEqual(composed.diagnostics.filter(d => d.severity === "error"), []);
  const standalone = renderStaticDesignDocumentHtml(composed, { documentResult: screen });
  const checkCaptions = (html: string) => {
    const views = html.split('data-state-view-title="').slice(1);
    assert.ok(views.some(view => view.startsWith('fetching"')));
    for (const view of views) {
      const captions = Array.from(view.matchAll(/<small class="mm-template-caption"[^>]*>(.*?)<\/small>/g), m => text(m[1]).trim());
      const action = view.startsWith('idle"') ? " / A-Home" : "";
      assert.deepEqual(captions, ["E-HomeLink", "E-ProfileLink"].map(id => "TPL-MYPAGE-SHELL / " + id + action));
    }
  };
  checkCaptions(standalone);
  assert.match(standalone, /See <span data-mm-ref-id="A-Home">TPL-MYPAGE-SHELL \/ A-Home Go home<\/span>/);
  assert.match(standalone, /<span data-mm-ref-id="R-Access">TPL-MYPAGE-SHELL \/ R1 \/ R-Access Access<\/span>/);
  assert.doesNotMatch(standalone, /href="#action-detail-A-Home"/);
  assert.match(standalone, /href="#action-detail-A-RefreshProfile"/);
  for (const pdf of [false, true]) {
    const html = renderDesignDocumentHtml(composed, "", { documentResult: screen, pdf });
    checkCaptions(html);
    assert.doesNotMatch(html, /#\{(?:A-Home|R-Access)\}/);
    assert.match(html, /See <span data-mm-ref-id="A-Home">TPL-MYPAGE-SHELL \/ A-Home Go home<\/span>/);
    assert.match(html, /<span data-mm-ref-id="R-Access">TPL-MYPAGE-SHELL \/ R1 \/ R-Access Access<\/span>/);
    assert.match(html, /<span data-mm-ref-id="A-Home">TPL-MYPAGE-SHELL \/ A-Home<\/span>/);
    assert.doesNotMatch(html, /(?:id="|href="#)action-detail-A-Home"/);
    assert.match(html, /href="#action-detail-A-RefreshProfile"/);
    assert.match(html, /id="action-detail-A-RefreshProfile"/);
    const shell = renderDesignDocumentHtml(template, "", { pdf });
    assert.match(shell, /href="#action-detail-A-Home"/);
    assert.match(shell, /id="action-detail-A-Home"/);
  }
});

test("case headings identify the sending step, validation and receiver without duplicating receive lists", () => {
  const form = readFileSync("../../examples/03-actions/form-submit-flow.vspec.md", "utf8");
  for (const [i, html] of documents(form).entries()) {
    const details = html.split('<article class="action-detail"').slice(1).join("");
    assert.equal(details.match(/class="branch-title"/g)?.length, 3);
    assert.equal(details.match(/class="receive-label">receive</g)?.length, 2);
    assert.match(details, /Validation result: <span title="V-SubmitRequest\.result"><b>V1<\/b>.*Required subscription email.*<span class="receive-property">\.result<\/span>/);
    assert.match(details, /Dispatch results/);
    assert.match(details, /id="process-A-SubmitRequest-P2"/);
    assert.match(details, /Response: <a href="#process-A-SubmitRequest-P2"[^>]*>.*A1\.P2.*Submit subscription.*<span class="receive-property">\.response<\/span><\/a>/);
    if (i === 1) assert.match(details, /href="#process-A-SubmitRequest-P2"[^>]*data-mm-source-anchor="action:A-SubmitRequest"/);
    assert.doesNotMatch(details, /<li>receive<ul/);
    const predicates = [...details.matchAll(/<span class="case-condition">([^<]+)<\/span>/g)];
    assert.deepEqual(predicates.map(m => m[1]), ["201 created", "4xx except 409, or 5xx", "409 duplicate email"]);
    assert.equal(details.split(i === 2 ? "A-HandleSubmitResponse · P1" : "A2.P1").length - 1 >= 3, true);
  }
});

test("multiple response sources stay explicit and do not become a single branching source", () => {
  for (const html of documents(parallel)) {
    const receive = html.split('<article class="action-detail"')[2];
    assert.doesNotMatch(receive, /class="receive-value"/);
    assert.match(receive, /<li>receive<ul[^>]*>.*\.P1\.response.*\.P2\.response/);
  }
});

test("Japanese receive headings expose the property in the visible text before the cases", () => {
  const form = readFileSync("../../examples/03-actions/form-submit-flow.vspec.md", "utf8")
    .replace("locale: en", "locale: ja")
    .replace("Required subscription email", "メールアドレスの必須検査")
    .replace("Submit subscription", "申込内容を送信");
  for (const html of documents(form)) {
    const headings = [...html.matchAll(/<div class="branch-title">(.*?)<\/div>\s*<div class="case-branch">/g)]
      .map(match => match[1].replace(/<[^>]+>/g, ""));
    assert.equal(headings.length, 3);
    assert.ok(headings[0].startsWith("受信 検証結果：V1「メールアドレスの必須検査」.result"));
    assert.equal(headings[1], "送信結果で分岐");
    assert.ok(headings[2].startsWith("受信 レスポンス：A1.P2「申込内容を送信」.response"));
  }
});
