import type { MarkVSpecParseResult, RendererMessages } from "@markvspec/core/browser";
import { actionRuleReference, actionRuleSourceAnchor, renderCheckExplanation } from "./business-rule-trace.js";
import { displayElementDefinition } from "./display-element-definition.js";

type Step = MarkVSpecParseResult["actions"][number]["processSteps"][number];
type Action = MarkVSpecParseResult["actions"][number];
type Outcome = Step["outcomes"][number];

// The two document presenters use different references. Keep the branch boundary,
// field order and labels identical while preserving each presenter's links.
interface CasePresenter {
  text: (value: string) => string;
  result: (value: string) => string;
  reference: (id: string) => string;
  displayTarget: (target: string) => string;
  message: (message: string) => string;
  param: (value: string) => string;
  rowMatch?: (effect: NonNullable<Outcome["display"]>) => string;
  state: (state: string) => string;
  navigate: (target: string) => string;
  sideEffects?: (effects: string[]) => string;
  contentSource?: (detail: Step["details"][number]) => string;
  paperParent?: string;
  group: CaseGroup;
}

type CaseGroup = { action?: Action; anchor: string; heading: string; owner: string; detailStep: Step };

export function processAnchor(action: string, marker: string): string {
  return "process-" + encodeURIComponent(action) + "-" + encodeURIComponent(marker);
}

// Only fold an unambiguous, resolved receiver. Keep mixed and multiple
// receives in their original order without implying a join condition.
export function caseGroup(
  doc: MarkVSpecParseResult, step: Step, messages: RendererMessages,
  text: (value: string) => string, format: "preview" | "static" | "print",
  sourceAttributes?: (id: string) => string
): CaseGroup {
  const action = doc.actions.find(a => a.processSteps.includes(step));
  const owner = [action?.properties.marker || action?.id, step.marker || step.name].filter(Boolean).join(".");
  const anchor = action && step.marker ? ` id="${text(processAnchor(action.id, step.marker))}"` : "";
  const fallback = { action, anchor, heading: text(messages.branchCases).replace("{source}", () => text(step.name)), owner, detailStep: step };
  if (!step.outcomes.length) return fallback;
  const receive = step.receives[0];
  if (!receive) {
    const dispatch = step.details.some(d => d.key === "server" || d.key.startsWith("request.")) &&
      step.outcomes.every(o => ["sent", "send-failed"].includes(o.result) && !o.response);
    return dispatch ? { ...fallback, heading: text(messages.branchDispatch) } : fallback;
  }
  if (step.receives.length !== 1 || receive.sendWhen || receive.scope) return fallback;
  const value = receive.value;
  const source = doc.actions.find(a => a.processSteps.some(p => p.marker && value === a.id + "." + p.marker + ".response"));
  const origin = source?.processSteps.find(p => p.marker && value === source.id + "." + p.marker + ".response");
  const validation = doc.validations.find(v => value === v.id + ".result");
  const sourceLabel = (marker: string, name?: string) =>
    `<b>${text(marker)}</b>` + (name ? text(messages.branchName).replace("{name}", () => text(name)) : "");
  let label: string;
  let pattern: string;
  let href = "";
  if (receive.key === "response" && source && origin?.marker) {
    label = sourceLabel((source.properties.marker || source.id) + "." + origin.marker, origin.name);
    pattern = messages.branchResponse;
    href = "#" + processAnchor(source.id, origin.marker);
  } else if (receive.key === "validation" && validation) {
    label = sourceLabel(String(validation.properties.marker || validation.id), validation.name);
    pattern = messages.branchValidation;
  } else return fallback;
  // Keep the received property visible even when a marker replaces the source ID.
  label += `<span class="receive-property">${text(value.slice(value.lastIndexOf(".")))}</span>`;
  const attributes = source && href ? sourceAttributes?.(source.id) ?? "" : "";
  const name = href ? `<a href="${text(href)}" title="${text(value)}"${attributes}>${label}</a>`
    : `<span title="${text(value)}">${label}</span>`;
  const received = text(pattern).replace("{source}", () => name);
  let heading = `<span class="receive-label">${text(messages.processReceive)}</span> <span class="receive-value">${received}</span>`;
  if (format !== "preview") {
    const ref = source ? `<a href="#action-detail-${text(encodeURIComponent(source.id))}">${text(value)}</a>` : text(value);
    heading += ` <code class="branch-source">${text(receive.key)}: ${ref}</code>`;
  }
  return { action, anchor, heading, owner, detailStep: { ...step, receives: [] } };
}

