import { receiptDom } from "./receipt-dom.js";

// Per-placement assertions complement the canonical definition checks. These
// fixtures are single documents, so figure numbers are local to this screen.
const views: Record<string, string[]> = {
  "single-field-validation": ["idle", "idle-validation-error"],
  "form-submit-flow": ["idle", "idle-validation-error", "idle-submit-error",
    "idle-submit-response-error", "idle-duplicate-email", "submitting"],
  "login-basic": ["idle", "idle-validation-error", "idle-request-error", "idle-auth-error",
    "idle-service-error", "authenticating"],
  "profile-edit-rich": ["idle", "idle-discard-dialog"]
};
const controls: Record<string, Record<string, string>> = {
  "single-field-validation": { "E-CheckButton": "Check fields", "E-AgeInput": "18" },
  "form-submit-flow": { "E-SubmitButton": "Submit", "E-PlanSelect": "Standard" },
  "login-basic": { "E-SignInButton": "Sign in" },
  "profile-edit-rich": {
    "E-SaveButton": "Save changes", "E-DiscardButton": "Discard",
    "E-Headcount": "4", "E-ReminderTime": "09:30", "E-StartDate": "2026-06-01", "E-RequestedDate": "2026-06-15"
  }
};

export function viewIssues(name: string, html: string): string[] {
  const $ = receiptDom(html);
  const issues: string[] = [];
  const diagrams = $("main > figure.drawing");
  const expected = new Set((name === "login-basic" ? ["mobile", "desktop"] : ["desktop"])
    .flatMap(layout => views[name].map(state => layout + " · " +
      (state.startsWith("idle-") ? "idle · Example " + state : state + " · Standard view"))));
  if (diagrams.length !== expected.size) issues.push("figure count");
  for (const link of $('a[href^="#"]')) {
    const text = $(link).text().trim();
    if (!/^Fig\. \d+\.\d+$/.test(text)) continue;
    const target = $(link).attr("href")!.slice(1);
    const heading = $("main > h3").filter((_, h) => $(h).attr("id") === target);
    if (!heading.text().startsWith(text + " ·")) issues.push(text + " wrong destination " + target);
  }
  // The same constraint can be right in Definitions but wrong beside the control.
  function placement(id: string, key: string, value: string) {
    const lines = $("main > table tbody tr").filter((_, row) =>
      $(row).children("td").first().find("a").first().text().split(" ").at(-1) === id)
      .find(".control-line").filter((_, line) => $(line).find("b").first().text() === key);
    if (!lines.length || lines.toArray().some(line => $(line).find("bdi").text() !== value)) {
      issues.push(id + " placement " + key);
    }
  }
  if (name === "profile-edit-rich") {
    placement("E-StartDate", "max", "2027-12-31");
    placement("E-Headcount", "max", "20");
  }
  if (name === "single-field-validation") placement("E-UsernameInput", "pattern", "[a-z0-9-]+");
  const index = $("main > table").first();
  const conditions = (control: string, state: string, layouts: string[]) => {
    const origin = index.find("tbody td:first-child").filter((_, c) => $(c).text().includes(control)).first();
    const lines = origin.clone();
    lines.find("br").replaceWith("\n");
    for (const layout of layouts) {
      const line = lines.text().split("\n").find(s => s.startsWith(layout + " "));
      if (!line?.includes("Disable when " + state + " [")) issues.push(control + " disabled in " + layout);
    }
  };
  if (name === "login-basic") {
    const progress = $("main > table tbody tr").filter((_, row) =>
      $(row).children().first().find("a").first().text().endsWith(" L-AuthProgress") &&
      $(row).children().eq(2).attr("data-label")?.startsWith("authenticating · Fig.") === true);
    if (progress.length !== 2 || progress.toArray().some(row =>
      $(row).children().eq(1).text() !== "Hidden" || $(row).children().eq(2).text() !== "Visible")) {
      issues.push("auth progress state comparison");
    }
    conditions("E-SignInButton", "authenticating", ["mobile","desktop"]);
    conditions("E-ForgotPasswordLink", "authenticating", ["desktop"]);
  }
  if (name === "form-submit-flow") conditions("E-SubmitButton", "submitting", ["desktop"]);
  if (name === "single-field-validation") {
    const evidence = $("tr").filter((_, tr) => $(tr).children().first().text() === "Receive / Validation" &&
      $(tr).text().includes("V-AgeRange.result"));
    if (evidence.length !== 1 || !evidence.text().includes("Apply constraint when E-AgeInput.value is present")) {
      issues.push("V-AgeRange applicability in process");
    }
  }
  diagrams.each((i, el) => {
    const fig = $(el);
    const heading = fig.prevAll("h3").first().text();
    const identity = heading.split(" · ").slice(2).join(" · ");
    if (!expected.delete(identity)) issues.push("unexpected or duplicate figure " + identity);
    const check = (id: string, value: string) => {
      const item = fig.find('[data-mm-id="' + id + '"]');
      const text = item.text().trim();
      if (item.length !== 1 || (item.is("button") ? text !== value : !text.includes(value))) {
        issues.push("figure " + (i+1) + " " + id + " expected " + value);
      }
    };
    for (const [id, value] of Object.entries(controls[name])) check(id, value);
    if (name === "profile-edit-rich") {
      const selected = fig.find('[data-mm-id="E-VisibilityRadio"] .field-option')
        .filter((_, option) => $(option).find(".field-check.on").length > 0).find("bdi");
      if (selected.length !== 1 || selected.text() !== "Team") issues.push("profile visibility selection");
      const dialog = fig.find('[data-mm-id="E-DiscardDialog"]');
      if (heading.includes("idle-discard-dialog")) {
        check("E-CancelDiscardButton", "Keep editing");
        check("E-ConfirmDiscardButton", "Discard");
        if (dialog.find(".mm-dialog-body").text().trim() !== "Unsaved profile changes will be lost.") {
          issues.push("discard dialog warning");
        }
      } else if (dialog.length) issues.push("unexpected discard dialog");
    }
    if (name === "login-basic" || name === "form-submit-flow") {
      const busy = heading.includes(" · authenticating ·") || heading.includes(" · submitting ·");
      const button = name === "login-basic" ? "E-SignInButton" : "E-SubmitButton";
      if (fig.find('[data-mm-id="' + button + '"]').is("[disabled]") !== busy) {
        issues.push("figure " + (i+1) + " " + button + " disabled");
      }
      if (name === "login-basic") {
        if (fig.find('[data-mm-id="E-AuthSpinner"]').length !== Number(busy)) issues.push("auth progress " + (i+1));
        if (heading.includes(" · desktop ·")) check("E-ForgotPasswordLink", "Forgot password?");
      }
    }
  });
  for (const key of expected) issues.push("missing figure " + key);
  return issues;
}
