import { resolveDisplayMessageReference, validationRulePropertyValues, validationRuleTargets, type ReaderAction, type ReaderStep } from "@markvspec/core";
import { type HandoffContext, esc, link } from "./handoff-common.js";

// Property spans are relative to the defining file, even in a composed screen.
export function citation(c: HandoffContext, owner: object, line?: number) {
  if (!line) return "";
  const anchor = c.id(owner).replace(/-l\d+$/u, "-l" + line);
  return " " + link(anchor, "[L" + line + "]");
}

export function marked(c: HandoffContext, record: { id: string; properties: { marker?: unknown } }, suffix = "") {
  return c.ref(record, [record.properties.marker, record.id + suffix].filter(Boolean).join(" "));
}

// Only declarations are shared across views. The placement table owns the
// evaluation, including values that cannot be evaluated for a given view.
export function triggerConditions(c: HandoffContext, binding: ReaderAction["bindings"][number]) {
  const { t } = c;
  const conditions = new Set<string>();
  for (const { documentPreview: surface } of c.doc.views) {
    for (const p of [...surface.placements, ...surface.previewOverlays]) {
      if (p.element !== binding.element) continue;
      function add(owner: typeof p.element | typeof p.path[number]["layout"], tests: typeof p.conditions) {
        for (const test of tests) {
          const label = ({
            "visible when": t("表示条件", "Show when"), "hidden when": t("非表示条件", "Hide when"),
            "disabled when": t("無効条件", "Disable when"), "enabled when": t("有効条件", "Enable when")
          } as Record<string, string>)[test.key];
          if (!label) continue;
          const parent = owner === binding.element ? "" : esc(surface.view.viewport) + " " + marked(c, owner) + " · ";
          conditions.add(parent + label + " " + esc(test.expression) + citation(c, owner, test.line));
        }
      }
      for (const parent of p.path) add(parent.layout, parent.conditions);
      add(p.element, p.conditions);
      for (const trigger of p.triggers) {
        if (trigger.line === binding.location.line) add(p.element, trigger.conditions);
      }
    }
  }
  return [...conditions];
}

export function stepChecks(c: HandoffContext, p: ReaderStep) {
  const { t } = c;
  const s = p.step;
  const checks = [
    ...s.when.map(value => t("実行条件 ", "Run when ") + c.refs(value)),
    ...s.skipWhen.map(value => t("省略条件 ", "Skip when ") + c.refs(value))
  ];
  for (const { input, validations } of p.receives) {
    if (input.key !== "validation") continue;
    const v = validations.length === 1 ? validations[0] : undefined;
    if (!v) {
      checks.push(c.refs(input.value));
      continue;
    }
    const details = ["target", "input", "check"].flatMap(key => {
      const values = v.properties[key];
      if (!values) return [];
      const label = key === "target" ? t("対象 ", "Target ") : key === "input" ? t("入力 ", "Input ") : "";
      return [values].flat().map((value, i) => label + c.refs(value) + citation(c, v, v.propertyLocations[key]?.[i]?.line));
    });
    for (const rule of v.rules) {
      const when = validationRulePropertyValues(v, rule, "when").map(x => t("条件 ", "When ") + c.refs(x));
      details.push([esc(rule.name), ...validationRuleTargets(rule).map(c.refs), ...when].join(" · ") + citation(c, v, rule.location.line));
    }
    checks.push([marked(c, v), ...details].join("<br>"));
  }
  return checks;
}

// Keep validation criteria separate from explicit display payloads. Neither
// the validation's default message nor an error-code description proves
// which text an inserted element declares.
export function displayEvidence(c: HandoffContext, display: ReaderStep["direct"]["explicitDisplay"]) {
  if (!display) return [];
  const { command, targets, elements, messageOwners } = display;
  const { t } = c;
  const result: string[] = [];
  if (command.target) {
    const name = targets.length === 1 ? marked(c, targets[0], command.target.slice(targets[0].id.length)) : c.refs(command.target);
    result.push(t("表示先 ", "Display in ") + name + citation(c, command, command.propertyLocations.target?.[0]?.line));
  }
  if (command.element) {
    const element = elements.length === 1 ? elements[0] : undefined;
    result.push((element ? marked(c, element) : c.refs(command.element)) +
      citation(c, command, command.propertyLocations.element?.[0]?.line));
    if (element) {
      for (const key of ["title", "text", "message", "value"]) {
        const value = element.properties[key];
        if (typeof value !== "string") continue;
        result.push(t("定義 ", "Defined ") + key + " · " + esc(value) +
          citation(c, element, element.propertyLocations[key]?.[0]?.line));
      }
    }
  }
  if (command.message) {
    result.push(c.refs(command.message) + citation(c, command, command.propertyLocations.message?.[0]?.line));
    if (messageOwners.length === 1) {
      const source = resolveDisplayMessageReference(command.message, c.doc.composed);
      const owner = messageOwners[0];
      result.push(...(source?.textSummary ?? []).map((value, i) =>
        esc(value) + citation(c, owner, owner.propertyLocations.message?.[i]?.line)));
    }
  }
  if (command.partial) result.push(c.refs(command.partial));
  return result;
}
