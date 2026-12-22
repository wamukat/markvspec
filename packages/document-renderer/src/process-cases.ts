import type { MarkVSpecParseResult, RendererMessages } from "@markvspec/core/browser";
import { displayElementDefinition } from "./display-element-definition.js";

type Step = MarkVSpecParseResult["actions"][number]["processSteps"][number];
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
  state: (state: string) => string;
  navigate: (target: string) => string;
  sideEffects?: (effects: string[]) => string;
  contentSource?: (detail: Step["details"][number]) => string;
  paperParent?: string;
}

export function renderProcessCases(
  doc: MarkVSpecParseResult,
  step: Step,
  messages: RendererMessages,
  view: CasePresenter
): string {
  const { text } = view;
  const context = view.paperParent
    ? ` <code class="process-case-context">${text(view.paperParent)} · ${text(step.marker || step.name)}</code>` : "";
  return step.outcomes.map((outcome: Outcome) => {
    const rows: string[] = [];
    const row = (label: string, value: string) => {
      const style = label === messages.processDescription ? ' class="process-description"' : "";
      rows.push(`<tr${style}><th scope="row">${text(label)}</th> <td>${value}</td></tr>`);
    };
    if (outcome.response) row(messages.responseCondition, text(outcome.response.definition));
    if (outcome.description) row(messages.processDescription, text(outcome.description));
    if (outcome.request) row(messages.processRequest, text(outcome.request.method + " " + outcome.request.path));
    for (const rule of outcome.businessRules) row(messages.businessRule, view.reference(rule));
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
    return `<table class="process-case"><colgroup><col><col></colgroup><thead><tr><th colspan="2">${text(messages.case)} <strong>${view.result(outcome.result)}</strong>${context}</th></tr></thead><tbody>${rows.join("")}</tbody></table>`;
  }).join("");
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
  const table = `<table class="process-params" data-owner="${owner}"><colgroup><col><col></colgroup><thead><tr><th colspan="2">${text(messages.parameters)}</th></tr></thead><tbody>${rows.join("")}</tbody></table>`;
  return { step: { ...step, details }, table };
}
