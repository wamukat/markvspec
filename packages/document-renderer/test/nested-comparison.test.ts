import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";
import { buildViewportStateScreenReadModels, composeMarkVSpecTemplate, messagesForLocale, parseMarkVSpec } from "@markvspec/core";
import { renderStateComparison } from "../src/index.js";

const login = readFileSync("../../examples/04-real-world-screens/login-basic.vspec.md", "utf8");

// The standalone helper remains available to callers outside ordinary documents.
function renderComparison(result: ReturnType<typeof parseMarkVSpec>) {
  const messages = messagesForLocale("en");
  const views = buildViewportStateScreenReadModels(result, result, undefined, {
    label: key => key === "default" ? messages.default : messages.viewport
  });
  return renderStateComparison(result, views, messages, value => value);
}

function comparison(source: string) {
  return renderComparison(parseMarkVSpec(source));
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

test("comparison retains menu item conditions, enabled layouts and mapped partial states", () => {
  const menu = readFileSync(resolve("../../examples/04-real-world-screens/action-menu.vspec.md"), "utf8");
  const index = comparison;
  assert.match(index(menu), /E-RowActions open Disable disabled/);
  assert.match(index(menu.replace("- stack", "- stack\n- enabled when: menu-open")), /disabled .*E-RowActions.*enabled .*E-RowActions/);
  const profile = readFileSync(resolve("../../examples/05-reuse/profile-page-with-template.vspec.md"), "utf8");
  const shell = readFileSync(resolve("../../examples/05-reuse/template-shell.vspec.md"), "utf8");
  const page = composeMarkVSpecTemplate(parseMarkVSpec(shell), parseMarkVSpec(profile));
  assert.match(renderComparison(page),
    /L-ProfileSummaryHost.*PRT-PROFILE-SUMMARY → loaded/);
});
