import { resolveDisplayMessageReference, validationRuleChildProperty, validationRuleTargets, type ReaderAction, type ReaderStep } from "@markvspec/core";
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
  const { element, item } = binding;
  const conditions = new Set<string>();
  const labels: Record<string, string> = {
    "visible when": t("表示条件", "Show when"), "hidden when": t("非表示条件", "Hide when"),
    "disabled when": t("無効条件", "Disable when"), "enabled when": t("有効条件", "Enable when"),
    "open when": t("開く条件", "Open when"), "active when": t("選択条件", "Active when")
  };
  let placed = false;
  for (const { documentPreview: surface } of c.doc.views) {
    for (const p of [...surface.placements, ...surface.previewOverlays]) {
      if (p.element !== element) continue;
      placed = true;
      for (const { layout, conditions: tests } of p.path) {
        for (const test of tests) {
          if (test.key === "active when" || test.key === "open when") continue;
          const label = labels[test.key];
          if (!label) continue;
          const parent = esc(surface.view.viewport) + " " + marked(c, layout) + " · ";
          conditions.add(parent + label + " " + esc(test.expression) + citation(c, layout, test.line));
        }
      }
    }
  }
  if (!placed) conditions.add(t("掲載図に配置なし", "No placement in these figures"));
  // Own conditions also exist on bindings with no placement in any view.
  function add(key: string, values: string[], lines: { line: number }[]) {
    values.forEach((value, i) => conditions.add(labels[key] + " " + esc(value) + citation(c, element, lines[i]?.line)));
  }
  add("visible when", element.visibleWhen, element.propertyLocations["visible when"] ?? []);
  add("hidden when", element.hiddenWhen, element.propertyLocations["hidden when"] ?? []);
  add("disabled when", element.disabledWhen, element.propertyLocations["disabled when"] ?? []);
  add("open when", element.openWhen, element.propertyLocations["open when"] ?? []);
  if (item && "disabledWhen" in item) {
    add("disabled when", item.disabledWhen, item.propertyLocations["disabled when"]);
  } else if (item) {
    add("active when", item.activeWhen, item.propertyLocations["active when"]);
    add("open when", item.openWhen, item.propertyLocations["open when"]);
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
    const source = c.model.documents.get(c.model.origin(v)?.file ?? c.doc.file)?.source;
    for (const rule of v.rules) {
      // A validation-level guard may follow the last constraint. Only the
      // parser's own child targets qualify, and only their own lines are cited.
      const lines = source?.lines.filter(row => row.parentLine === rule.location.line && row.key === "when") ?? [];
      const when = rule.targets.map(validationRuleChildProperty).flatMap(prop => prop?.key === "when" ? [prop.value] : [])
        .map((value, i) => t("制約の適用条件 ", "Apply constraint when ") + c.refs(value) +
          citation(c, v, lines[i]?.value?.trim() === value ? lines[i].line : undefined));
      details.push([esc(rule.name) + citation(c, v, rule.location.line), ...validationRuleTargets(rule).map(c.refs), ...when].join(" · "));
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
    result.push(t("表示先 ", "Display in ") + name + citation(c, command, command.propertyLocations.target?.at(-1)?.line));
  }
  if (command.element) {
    const element = elements.length === 1 ? elements[0] : undefined;
    result.push((element ? marked(c, element) : c.refs(command.element)) +
      citation(c, command, command.propertyLocations.element?.at(-1)?.line));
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
        result.push(t("定義 ", "Defined ") + key + " · " + quotation(c, element, value, element.propertyLocations[key]?.at(-1)?.line));
      }
    }
  }
  if (command.message) {
    result.push(c.refs(command.message) + citation(c, command, command.propertyLocations.message?.at(-1)?.line));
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
