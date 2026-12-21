import { receiptDom } from "./receipt-dom.js";

type Fields = Record<string, string | string[]>;
const duplicate = "This email address is already registered.";
const login = "Enter both email and password.";

// Keys are paths inside a single definition. Keep repeated properties together so
// an extra input or an error copied from a different constraint cannot pass.
const contracts: Record<string, Record<string, Fields>> = {
  "form-submit-flow": {
    "E-EmailInput": { required: "true" },
    "E-PlanSelect": { "initial value": "Standard", options: ["Standard", "Pro", "Enterprise"] },
    "F-SubmitRequest": { fields: "E-EmailInput, E-PlanSelect" },
    "V-SubmitRequest": {
      target: "E-EmailInput",
      "constraints › required": "—",
      "required › message": "Email is required before submitting the subscription request."
    },
    "R-EmailMustBeUnique": { messages: duplicate },
    "ERR-EMAIL-ALREADY-REGISTERED": {
      "business rule": "R-EmailMustBeUnique", target: "E-EmailInput.error", message: duplicate, display: "inline"
    },
    "E-SubmitError": { text: "Request could not be submitted." }
  },
  "single-field-validation": {
    "E-UsernameInput": {
      "input rule › min length": "3", "input rule › max length": "40", "input rule › pattern": "[a-z0-9-]+"
    },
    "E-EmailInput": { type: "email", "input rule › type": "email" },
    "E-AgeInput": { min: "13", max: "120", step: "1", "initial value": "18" },
    "F-ValidationFields": { fields: ["E-UsernameInput", "E-EmailInput", "E-AgeInput"] },
    "V-UsernameRules": {
      target: "E-UsernameInput",
      "constraints › required": "—",
      "required › message": "Username is required.",
      "constraints › length": "element",
      "length › message": "Username must be 3 to 40 lowercase letters, numbers, or hyphens.",
      "constraints › pattern": "—",
      "pattern › message": "Username can contain lowercase letters, numbers, and hyphens."
    },
    "V-EmailRules": {
      target: "E-EmailInput",
      "constraints › required": "—",
      "required › message": "Email is required.",
      "constraints › email": "—",
      "email › message": "Enter a valid email address."
    },
    "V-AgeRange": {
      target: "E-AgeInput",
      "constraints › range": "element",
      "range › when": "E-AgeInput.value is present",
      "range › message": "Age must be between 13 and 120."
    },
    "E-ValidationMessage": { text: "Fix the highlighted fields." }
  },
  "login-basic": {
    "E-EmailInput": { required: "true" },
    "E-PasswordInput": { required: "true", type: "password" },
    "F-LoginForm": { fields: ["E-EmailInput", "E-PasswordInput", "E-RememberMe"] },
    "V-LoginForm": {
      target: "F-LoginForm", inputs: ["E-EmailInput", "E-PasswordInput"],
      check: "email and password are both present", message: login
    },
    "E-ValidationMessage": { text: login },
    "E-AuthErrorBanner": { text: "The email address or password is incorrect." },
    "E-RequestErrorBanner": { text: "The login request could not be sent." },
    "E-ServiceErrorBanner": { text: "Sign-in is temporarily unavailable. Please try again." }
  },
  "profile-edit-rich": {
    "E-AvatarUpload": { accept: "image/png,image/jpeg", hint: "PNG or JPEG, up to 2 MB." },
    "E-EvidenceFile": { accept: "application/pdf,image/png,image/jpeg", "•": "multiple" },
    "E-StartDate": { min: "2026-05-01", max: "2027-12-31", "initial value": "2026-06-01" },
    "E-RequestedDate": { min: "2026-05-15", max: "2026-12-31", "initial value": "2026-06-15" },
    "E-ReminderTime": { min: "09:00", max: "18:00", "initial value": "09:30" },
    "E-Headcount": { min: "1", max: "20", step: "1", "initial value": "4" },
    "E-InterestsSelect": {
      options: ["Accessibility", "Analytics", "Automation", "Customer support"],
      "initial value": "Accessibility, Analytics"
    },
    "E-NotificationChannels": { options: ["Email", "In-app", "SMS"], "initial value": "Email, In-app" },
    "E-VisibilityRadio": { options: ["Private", "Team", "Public"], "initial value": "Team" },
    "E-EmailSwitch": { "initial value": "true" }
  }
};

const normalize = (text: string) => text.trim().replace(/\s+/gu, " ");

export function contractIssues(name: string, html: string): string[] {
  const expected = contracts[name];
  if (!expected) return [`Unknown example ${name}`];
  const $ = receiptDom(html);
  const issues: string[] = [];
  const seen = new Set<string>();
  for (const table of $("main > table")) {
    const heading = $(table).prevAll("h2,h3,h4,h5,h6").first().text();
    const id = normalize(heading).split(" ")[0]?.split(":").at(-1);
    if (!id || !Object.hasOwn(expected, id)) continue;
    if (seen.has(id)) issues.push(`${id} duplicate definition`);
    seen.add(id);
    const actual = new Map<string, string[]>();
    for (const row of $(table).find("tbody tr")) {
      const cells = $(row).children("td");
      const key = normalize(cells.eq(0).text());
      const value = normalize(cells.eq(1).text());
      // A list has a heading row followed by one row per item.
      if (value === "—" && ["options", "fields", "inputs", "messages"].includes(key)) continue;
      actual.set(key, [...(actual.get(key) ?? []), value]);
    }
    for (const [key, value] of Object.entries(expected[id]!)) {
      const values = Array.isArray(value) ? value : [value];
      const found = actual.get(key) ?? [];
      if (found.length !== values.length || values.some((item, index) => item !== found[index])) {
        issues.push(`${id} ${key}: expected ${JSON.stringify(values)}, got ${JSON.stringify(found)}`);
      }
    }
  }
  for (const id of Object.keys(expected)) if (!seen.has(id)) issues.push(`${id} missing definition`);
  return issues;
}
