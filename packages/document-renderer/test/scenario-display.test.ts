import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";
import { parseMarkVSpec } from "@markvspec/core";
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
