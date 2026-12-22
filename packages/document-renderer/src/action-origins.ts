import { actionTriggerLabels, propertyString, type MarkVSpecParseResult } from "@markvspec/core/browser";

type OriginRow = [key: "trigger" | "elementLabel" | "formSubmission" | "formName", value: string];

// Pair each reference with its own optional name. Separate lists would shift
// the labels when only some controls have one.
export function actionOriginRows(result: MarkVSpecParseResult, action: MarkVSpecParseResult["actions"][number]): OriginRow[] {
  const rows: OriginRow[] = [];
  for (const event of actionTriggerLabels(action)) {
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
