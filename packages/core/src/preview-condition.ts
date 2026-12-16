import { decisions, type DecisionContext } from "./decisions.js";
import type { MarkVSpecParseResult } from "./types.js";

export function isStateScopedCondition(condition: string, stateNames: ReadonlySet<string>): boolean {
  const normalized = condition.trim();
  return normalized.startsWith("state is ") || stateNames.has(normalized);
}

export function isPreviewEvaluableCondition(condition: string, stateNames: ReadonlySet<string>): boolean {
  return isNamespacedCondition(condition) || isStateScopedCondition(condition, stateNames);
}

export function isNamespacedCondition(condition: string): boolean {
  return /^(not\s+)?\$\{(?:model|view|state|route)\.[^}]+\}(?:\s*=\s*[^=].*)?$/u.test(condition.trim());
}

export function ruleVisibility(result: MarkVSpecParseResult, state?: string, snapshot?: DecisionContext, known?: Set<string>) {
  const engine = decisions(result, { ...snapshot, state, phase: "display" });
  return (condition: string): boolean | undefined => {
    if (!condition.includes("${rule.")) return undefined;
    const decision = engine.condition(condition);
    if (decision.status === "unknown") return undefined;
    known?.add(condition);
    return decision.value === true;
  };
}
