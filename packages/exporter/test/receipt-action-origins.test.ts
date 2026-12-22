import assert from "node:assert/strict";
import { resolve } from "node:path";
import test from "node:test";
import { renderPdfSource, renderStandaloneHtmlForFile } from "../src/index.js";
import { receiptDom } from "./receipt-dom.js";

const examples = {
  "03-actions/form-submit-flow": [
    ["A-SubmitRequest", "Submit", "E-SubmitButton.click", "idle", "F-SubmitRequest.submit", "Submit request"],
    ["A-HandleSubmitResponse", "", "A-SubmitRequest.P2.response", "submitting"]
  ],
  "03-actions/single-field-validation": [
    ["A-CheckFields", "Check fields", "E-CheckButton.click", "idle", "F-ValidationFields.submit", "Validation fields"]
  ],
  "04-real-world-screens/login-basic": [
    ["A-SubmitLogin", "Sign in", "E-SignInButton.click", "idle", "F-LoginForm.submit", "Login form"],
    ["A-HandleLoginResponse", "", "A-SubmitLogin.P2.response", "authenticating"],
    ["A-ForgotPassword", "Forgot password?", "E-ForgotPasswordLink.click", "idle"]
  ],
  "04-real-world-screens/profile-edit-rich": [
    ["A-RequestDiscardDialog", "Discard", "E-DiscardButton.click", "idle"],
    ["A-CloseDiscardDialog", "Keep editing", "E-CancelDiscardButton.click", "idle"],
    ["A-ConfirmDiscard", "Discard", "E-ConfirmDiscardButton.click", "idle"]
  ]
} as const;

for (const [path, actions] of Object.entries(examples)) {
  test("ordinary action details retain distinct entry paths: " + path, () => {
    const file = resolve("../../examples", path + ".vspec.md");
    for (const pdf of [false, true]) {
      const { html } = pdf ? renderPdfSource(file) : renderStandaloneHtmlForFile(file);
      const $ = receiptDom(html);
      const cards = $("article.action-detail");
      assert.equal(cards.length, actions.length);
      for (const [id, name, event, state, form, formName] of actions) {
        const card = cards.filter((_, node) => $(node).find("h3").text().split(/\s+/).includes(id));
        assert.equal(card.length, 1, id);
        const row = (key: string) => card.find("dt").filter((_, dt) => $(dt).text() === key).next("dd");
        const trigger = row("Trigger").clone();
        assert.equal(trigger.find(".mm-marker").length, pdf && name ? 1 : 0, id);
        trigger.find(".mm-marker").remove();
        assert.equal(trigger.text().trim(), event, id);
        assert.equal(row("Element label").length, name ? 1 : 0, id);
        assert.equal(row("Element label").text(), name, id);
        assert.equal(row("Start state").text(), state);
        const submit = row("Form submission");
        assert.equal(submit.length, form ? 1 : 0, id);
        assert.equal(row("Form name").length, form ? 1 : 0, id);
        if (form) {
          assert.equal(submit.text(), form, id);
          assert.equal(row("Form name").text(), formName, id);
          assert.equal(card.find(".process-card-header").toArray().filter(node =>
            $(node).text().includes(id)).length, pdf ? (id === "A-CheckFields" ? 1 : 2) : 0);
        }
      }
    }
  });
}
