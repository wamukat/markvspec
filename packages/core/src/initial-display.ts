import { decisions } from "./decisions.js";
import { requestGuard } from "./sending.js";
import { classifyMarkVSpecProcessStep as kind } from "./action-process-read-model.js";
import type { MarkdownDocument } from "./markdown-document.js";
import type { MarkVSpecParseResult as Spec } from "./types.js";

export interface InitialLink {
  origin: string;
  branch: string;
  before: string;
  state: string;
  target: string;
}

export function connectInitialDisplay(document: MarkdownDocument, spec: Spec) {
  const error = (line: number, message: string) =>
    spec.diagnostics.push({ severity: "error", code: "initial.invalid", line, message });
  const events = spec.events.filter(e => e.event === "page.load");
  const before = spec.states.find(s => s.preInitial)?.name;
  const state = spec.states.find(s => s.initial)?.name;
  if (events.length > 1 && spec.entryPoints) error(events[1].location.line, "Duplicate page.load entry.");
  for (const action of spec.actions) {
    if (action.triggeredBy === "page.load" && action.processSteps.some(s => kind(s) === "ServerCall") &&
        action.processSteps.some(s => kind(s) === "HttpRequest")) {
      error(action.location.line, "Split server and post-display request using after initial display.");
    }
    for (const step of action.processSteps) {
      for (const outcome of step.outcomes) {
        if (outcome.afterInitialDisplay === undefined) continue;
        const locations = outcome.propertyLocations["after initial display"];
        const line = locations[0].line;
        const target = spec.actions.find(a => a.id === outcome.afterInitialDisplay);
        const next = document.lines.slice(line).find(s => s.trim());
        if (locations.length !== 1 || outcome.flow || outcome.propertyLocations.navigate ||
            (next && /^\s*-/u.test(next) && next.search(/\S/u) >= document.lines[line - 1].search(/\S/u))) {
          error(line, "after initial display must be the sole terminal directive.");
        }
        if (spec.screen.type !== "screen" || action.triggeredBy !== "page.load" || events.length !== 1 ||
            !action.processSteps.some(s => kind(s) === "ServerCall") || action.processSteps.some(s => kind(s) === "HttpRequest") ||
            !before || !action.fromStates.includes(before) || !state || outcome.to !== state) {
          error(line, "Expected a page.load server case from the pre-initial to the initial state.");
          continue;
        }
        if (!target || !target.fromStates.includes(state) ||
            (target.triggeredBy && target.triggeredBy !== "after initial display")) {
          error(line, "Missing, independently triggered or incompatible initial display action.");
          continue;
        }
        target.triggeredBy = "after initial display";
        target.triggeredByLocation = locations[0];
        (spec.initialLinks ??= []).push({
          origin: action.id, branch: step.marker + "." + outcome.result, before, state, target: target.id
        });
      }
    }
  }
  for (const origin of spec.actions.filter(a => a.triggeredBy === "page.load" &&
      spec.initialLinks?.some(link => link.origin === a.id))) {
    for (const step of spec.actions.flatMap(a => a.processSteps)) {
      for (const detail of step.receives) {
        if (detail.key !== "response" || !detail.value.startsWith(origin.id + ".")) continue;
        const marker = detail.value.split(".")[1];
        if (!origin.processSteps.some(s => s.marker === marker && kind(s) === "HttpRequest")) {
          error(detail.location.line, "Cannot receive a removed initial request.");
        }
      }
    }
  }
}

// A closure belongs to a single navigation. Subsequent displays cannot consume it again.
export function initialRun(spec: Spec, branch?: string, source = decisions(spec),
  projections?: readonly { step: string; ready: boolean }[]) {
  const root = spec.actions.find(a => a.triggeredBy === "page.load");
  const links = spec.initialLinks ?? [];
  const link = links.find(l => l.branch === branch);
  const target = links.length ? spec.actions.find(a => a.id === link?.target) : root;
  let pending = true;
  return (event: "display" | "discard" | "partial.render" | "update") => {
    if (event === "discard") pending = false;
    if (spec.diagnostics.some(d => d.code === "initial.invalid")) return { status: "invalid", requests: [] };
    if (!pending || event !== "display") return { requests: [] };
    if (links.length && !root?.processSteps.some(step =>
        step.outcomes.some(outcome => step.marker + "." + outcome.result === branch))) {
      return { status: "unknown", requests: [] };
    }
    if (!target) return { requests: [] };
    pending = false;
    const engine = source.forRequest(link?.state);
    const requests = target.processSteps.filter(s => {
      if (kind(s) !== "HttpRequest") return false;
      const projection = projections?.find(p => p.step === target.id + "." + (s.marker ?? s.name));
      if (projection) return projection.ready;
      const guard = requestGuard(s, engine);
      return guard.status === "known" && guard.value === true;
    })
      .map(s => s.details.find(d => d.key === "request.path" || d.key === "request")?.value);
    return { action: target.id, state: link?.state, requests };
  };
}
