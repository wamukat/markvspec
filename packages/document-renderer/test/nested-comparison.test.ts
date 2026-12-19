import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { parseMarkVSpec } from "@markvspec/core";
import { renderStaticDesignDocumentHtml } from "../src/index.js";

const login = readFileSync("../../examples/04-real-world-screens/login-basic.vspec.md", "utf8");

function comparison(source: string) {
  const html = renderStaticDesignDocumentHtml(parseMarkVSpec(source));
  return html.split('class="state-comparison"')[1].split('class="doc-section state-flow-section"')[0];
}

test("comparison follows disabled ancestors for both direct and nested login controls", () => {
  const table = comparison(login);
  const [mobile, desktop] = table.split("<h4>desktop</h4>");
  for (const view of [mobile, desktop]) {
    assert.match(view, />enabled · [^<]*E-SignInButton/);
    assert.match(view, />disabled · [^<]*E-SignInButton/);
  }
  assert.match(desktop, /L-DesktopActions">disabled · [^<]*E-ForgotPasswordLink[^<]*E-SignInButton/);
});

test("comparison separates reused placements, hidden parents and unevaluated child conditions", () => {
  const source = login.replace("- L-DesktopActions\n", "- L-Wrapper\n")
    .replace("### L8:L-DesktopActions", `### L-Wrapper Wrapper

- stack

#### Items

- L-DesktopActions

### L-Other Other

- stack
- visible when: idle

#### Items

- L-DesktopActions

### L8:L-DesktopActions`)
    .replace("### 7:E-SignInButton Button", "### 7:E-SignInButton Button\n\n- disabled when: input is empty");
  const table = comparison(source).split("<h4>desktop</h4>")[1];
  assert.match(table, /L-LoginForm → L-Wrapper → [^"]*L-DesktopActions">disabled · [^<]*E-SignInButton \[not evaluated in preview\]/);
  assert.match(table, /L-Other → [^"]*L-DesktopActions">[^<]*E-SignInButton/);
  assert.match(table, /L-Other → [^"]*L-DesktopActions">—</);
  assert.doesNotMatch(table, /L-Other → [^"]*L-DesktopActions">disabled/);
});
