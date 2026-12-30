import { classifyMarkVSpecProcessStep } from "./action-process-read-model.js";
import { parseProcessOutputReference } from "./action-process-validator.js";
import { createMarkVSpecDiagnostic } from "./diagnostic-messages.js";
import type {
  MarkVSpecAction,
  MarkVSpecActionOutcome,
  MarkVSpecDiagnostic,
  MarkVSpecParseResult,
  MarkVSpecProcessStep,
  MarkVSpecRule,
  MarkVSpecRuleCheck,
  MarkVSpecRuleSourceReference
} from "./types.js";

export interface BusinessRuleTraceCandidate {
  parent: MarkVSpecRule;
  reference: MarkVSpecRuleSourceReference;
  ordinal: number;
}

export interface BusinessRuleTraceBranch {
  action: MarkVSpecAction;
  step: MarkVSpecProcessStep;
  outcome: MarkVSpecActionOutcome;
  reference: MarkVSpecRuleSourceReference;
}

export interface BusinessRuleTraceApplication {
  action: MarkVSpecAction;
  step: MarkVSpecProcessStep;
  outcome?: MarkVSpecActionOutcome;
  check: MarkVSpecRuleCheck;
  candidate?: BusinessRuleTraceCandidate;
  branches: BusinessRuleTraceBranch[];
}

export interface BusinessRuleTrace {
  firstViolation: { reference: MarkVSpecRuleSourceReference; ordinal: number; rule?: MarkVSpecRule }[];
  candidateOf: BusinessRuleTraceCandidate[];
  applications: BusinessRuleTraceApplication[];
}

type TraceDocument = Pick<MarkVSpecParseResult, "actions" | "rules">;

/** Resolve a rule reference in the defining document of the action. */
export function businessRuleForCheck(
  result: Pick<MarkVSpecParseResult, "rules">,
  action: MarkVSpecAction,
  id: string
): MarkVSpecRule | undefined {
  const matches = result.rules.filter(rule => rule.id === id && rule.documentRole === action.documentRole);
  return matches.length === 1 ? matches[0] : undefined;
}

/** Static reverse links. A candidate or branch records what could happen. */
export function buildBusinessRuleTrace(result: TraceDocument): Map<MarkVSpecRule, BusinessRuleTrace> {
  const trace = new Map<MarkVSpecRule, BusinessRuleTrace>();
  collectBusinessRuleTrace(result, undefined, {
    rule(rule) {
      trace.set(rule, { firstViolation: [], candidateOf: [], applications: [] });
    },
    candidate(parent, reference, ordinal, rule) {
      trace.get(parent)?.firstViolation.push(rule ? { reference, ordinal, rule } : { reference, ordinal });
      if (rule) trace.get(rule)?.candidateOf.push({ parent, reference, ordinal });
    },
    application(rule, application) {
      trace.get(rule)?.applications.push(application);
    },
    branch(application, branch) {
      application.branches.push(branch);
    }
  });

  for (const rule of trace.keys()) {
    const entry = trace.get(rule);
    if (!entry) continue;
    for (const candidate of entry.candidateOf) {
      for (const application of trace.get(candidate.parent)?.applications ?? []) {
        // Only the parent is named in the sending and receiving occurrences.
        if (!application.candidate) entry.applications.push({ ...application, candidate });
      }
    }
    entry.applications.sort((left, right) => left.check.line - right.check.line);
  }
  return trace;
}

export function validateBusinessRuleTrace(result: TraceDocument, diagnostics: MarkVSpecDiagnostic[]): void {
  collectBusinessRuleTrace(result, diagnostics);
}

// Validation resolves the same links without building a reverse index for display.
interface TraceCollector {
  rule(rule: MarkVSpecRule): void;
  candidate(parent: MarkVSpecRule, reference: MarkVSpecRuleSourceReference, ordinal: number, rule?: MarkVSpecRule): void;
  application(rule: MarkVSpecRule, application: BusinessRuleTraceApplication): void;
  branch(application: BusinessRuleTraceApplication, branch: BusinessRuleTraceBranch): void;
}

function collectBusinessRuleTrace(
  result: TraceDocument,
  diagnostics?: MarkVSpecDiagnostic[],
  collector?: TraceCollector
): void {
  for (const role of ["template", undefined] as const) {
    const rules = result.rules.filter(rule => rule.documentRole === role);
    const actions = result.actions.filter(action => action.documentRole === role);
    collectLocalTrace(rules, actions, collector, diagnostics);
  }
}

