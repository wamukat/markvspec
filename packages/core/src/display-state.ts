import type { MarkVSpecParseResult as Spec } from "./types.js";

export function primaryDisplayState(result: Spec) {
  return result.states.find(s => s.initial && !s.preInitial) ?? result.states.find(s => !s.preInitial);
}

export function defaultDisplayState(result: Spec) {
  return result.states.find(s => !s.preInitial && s.name === result.screen.defaultState);
}

/** A lifecycle entry is never a wireframe, even when explicitly requested by a host. */
export function resolveDisplayState(result: Spec, mapped?: string, override?: string) {
  const display = (name?: string) => name && result.states.find(s => !s.preInitial && s.name === name);
  return display(mapped) || display(override) || defaultDisplayState(result) || primaryDisplayState(result);
}
