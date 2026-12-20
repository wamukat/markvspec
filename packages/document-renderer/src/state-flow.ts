import type { MarkVSpecParseResult } from "@markvspec/core/browser";

export function collectStaticStateFlowNodes(result: MarkVSpecParseResult): string[] {
  const names = new Set(result.states.map((state) => state.name));
  for (const action of result.actions) {
    for (const transition of action.transitions) {
      names.add(transition.from);
      if (!isStaticTerminalTransitionTarget(transition.to)) {
        names.add(transition.to);
      }
    }
  }
  return [...names];
}

export function isStaticTerminalTransitionTarget(target: string): boolean {
  return target.startsWith("SCR-") || target.startsWith("/") || /^https?:\/\//u.test(target);
}
