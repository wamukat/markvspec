import { resolveDisplayMessageReference, validationRulePropertyValues, validationRuleTargets, type ReaderAction, type ReaderStep } from "@markvspec/core";
import { type HandoffContext, esc, link } from "./handoff-common.js";

// Property spans are relative to the defining file, even in a composed screen.
export function citation(c: HandoffContext, owner: object, line?: number) {
  if (!line) return "";
  const anchor = c.id(owner).replace(/-l\d+$/u, "-l" + line);
  return " " + link(anchor, "[L" + line + "]");
}

// Composition deliberately suppresses template badges in live preview.
// Reattach them only on the drawing copy, using the defining occurrence
// (the same layout ID can be used in several viewports).
export type Marked = { id: string; documentRole?: "template"; properties: { marker?: unknown } };
export function badge(c: HandoffContext, record: Marked) {
  if (record.documentRole !== "template") return record.properties.marker;
  const origin = c.model.origin(record);
  const source = origin && c.model.documents.get(origin.file)?.definition;
  const original = source && [...source.layoutGroups, ...source.elements, ...source.actions, ...source.formGroups]
    .find(item => item.id === record.id && item.location.line === origin.occurrence.line);
  return "T·" + (original?.properties.marker || record.id);
}

export function marked(c: HandoffContext, record: Marked, suffix = "") {
  return c.ref(record, [badge(c, record), record.id + suffix].filter(Boolean).join(" "));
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
    ...s.when.map((value, i) => t("工程の実行条件 ", "Run step when ") + c.refs(value) +
      citation(c, s, s.propertyLocations.when?.[i]?.line)),
    ...s.skipWhen.map((value, i) => t("工程の省略条件 ", "Skip step when ") + c.refs(value) +
      citation(c, s, s.propertyLocations["skip when"]?.[i]?.line))
  ];
  for (const { input, validations } of p.receives) {
    if (input.key !== "validation") continue;
    const v = validations.length === 1 ? validations[0] : undefined;
    if (!v) {
      checks.push(c.refs(input.value));
      continue;
    }
    const details = ["target", "input", "when", "check"].flatMap(key => {
      const values = v.properties[key];
      if (!values) return [];
      const label = key === "target" ? t("対象 ", "Target ") : key === "input" ? t("入力 ", "Input ")
        : key === "when" ? t("検証条件 ", "Validate when ") : t("検査 ", "Check ");
      return [values].flat().map((value, i) => label + c.refs(value) + citation(c, v, v.propertyLocations[key]?.[i]?.line));
    });
    for (const rule of v.rules) {
      const when = validationRulePropertyValues(v, rule, "when").map(x => t("制約の適用条件 ", "Apply constraint when ") + c.refs(x));
      details.push([esc(rule.name), ...validationRuleTargets(rule).map(c.refs), ...when].join(" · ") + citation(c, v, rule.location.line));
    }
    checks.push([marked(c, v), ...details].join("<br>"));
  }
  return checks;
}

// A long quotation can otherwise occupy a narrow column across many
// pages. Link to the complete definition instead of showing a fragment.
function quotation(c: HandoffContext, owner: object, value: string, line?: number) {
  if (line && (Array.from(value).length > 160 || value.split("\n").length > 4)) {
    return c.t("長文のため全文は定義を参照", "See definition for full text") + citation(c, owner, line);
  }
  return esc(value) + citation(c, owner, line);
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
      // Follow element-renderer fallback order for static declarations.
      // For example a toast action label must not mask its message.
      const first = (...keys: string[]) => keys.find(key => typeof element.properties[key] === "string" && element.properties[key]);
      const body = ["text", "value", "label"];
      const fields = element.type === "Dialog"
        ? [first("title", "label", "text", "value"), first("message", "content", ...body)]
        : element.type === "Toast" ? [first("message", ...body)]
        : element.type === "Popover" || element.type === "Tooltip" ? [first("text", "content", "value", "label")]
        : element.type === "Heading" ? [first("label", "text", "value")]
        : ["Text", "Paragraph", "Banner"].includes(element.type) ? [first(...body)]
        : [first("label", "text", "value")];
      for (const key of new Set(fields)) {
        if (!key) continue;
        const value = element.properties[key];
        if (typeof value !== "string") continue;
        result.push(t("定義 ", "Defined ") + key + " · " + quotation(c, element, value, element.propertyLocations[key]?.[0]?.line));
      }
    }
  }
  if (command.message) {
    result.push(c.refs(command.message) + citation(c, command, command.propertyLocations.message?.[0]?.line));
    if (messageOwners.length === 1) {
      const source = resolveDisplayMessageReference(command.message, c.doc.composed);
      const owner = messageOwners[0];
      // Match businessRuleMessages: plural takes priority when non-empty.
      const key = source?.sourceKind === "business-rule" && [owner.properties.messages].flat().some(Boolean)
        ? "messages" : "message";
      const locations = owner.propertyLocations[key]?.filter((_, i) => [owner.properties[key]].flat()[i]);
      result.push(...(source?.textSummary ?? []).map((value, i) =>
        quotation(c, owner, value, locations?.[i]?.line)));
    }
  }
  if (command.partial) result.push(c.refs(command.partial));
  return result;
}