export function renderProcessCases(
  doc: MarkVSpecParseResult,
  step: Step,
  messages: RendererMessages,
  view: CasePresenter
): string {
  if (!step.outcomes.length) return "";
  const { text, group } = view;
  const context = view.paperParent
    ? ` <code class="process-case-context">${text(view.paperParent)} · ${text(step.marker || step.name)}</code>` : ` <code class="process-case-context">${text(group.owner)}</code>`;
  const cases = step.outcomes.map((outcome: Outcome) => {
    const rows: string[] = [];
    const row = (label: string, value: string) => {
      const style = label === messages.processDescription ? ' class="process-description"' : "";
      rows.push(`<tr${style}><th scope="row">${text(label)}</th> <td>${value}</td></tr>`);
    };
    const predicate = outcome.response
      ? `<span class="case-predicate"><span class="case-label">${text(messages.responseCondition)}</span> <span class="case-condition">${text(outcome.response.definition)}</span></span> `
      : "";
    if (outcome.description) row(messages.processDescription, text(outcome.description));
    if (outcome.request) row(messages.processRequest, text(outcome.request.method + " " + outcome.request.path));
    for (const rule of outcome.businessRules) row(messages.businessRule, view.reference(rule));
    for (const check of outcome.checks ?? []) row(messages.businessRuleDirectCheck, checkContent(doc, group, check, messages, text));
    for (const reference of outcome.includesViolations ?? []) row(messages.businessRuleIncludesViolation, ruleReference(doc, group, reference, text));
    for (const code of outcome.errorCodes) row(messages.errorCodes, view.reference(code));
    for (const param of outcome.routeParams) row(messages.routeParameters, text(param.name) + ": " + view.param(param.source));
    if (outcome.to) {
      if (outcome.propertyLocations.navigate) row(messages.processNavigateTo, view.navigate(outcome.to));
      else row(messages.processSetState, view.state(outcome.to));
    }
    const display = outcome.display;
    if (display) {
      if (display.target) row(messages.displayLocation, view.displayTarget(display.target));
      if (display.element) {
        const type = doc.elements.find(e => e.id === display.element)?.type;
        const overlay = type === "Dialog" ? messages.processModalOverlay : type === "Toast" ? messages.processToastOverlay : "";
        if (!display.target && overlay) row(messages.displayLocation, text(overlay));
        row(messages.processElement, view.reference(display.element) + text(displayElementDefinition(doc, display.element)));
      }
      if (display.message) row(messages.processMessage, view.message(display.message));
      const match = view.rowMatch?.(display);
      if (match) row(messages.displayMatchBy, match);
      if (display.partial) row(messages.partial, view.reference(display.partial));
      if (display.content) row(messages.processContent, text(display.content));
      for (const detail of display.contentSource) {
        row(messages.processContent, view.contentSource?.(detail) ?? text(detail.key + ": " + detail.value));
      }
    }
    if (outcome.target) row(messages.processUpdate, view.reference(outcome.target));
    if (outcome.mode) row(messages.processMode, text(outcome.mode));
    if (outcome.fragment) row(messages.processFragment, text(outcome.fragment));
    if (outcome.content) row(messages.processContent, text(outcome.content));
    const effects = view.sideEffects?.(outcome.sideEffects);
    if (effects) row(messages.sideEffects, effects);
    if (outcome.flow) {
      const instruction = outcome.flow === "stop" ? messages.processStop : messages.processContinue;
      rows.push(`<tr><td class="process-instruction" colspan="2">${text(instruction)}</td></tr>`);
    }
    // Chromium repeats the header when a single branch spans multiple pages.
    return `<div class="case-branch"><table class="process-case"><colgroup><col><col></colgroup><thead><tr><th colspan="2"><div class="case-line">${predicate}<span><span class="case-label">${text(messages.case)}</span> <strong>${view.result(outcome.result)}</strong></span>${context}</div></th></tr></thead><tbody>${rows.join("")}</tbody></table></div>`;
  }).join("");
  return `<div class="case-group"><div class="branch-title">${group.heading}</div>${cases}</div>`;
}

export function renderDirectProcessChecks(doc: MarkVSpecParseResult, group: CaseGroup, messages: RendererMessages, text: CasePresenter["text"]): string {
  const checks = group.detailStep.checks ?? [];
  if (!checks.length) return "";
  return `<ul class="spec-list">${checks.map(check =>
    `<li><strong>${text(messages.businessRuleDirectCheck)}</strong> ${checkContent(doc, group, check, messages, text)}</li>`).join("")}</ul>`;
}

function checkContent(doc: MarkVSpecParseResult, group: CaseGroup, check: NonNullable<Step["checks"]>[number], messages: RendererMessages, text: CasePresenter["text"]): string {
  return ruleReference(doc, group, check, text) + renderCheckExplanation(check, key => messages[key]);
}

function ruleReference(doc: MarkVSpecParseResult, { action }: CaseGroup, reference: { id: string; line: number }, text: CasePresenter["text"]): string {
  const anchor = action ? ` id="${text(actionRuleSourceAnchor(action, reference.line))}"` : "";
  const rule = action ? actionRuleReference(doc, action, reference.id) : text(reference.id);
  return `<span${anchor}>${rule} <span class="process-card-meta">L${reference.line}</span></span>`;
}

// Preserve the existing nested rendering for conditional, repeated or mixed
// sources. Only a simple, single-owner parameter list can drop its key prefix.
export function processParameters(step: Step, messages: RendererMessages, text: CasePresenter["text"], source: CasePresenter["param"]) {
  const start = step.details.findIndex(d => /^(request|server)\.params\./.test(d.key));
  if (start < 1) return { step, table: "" };
  const owner = step.details[start].key.split(".")[0];
  const prefix = owner + ".params.";
  const details = step.details.slice(0, start);
  const params = step.details.slice(start);
  if (!details.every(d => d.key === owner || d.key.startsWith(owner + ".")) ||
    !params.every(d => d.key.startsWith(prefix) && /^[\p{L}\p{N}_-]+$/u.test(d.key.slice(prefix.length)))) {
    return { step, table: "" };
  }
  const rows = params.map(d => `<tr><th scope="row">${text(d.key.slice(prefix.length))}</th> <td>${source(d.value)}</td></tr>`);
  const table = `<table class="process-params"><colgroup><col><col></colgroup><thead><tr><th colspan="2">${text(messages.parameters)}</th></tr></thead><tbody>${rows.join("")}</tbody></table>`;
  return { step: { ...step, details }, table };
}