function collectLocalTrace(
  rules: MarkVSpecRule[],
  actions: MarkVSpecAction[],
  collector: TraceCollector | undefined,
  diagnostics?: MarkVSpecDiagnostic[]
): void {
  const rulesById = new Map<string, MarkVSpecRule[]>();
  for (const rule of rules) {
    append(rulesById, rule.id, rule);
    collector?.rule(rule);
  }

  for (const parent of rules) {
    if (!parent.firstViolation) continue;
    if (!parent.firstViolation.length) {
      diagnostics?.push(createMarkVSpecDiagnostic(
        "error", "ruleCheck.emptyFirstViolation", { ruleId: parent.id },
        parent.propertyLocations["first violation"]?.[0]?.line ?? parent.location.line
      ));
    }

    const seen = new Set<string>();
    parent.firstViolation.forEach((reference, index) => {
      const { id, line } = reference;
      const [rule, ...duplicates] = rulesById.get(id) ?? [];
      const params = { ruleId: parent.id, targetId: id };
      if (seen.has(id)) {
        diagnostics?.push(createMarkVSpecDiagnostic("error", "ruleCheck.duplicateFirstViolation", params, line));
      } else if (id === parent.id) {
        diagnostics?.push(createMarkVSpecDiagnostic("error", "ruleCheck.selfFirstViolation", params, line));
      } else if (!rule) {
        diagnostics?.push(createMarkVSpecDiagnostic("error", "ruleCheck.missingFirstViolation", params, line));
      } else if (rule.firstViolation) {
        diagnostics?.push(createMarkVSpecDiagnostic("error", "ruleCheck.nestedFirstViolation", params, line));
      } else if (duplicates.length === 0) {
        collector?.candidate(parent, reference, index + 1, rule);
        seen.add(id);
        return;
      }
      collector?.candidate(parent, reference, index + 1);
      seen.add(id);
    });
  }

  const actionsById = new Map<string, MarkVSpecAction[]>();
  const applicationsByStep = new Map<MarkVSpecProcessStep, BusinessRuleTraceApplication[]>();
  for (const action of actions) {
    append(actionsById, action.id, action);
    for (const step of action.processSteps) {
      const checkOwners = [
        { checks: step.checks, outcome: undefined },
        ...step.outcomes.map(outcome => ({ checks: outcome.checks, outcome }))
      ];
      for (const { checks, outcome } of checkOwners) {
        for (const check of checks ?? []) {
          const [rule, ...duplicates] = rulesById.get(check.id) ?? [];
          if (!rule) {
            diagnostics?.push(createMarkVSpecDiagnostic(
              "error", "ruleCheck.missingCheckRule", { ruleId: check.id }, check.line
            ));
          } else if (duplicates.length === 0) {
            const application = { action, step, outcome, check, branches: [] };
            collector?.application(rule, application);
            append(applicationsByStep, step, application);
          }
        }
      }
    }
  }

  for (const action of actions) {
    for (const step of action.processSteps) {
      const responses = [...new Set(step.receives
        .filter(receive => receive.key === "response")
        .map(receive => receive.value.trim()))];
      const sources = responses.map(response => resolveSendingStep(response, actionsById));
      const allSourcesResolved = sources.every(source => source !== undefined && source !== null);

      for (const outcome of step.outcomes) {
        for (const reference of outcome.includesViolations ?? []) {
          const params = { ruleId: reference.id };
          if (!rulesById.has(reference.id)) {
            diagnostics?.push(createMarkVSpecDiagnostic("error", "ruleCheck.missingIncludedRule", params, reference.line));
          }
          if (!responses.length) {
            diagnostics?.push(createMarkVSpecDiagnostic("error", "ruleCheck.includesWithoutReceive", params, reference.line));
            continue;
          }
          if (!rulesById.has(reference.id)) continue;

          const candidates = allSourcesResolved
            ? sources.flatMap(source => applicationsByStep.get(source) ?? [])
              .filter(application => application.check.id === reference.id)
            : [];
          if (candidates.length === 1) {
            collector?.branch(candidates[0], { action, step, outcome, reference });
          } else if (candidates.length > 1 || sources.includes(null) || (!allSourcesResolved && responses.length > 1)) {
            diagnostics?.push(createMarkVSpecDiagnostic(
              "warning", "ruleCheck.ambiguousIncludedCheck", params, reference.line
            ));
          } else {
            diagnostics?.push(createMarkVSpecDiagnostic(
              "warning", "ruleCheck.missingIncludedCheck", params, reference.line
            ));
          }
        }
      }
    }
  }
}

/** Null marks a reference with multiple definitions. */
function resolveSendingStep(
  response: string,
  actionsById: Map<string, MarkVSpecAction[]>
): MarkVSpecProcessStep | null | undefined {
  const reference = parseProcessOutputReference(response);
  if (reference?.kind !== "response") return undefined;
  const [action, ...duplicateActions] = actionsById.get(reference.actionId) ?? [];
  if (duplicateActions.length) return null;
  const [step, ...duplicateSteps] = action?.processSteps.filter(step => step.marker === reference.marker) ?? [];
  if (duplicateSteps.length) return null;
  if (!step) return undefined;
  const kind = classifyMarkVSpecProcessStep(step);
  return kind === "HttpRequest" || kind === "ServerCall" ? step : undefined;
}

function append<Key, Item>(map: Map<Key, Item[]>, key: Key, item: Item): void {
  const entries = map.get(key);
  if (entries) entries.push(item);
  else map.set(key, [item]);
}
