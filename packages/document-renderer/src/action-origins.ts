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

// Keep the lifecycle context and case address without drawing an execution
// arrow from any of the candidate response sources to this transition.
export function responseSourceNote(
  result: MarkVSpecParseResult,
  action: Action,
  sourceLabel: string,
  transition: Action["transitions"][number]
): string {
  // The same case name may occur in different steps. Only associate a case
  // with the inputs declared by its own step.
  const step = action.processSteps.find(step => step.outcomes.some(outcome =>
    outcome.result === transition.result && outcome.to === transition.to &&
    [...outcome.propertyLocations.state ?? [], ...outcome.propertyLocations.navigate ?? []]
      .some(location => location.line === transition.location.line)));
  if (!step || !transition.result) return "";
  const caseRef = `${action.id}.${step.marker ?? step.name}.${transition.result}`;
  const refs = step.receives.filter(item => item.key === "response").map(({ value: source }) => {
    const id = source.split(".")[0];
    const event = result.actions.find(candidate => candidate.id === id)?.triggeredBy;
    return event === "page.load" || event === "partial.render" || event === "screen.load"
      ? `${source} (${event})` : source;
  });
  return refs.length ? `${caseRef} · ${sourceLabel}: ${refs.join(", ")}` : caseRef;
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
