import { buildBusinessRuleTrace, businessRuleForCheck, businessRuleMarker, businessRuleMessages } from "@markvspec/core/browser";
import type { BusinessRuleTrace, MarkVSpecParseResult, RendererMessages } from "@markvspec/core/browser";
import { escapeHtml, renderTable } from "./index.js";

type Document = MarkVSpecParseResult;
type Rule = Document["rules"][number];
type Action = Document["actions"][number];
type Step = Action["processSteps"][number];
type Check = NonNullable<Step["checks"]>[number];
type Label = (key: keyof RendererMessages) => string;

interface TracePresenter {
  label: Label;
  insideRule?: boolean;
  rule: (rule: Rule) => string;
  ruleSource: (rule: Rule, line: number) => string;
  action: (action: Action, label: string) => string;
  step: (action: Action, step: Step, label: string) => string;
  actionSource: (action: Action, line: number) => string;
  table: (headers: string[], rows: string[][], widths: number[]) => string;
}

export function ruleTraceAnchor(rule: Rule): string {
  return ["business-rule", rule.documentRole, rule.id, rule.location.line].join("-");
}

export function actionRuleSourceAnchor(action: Action, line: number): string {
  return ["action-rule", action.documentRole, action.id, action.location.line, line].join("-");
}

export function ruleTraceLabel(rule: Rule): string {
  return [businessRuleMarker(rule), rule.name].filter(Boolean).join(" ");
}

export function actionRuleReference(result: Document, action: Action, id: string): string {
  const rule = businessRuleForCheck(result, action, id);
  return rule ? anchorLink(ruleTraceAnchor(rule), id) : escapeHtml(id);
}

function anchorLink(anchor: string, label: string): string {
  return `<a href="#${escapeHtml(anchor)}">${escapeHtml(label)}</a>`;
}

export function renderDocumentBusinessRuleTraces(result: Document, label: Label): string {
  const traces = buildBusinessRuleTrace(result);
  return result.rules.map(rule => renderBusinessRuleTrace(rule, traces.get(rule), {
    label,
    rule: target => anchorLink(ruleTraceAnchor(target), ruleTraceLabel(target)),
    ruleSource: (rule, line) => {
      const documentId = rule.documentRole === "template" ? result.screen.template : result.screen.id;
      return escapeHtml(documentId ? `${documentId} · L${line}` : `L${line}`);
    },
    action: (_, name) => escapeHtml(name),
    step: (_, __, name) => escapeHtml(name),
    actionSource: (action, line) => anchorLink(actionRuleSourceAnchor(action, line), `L${line}`),
    table: (headers, rows) => renderTable(headers, rows)
  })).join("");
}

export function renderBusinessRuleTrace(rule: Rule, trace: BusinessRuleTrace | undefined, view: TracePresenter): string {
  if (!trace) return "";
  const { label, table } = view;
  const heading = view.insideRule ? "h5" : "h4";
  const title = view.insideRule ? "" : `<h3>${view.rule(rule)}</h3>`;
  const order = trace.firstViolation.length ? `<div class="business-rule-order"><${heading}>${escapeHtml(label("businessRuleOrder"))}</${heading}>
    <p>${escapeHtml(label("businessRuleOrderNote"))}</p>
    ${table((["businessRuleOrdinal", "businessRule", "businessRuleViolationCondition", "businessRuleDefinedMessages", "line"] as const).map(label),
      trace.firstViolation.map(({ reference, ordinal, rule: child }) => [
        String(ordinal), child ? view.rule(child) : escapeHtml(reference.id),
        child ? condition(child) : "",
        child ? messages(child, label) : "",
        view.ruleSource(rule, reference.line)
      ]), [9, 22, 42, 17, 10])}</div>` : "";
  const candidateNotes = trace.candidateOf.map(({ parent, ordinal }) => `<p>${escapeHtml(label("businessRuleCandidateNote"))
    .replace("{order}", () => String(ordinal)).replace("{rule}", () => view.rule(parent))}</p>`).join("");
  const applicationRows: string[][] = [];
  const branchRows: string[][] = [];
  for (const { action, step, outcome, check, candidate, branches } of trace.applications) {
    const via = candidate ? `<div>${view.rule(candidate.parent)} · ${candidate.ordinal}</div>` : "";
    applicationRows.push([
      escapeHtml(label(candidate ? "businessRuleCandidate" : "businessRuleDirectCheck")) + via,
      ...actionLocation(view, action, step, outcome, check.line),
      renderCheckExplanation(check, label)
    ]);
    for (const branch of branches) {
      branchRows.push([
        escapeHtml(label("businessRuleViolationBranch")) + via,
        ...actionLocation(view, branch.action, branch.step, branch.outcome, branch.reference.line),
        escapeHtml(branch.outcome.description ?? "")
      ]);
    }
  }
  const applications = applicationRows.length ? `<p>${escapeHtml(label("businessRuleReferencesNote"))}</p>
    ${table((["businessRuleRelation", "action", "process", "case", "line", "processDescription"] as const).map(label),
      [...applicationRows, ...branchRows], [17, 13, 13, 10, 7, 40])}` : "";
  const references = candidateNotes || applications
    ? `<div class="business-rule-references"><${heading}>${escapeHtml(label("businessRuleReferences"))}</${heading}>${candidateNotes}${applications}</div>` : "";
  return order || references ? `<section class="business-rule-trace">${title}${order}${references}</section>` : "";
}

function actionLocation(view: TracePresenter, action: Action, step: Step, outcome: Step["outcomes"][number] | undefined, line: number): string[] {
  return [
    view.action(action, [action.properties.marker || action.id, action.name].filter(Boolean).join(" ")),
    view.step(action, step, [step.marker, step.name].filter(Boolean).join(" ")),
    escapeHtml(outcome?.result ?? view.label("businessRuleStepDirect")),
    view.actionSource(action, line)
  ];
}

function condition(rule: Rule): string {
  const condition = rule.properties.when;
  return Array.isArray(condition) ? condition.map(escapeHtml).join("<br>") : escapeHtml(condition ?? "");
}

function messages(rule: Rule, label: Label): string {
  const values = businessRuleMessages(rule);
  if (values.length === 0) return escapeHtml(label("businessRuleNoMessage"));
  if (values.length === 1) return escapeHtml(values[0]);
  return `<ul class="spec-list">${values.map(value => `<li>${escapeHtml(value)}</li>`).join("")}</ul>`;
}

export function renderCheckExplanation(check: Check, label: Label): string {
  const values = [
    ["businessRuleCheckWhen", check.when],
    ["businessRuleCheckPassed", check.passed],
    ["businessRuleCheckViolation", check.violation]
  ] as const;
  return values.filter(([, value]) => value).map(([key, value]) =>
    `<div><strong>${escapeHtml(label(key))}</strong> ${escapeHtml(value ?? "")}</div>`).join("");
}
