import { receiptDom } from "./receipt-dom.js";

// The action event inferred for the preview is not an explicit DSL declaration.
const triggers: Record<string, string[][]> = {
  "form-submit-flow": [["A-SubmitRequest", "E-SubmitButton", "F-SubmitRequest"]],
  "single-field-validation": [["A-CheckFields", "E-CheckButton", "F-ValidationFields"]],
  "login-basic": [["A-SubmitLogin", "E-SignInButton", "F-LoginForm"], ["A-ForgotPassword", "E-ForgotPasswordLink"]],
  "profile-edit-rich": [
    ["A-RequestDiscardDialog", "E-DiscardButton"],
    ["A-CloseDiscardDialog", "E-CancelDiscardButton"],
    ["A-ConfirmDiscard", "E-ConfirmDiscardButton"]
  ]
};

type Branch = [action: string, step: string, branch: string, condition: string, ...effects: string[]];
const branches: Record<string, Branch[]> = {
  "form-submit-flow": [
    ["A-SubmitRequest", "P1", "invalid", "invalid", "Stop", "E-EmailInput.error", "V-SubmitRequest.messages"],
    ["A-SubmitRequest", "P1", "valid", "valid", "Continue"],
    ["A-SubmitRequest", "P2", "sent", "sent", "submitting"],
    ["A-SubmitRequest", "P2", "send-failed", "send-failed", "idle", "L-MessageArea", "E-SubmitError"],
    ["A-HandleSubmitResponse", "P1", "success", "201 created", "SCR-THANK-YOU"],
    ["A-HandleSubmitResponse", "P1", "failure", "4xx except 409, or 5xx", "idle", "L-MessageArea", "E-SubmitError"],
    ["A-HandleSubmitResponse", "P1", "business-rule-violation", "409 duplicate email", "idle", "ERR-EMAIL-ALREADY-REGISTERED",
      "E-EmailInput.error", "R-EmailMustBeUnique.messages", "This email address is already registered."]
  ],
  "login-basic": [
    ["A-SubmitLogin", "P1", "invalid", "invalid", "Stop", "E-ValidationMessage"],
    ["A-SubmitLogin", "P1", "valid", "valid", "Continue"],
    ["A-SubmitLogin", "P2", "sent", "sent", "authenticating"],
    ["A-SubmitLogin", "P2", "send-failed", "send-failed", "idle", "E-RequestErrorBanner"],
    ["A-HandleLoginResponse", "P1", "success", "200 authenticated", "SCR-HOME"],
    ["A-HandleLoginResponse", "P1", "failure", "401 invalid credentials", "idle", "E-AuthErrorBanner"],
    ["A-HandleLoginResponse", "P1", "unavailable", "5xx or timeout", "idle", "E-ServiceErrorBanner"],
    ["A-ForgotPassword", "P1", "Direct effects", "Direct effects", "SCR-PASSWORD-RESET"]
  ],
  "single-field-validation": [
    ["A-CheckFields", "P1", "invalid", "invalid", "Stop", "L-MessageArea", "E-ValidationMessage"],
    ["A-CheckFields", "P1", "valid", "valid", "idle"]
  ],
  "profile-edit-rich": [
    ["A-RequestDiscardDialog", "P1", "done", "done", "Stop", "E-DiscardDialog"],
    ["A-CloseDiscardDialog", "P1", "Direct effects", "Direct effects", "idle"],
    ["A-ConfirmDiscard", "P1", "Direct effects", "Direct effects", "idle"]
  ]
};

export function actionIssues(name: string, html: string): string[] {
  if (!Object.hasOwn(triggers, name)) throw new Error("Unknown receipt fixture: " + name);
  const $ = receiptDom(html);
  const problems: string[] = [];
  const ids = new Set<string>();
  for (const node of $("[id]")) {
    const id = $(node).attr("id")!;
    if (ids.has(id)) problems.push("duplicate #" + id);
    ids.add(id);
  }
  for (const node of $('a[href^="#"]')) {
    const id = $(node).attr("href")!.slice(1);
    if (!ids.has(id)) problems.push("broken #" + id);
  }
  $("main > table").first().find("br").replaceWith(" ");
  const rows = $("main > table").first().find("tbody tr").toArray().map(row =>
    $(row).children("td").toArray().map(cell => $(cell).text().replace(/\s+/g," ").trim()));
  for (const [action, control, form] of triggers[name]) {
    const section = $("main > h3").filter((_, el) => $(el).text().split(/\s/)[0].endsWith(":" + action));
    const detail = section.nextUntil("h2,h3").filter("table").find("tbody tr");
    const events = detail.filter((_, row) => $(row).find('td[data-label="Trigger"] a').first().text() === control);
    if (events.length !== 1 || events.find('td[data-label="Explicit event"]').text().trim() !== "Unspecified" ||
        events.find('td[data-label="Preview"]').text().trim() !== "click") {
      problems.push(action + " trigger " + control + ".click (preview only)");
    }
    if (!rows.some(([origin]) => origin?.includes(action) && origin.includes(control) &&
        origin.includes("preview click") && (!form || origin.includes(form + ".submit")))) {
      problems.push(action + " outcome trigger or form");
    }
    const params = action === "A-SubmitRequest" ? [["email","E-EmailInput"],["plan","E-PlanSelect"]] :
      action === "A-SubmitLogin" ? [["email","E-EmailInput"],["password","E-PasswordInput"],["rememberMe","E-RememberMe"]] : [];
    for (const [key, value] of params) {
      if (!detail.toArray().some(r => $(r).children().first().text() === "Parameters / " + key &&
        $(r).children().eq(1).text().split(" · ")[0] === value + ".value")) problems.push(action + " parameter " + key);
    }
  }
  for (const [action, step, branch, condition, ...effects] of branches[name]) {
    const matches = rows.filter(([origin, process, event]) =>
      origin?.includes(action) && process?.startsWith(step + " ") && event?.split(" · ")[0] === branch);
    const expectedCase = branch === condition ? branch : branch + " · " + condition;
    if (matches.length !== 1 || matches[0][2].replace(/ · L\d+$/, "").toLowerCase() !== expectedCase.toLowerCase() ||
        !effects.every(value => matches[0][3]?.split(/\s+/).includes(value) || (value.includes(" ") && matches[0][3]?.includes(value)))) problems.push([action,step,branch].join("."));
  }
  if (name === "form-submit-flow" || name === "login-basic") {
    const sender = triggers[name][0][0];
    const ref = sender + ".P2.response";
    const link = $("a").filter((_, node) => $(node).text().trim() === ref);
    const step = $("main > h4").filter((_, h) => "#" + $(h).attr("id") === link.attr("href"));
    if (link.length !== 1 || !step.text().startsWith("P2 ") ||
        !step.prevAll("h3").first().text().split(" ")[0].endsWith(":" + sender)) {
      problems.push(ref + " wrong sender");
    }
  }
  if (name === "form-submit-flow") {
    for (const [example, marker, owner, text] of [
      ["idle-duplicate-email", "R1", "R-EmailMustBeUnique", "This email address is already registered."],
      ["idle-validation-error", "V1", "V-SubmitRequest", "Email is required before submitting the subscription request."]
    ]) {
      const figure = $("main > h3").filter((_, el) => $(el).text().endsWith("Example " + example))
        .nextUntil("h2,h3").filter("figure");
      const label = figure.find(".mm-field-error-message .mm-marker-message");
      if (label.length !== 1 || label.text().trim() !== marker || label.attr("data-mm-display-source") !== owner ||
          !label.parent().text().includes(text)) problems.push(example + " message " + marker);
    }
  }
  return problems;
}
