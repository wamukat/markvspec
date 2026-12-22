import { actionTriggerLabels, propertyString, type MarkVSpecParseResult } from "@markvspec/core/browser";

type Action = MarkVSpecParseResult["actions"][number];

// The parser keeps one inferred response in triggeredBy for compatibility.
// In a document a list of inputs says nothing about which input starts work.
export function multipleResponseSources(action: Action): string[] {
  if (!action.triggeredBy?.endsWith(".response") || action.trigger || action.sharedTriggers) return [];
  const sources = new Set(action.processSteps.flatMap(step =>
    step.receives.filter(item => item.key === "response").map(item => item.value)));
  return sources.size > 1 && sources.has(action.triggeredBy) ? [...sources] : [];
}

export function isOutcomeForTransition(
  outcome: Action["outcomes"][number] | Action["processSteps"][number]["outcomes"][number],
  transition: Action["transitions"][number]
): boolean {
  if (outcome.result !== transition.result || outcome.to !== transition.to) {
    return false;
  }

  const transitionLines = [
    ...(outcome.propertyLocations.state ?? []),
    ...(outcome.propertyLocations.navigate ?? [])
  ].map((location) => location.line);
  return transitionLines.length === 0 || transitionLines.includes(transition.location.line);
}

// A case name may be repeated in different steps. Match the source
// location of the state or navigation, just as for its route parameters.
export function stepForTransition(action: Action, transition: Action["transitions"][number]) {
  return action.processSteps.find(step => {
    if (transition.result) return step.outcomes.some(outcome => isOutcomeForTransition(outcome, transition));
    const locations = [...(step.propertyLocations.state ?? []), ...(step.propertyLocations.navigate ?? [])];
    return step.to === transition.to && locations.some(location => location.line === transition.location.line);
  });
}

function transitionCaseReference(
  action: Action,
  transition: Action["transitions"][number],
  step: Action["processSteps"][number] | undefined
): string {
  if (!transition.result) return action.id;
  return step ? `${action.id}.${step.marker ?? step.name}.${transition.result}` : `${action.id}.${transition.result}`;
}

export function transitionOriginChain(
  result: MarkVSpecParseResult,
  action: Action,
  transition: Action["transitions"][number]
): string[] {
  const trigger = action.triggeredBy;
  const responseTrigger = trigger ? /^(A-[\p{L}\p{N}-]+)\.(P[A-Za-z0-9_-]+)\.response$/u.exec(trigger) : undefined;
  if (!responseTrigger) {
    return [];
  }

  const sourceAction = result.actions.find((candidate) => candidate.id === responseTrigger[1]);
  if (!isDocumentLifecycleTrigger(sourceAction?.triggeredBy)) {
    return [];
  }

  const caseReference = transitionCaseReference(action, transition, stepForTransition(action, transition));
  return [
    sourceAction.triggeredBy,
    sourceAction.id,
    trigger,
    caseReference
  ].filter((part): part is string => Boolean(part));
}

export function isDocumentLifecycleTrigger(trigger: string | undefined): trigger is string {
  return trigger === "page.load" || trigger === "partial.render" || trigger === "screen.load";
}

// Keep the lifecycle context and case address without drawing an execution
// arrow from any of the candidate response sources to this transition.
export function transitionResponseContext(
  result: MarkVSpecParseResult,
  action: Action,
  transition: Action["transitions"][number]
): { caseRef: string; sources: string[] } {
  const step = stepForTransition(action, transition);
  if (!step) return { caseRef: "", sources: [] };
  const caseRef = transition.result ? transitionCaseReference(action, transition, step) : "";
  const sources = step.receives.filter(item => item.key === "response").map(({ value: source }) => {
    const id = source.split(".")[0];
    const event = result.actions.find(candidate => candidate.id === id)?.triggeredBy;
    return isDocumentLifecycleTrigger(event)
      ? `${source} (${event})` : source;
  });
  return { caseRef, sources };
}

export function responseSourceNote(
  result: MarkVSpecParseResult,
  action: Action,
  sourceLabel: string,
  transition: Action["transitions"][number]
): string {
  const { caseRef, sources } = transitionResponseContext(result, action, transition);
  return [caseRef, sources.length ? `${sourceLabel}: ${sources.join(", ")}` : ""].filter(Boolean).join(" · ");
}

export function renderActionOrigins(
  action: Action,
  sourceLabel: string,
  render: (value: string) => string,
  rendered?: ReadonlySet<string>
): string {
  const sources = multipleResponseSources(action);
  if (sources.length) return sourceLabel + ": " + sources.map(render).join("<br>");
  return actionTriggerLabels(action, rendered).map(render).join("<br>");
}

type OriginRow = [key: "responseSource" | "trigger" | "elementLabel" | "formSubmission" | "formName", value: string];

// Pair each reference with its own optional name. Separate lists would shift
// the labels when only some controls have one.
export function actionOriginRows(result: MarkVSpecParseResult, action: MarkVSpecParseResult["actions"][number]): OriginRow[] {
  const rows: OriginRow[] = [];
  const sources = multipleResponseSources(action);
  for (const source of sources) rows.push(["responseSource", source]);
  for (const event of sources.length ? [] : actionTriggerLabels(action)) {
    rows.push(["trigger", event]);
    const id = /^(E-[^.]+)\.[^.]+$/.exec(event)?.[1];
    const element = result.elements.find(item => item.id === id);
    const name = element && propertyString(element, "label");
    if (name) rows.push(["elementLabel", name]);
  }
  // A form binding does not imply a particular key or a second request.
  for (const group of result.formGroups) {
    if (group.submit?.actionId !== action.id) continue;
    rows.push(["formSubmission", group.id + ".submit"]);
    if (group.name) rows.push(["formName", group.name]);
  }
  return rows;
}
