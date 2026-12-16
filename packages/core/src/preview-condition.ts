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
