import { resolveDisplayMessageReference, validationRuleChildProperty, validationRuleTargets, type ReaderAction, type ReaderDocument, type ReaderTrigger, type ReaderStep } from "@markvspec/core";
import { type HandoffContext, esc, figureId, figureName, link } from "./handoff-common.js";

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

// From is independent of placement, visibility and disabled conditions.
// Resolve in the owning document, including a partial's own state space.
export function triggerStart(c: HandoffContext, doc: ReaderDocument, trigger: ReaderTrigger, prefix = "") {
  const { t } = c;
  const matches = doc.composed.actions.filter(x => x.id === trigger.actionId);
  const action = matches.length === 1 ? matches[0] : undefined;
  const name = action ? c.ref(action,prefix + [badge(c,action),action.id].filter(Boolean).join(" ")) : esc(trigger.actionId);
  const match = action && !action.fromStates.length ? t("開始状態の指定なし","No start state specified")
    : trigger.fromStateMatches === undefined ? t("開始条件未確定","Start unknown")
    : trigger.fromStateMatches ? t("開始状態に一致","Start state matches") : t("開始状態外","Outside start states");
  return { name, match };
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
    const targets = new Set([v.properties.target, v.properties.input, ...v.rules.flatMap(validationRuleTargets)]
      .flat().filter(Boolean).map(value => value.split(".")[0]));
    for (const id of targets) {
      const matches = c.doc.composed.elements.filter(e => e.id === id);
      if (matches.length !== 1) continue;
      const element = matches[0];
      const fields = [
        ["initial value", t("初期値", "Initial")], ["min", t("最小", "Min")], ["max", t("最大", "Max")],
        ["step", t("刻み", "Step size")], ["required", t("必須", "Required")], ["required when", t("必須条件", "Required when")],
        ["source", t("取得元", "Source")], ["src", "src"], ["value", t("値", "Value")]
      ];
      const constraints = fields.flatMap(([key, label]) => {
        const value = element.properties[key];
        return value === undefined ? [] : [label + " " + esc(value) +
          citation(c, element, element.propertyLocations[key]?.at(-1)?.line)];
      });
      for (const rule of element.inputRules)
        constraints.push(esc(rule.key) + " " + esc(rule.value) + citation(c, element, rule.location.line));
      if (constraints.length) details.push(t("入力欄 ", "Field ") + marked(c, element) + " · " + constraints.join(" · "));
    }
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

// Only declarations count. A process title can describe a remote operation
// without specifying a server call or an HTTP request.
export function executionEvidence(c: HandoffContext, p: ReaderStep) {
  const { t } = c;
  const calls = p.step.details.filter(d => /^(server|request)(\.|$)/u.test(d.key));
  if (!calls.length) return t("HTTP・サーバー処理の指定なし", "No HTTP request or server call specified");
  const parts = calls.map(d => {
    const [root, ...path] = d.key.split(".");
    const key = root === "server" ? t("サーバー処理", "Server call") : "HTTP";
    return [key, esc(path.join(".")), c.refs(d.value)].filter(Boolean).join(" ") + citation(c, p.step, d.location.line) +
      (d.sendWhen ? t(" 送信条件 ", " Send when ") + c.refs(d.sendWhen) : "");
  });
  if (!p.request) parts.push(t("HTTP要求の指定なし", "No HTTP request specified"));
  return parts.join("<br>");
}

// A scenario for the same state need not exercise this particular case.
export function viewEvidence(c: HandoffContext, states: Set<string>, quotedSamples: Set<string>, branch?: ReaderStep["branches"][number]) {
  const { t, doc } = c;
  const samples = new Set<typeof doc.composed.previewScenarios[number]["samples"][number]>();
  const examples = new Map<string, string[]>();
  for (const [i, {view}] of doc.views.entries()) {
    const figure = link(figureId(c, i), figureName(c, i));
    const same = view.stateName && states.has(view.stateName);
    const scenario = doc.composed.previewScenarios.find(x => x.name === (view.scenario ? view.title : view.stateName));
    const matches = branch && doc.cases.some(x => x.status === "resolved" && x.scenario === scenario &&
      x.candidates[0] === branch.outcome);
    if (!matches && (!same || (view.scenario && scenario?.cases.length))) continue;
    const title = view.scenario
      ? (matches ? t("分岐を指定した表示例 ", "Example citing case ") :
        t("同じ状態の表示例 ", "Same-state example ")) + esc(view.title)
      : t("標準図", "Standard view");
    const links = examples.get(title) ?? [];
    links.push(figure);
    examples.set(title, links);
    for (const sample of view.scenarioSamples) samples.add(sample);
  }

  const result = Array.from(examples, ([title, figures]) => title + " · " + figures.join(" "));
  // A standard view and variants may share samples across viewports and
  // branches. Quote one short scalar at most once in the index. Otherwise
  // keep each defining scenario and the first relevant value on paper.
  for (const owner of doc.composed.previewScenarios) {
    const sample = owner.samples.find(item => samples.has(item));
    if (!sample) continue;
    const name = c.ref(owner, owner.name);
    const id = c.id(sample);
    if (samples.size > 1 || sample.rows || !sample.value || sample.value.includes("\n") ||
        Array.from(sample.value).length > 80 || quotedSamples.has(id)) {
      result.push(t("例示値の全文 ", "Full sample values ") + name + citation(c, sample, sample.location.line));
      continue;
    }
    quotedSamples.add(id);
    const elements = doc.composed.elements.filter(e => e.id === sample.elementId);
    const e = elements.length === 1 ? elements[0] : undefined;
    const source = e && ["source", "src", "value"].flatMap(key => e.properties[key] ?
      [quotation(c, e, String(e.properties[key]), e.propertyLocations[key]?.at(-1)?.line)] : []);
    result.push(t("表示例 ", "Example ") + name + " · " + c.refs(sample.elementId) +
      t(" の例示値 ", " sample ") + quotation(c, sample, sample.value, sample.location.line) +
      (source?.length ? t(" · 取得元・定義値 ", " · Source / declared value ") + source.join(" ") : ""));
  }
  return result;
}
