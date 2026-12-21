import { actionTriggerLabels, propertyString, type MarkVSpecParseResult } from "@markvspec/core/browser";

// Form submission is a binding, not proof of a particular key or a second request.
export function actionOrigins(result: MarkVSpecParseResult, action: MarkVSpecParseResult["actions"][number]) {
  const triggers = actionTriggerLabels(action).map(event => {
    const id = /^(E-[^.]+)\.[^.]+$/.exec(event)?.[1];
    const element = result.elements.find(item => item.id === id);
    return { event, name: element && propertyString(element, "label") };
  });
  const forms = result.formGroups
    .filter(group => group.submit?.actionId === action.id)
    .map(group => ({ event: group.id + ".submit", name: group.name }));
  return { triggers, forms };
}
