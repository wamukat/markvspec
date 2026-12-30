import { createRowActionDetailsPresenter } from "../row-action-details.js";
import { renderFieldValidationSequences } from "../field-validation-trace.js";
import { buildFieldValidationTrace, buildRequestSupersessionTrace, messagesForLocale } from "@markvspec/core/browser";
import { requestProcessLabel, requestSupersessionRows } from "../request-supersession.js";
import { proseTables } from "./handoff-prose.js";
import { citation, displayEvidence, callKind, viewEvidence, marked, validationEvidence, triggerConditions } from "./handoff-evidence.js";
import type { ReaderDocument, ReaderAction, ReaderBranch, ReaderSourceLine, ReaderStep } from "@markvspec/core";
import { type HandoffContext, esc, figureId, figureName, link, table } from "./handoff-common.js";

function flowLabel({ t }: HandoffContext, value: string) {
  return value === "stop" ? t("処理を停止", "Stop") : t("処理を続行", "Continue");
}

function starts(c: HandoffContext, a: ReaderAction) {
  return a.starts.map(s => esc(s.name) + (s.definitions.some(d => d.preInitial)
    ? c.t("（初期表示前）", " (before initial display)") : "")).join(" / ") || c.t("開始状態の指定なし", "No start state specified");
}

function stepName({ step }: ReaderStep) {
  return [step.marker, step.name].filter(Boolean).join(" ");
}

// A template step can have an index row in several composing documents.
export function actionSummary(c: HandoffContext, backlinks: Map<string, string[]>): string {
  function remember(target: object, anchor: string, line: string) {
    const id = c.id(target);
    const links = backlinks.get(id) ?? [];
    links.push(link(anchor, c.t("早見表 ", "Outcome index ") + c.prefix.toUpperCase() + " · L" + line));
    backlinks.set(id, links);
  }
  let hasDisplay = false;
  const { t } = c;
  const rows: string[][] = [];
  const quotedSamples = new Set<string>();
  for (const [i, a] of c.doc.actions.entries()) {
    const action = marked(c, c.doc.composed.actions[i]);
    const triggers = a.bindings.map(binding => {
      const { element, item, explicitEvent, previewEvent, location } = binding;
      const event = explicitEvent ? esc(explicitEvent) + citation(c, element, element.propertyLocations["action event"]?.[0]?.line)
        : t("指定なし・図の例 ", "Unspecified · preview ") + esc(previewEvent);
      return [marked(c, element) + (item ? " · " + esc(item.label) : "") + citation(c, element, location.line),
        event, ...triggerConditions(c, binding)].join("<br>");
    });
    for (const event of a.events) triggers.push(c.ref(event, event.event));
    for (const { group, submit } of a.formSubmissions)
      triggers.push(t("送信宣言 ", "Form binding ") + marked(c, group, ".submit") + citation(c, group, submit.location.line));
    let first = true;
    const seen = new Set<ReaderStep>();
    function add(p?: ReaderStep, b?: ReaderBranch) {
      const effect = b?.outcome ?? p?.step;
      if (!effect) return;
      const destinations = (b ?? p?.direct)?.transitions ?? [];
      const from = b?.outcome.from ? esc(b.outcome.from) : starts(c, a);
      const states = new Set(destinations.filter(edge => !edge.raw.startsWith("navigate:")).map(edge => edge.to));
      if (effect.propertyLocations.state?.length && effect.to) states.add(effect.to);
      const result = [
        ...(b?.outcome.businessRules ?? []).map(c.refs),
        ...(b?.outcome.flowDirectives.map(f => flowLabel(c, f.value)) ?? []),
        ...new Set(destinations.map(edge => edge.raw.startsWith("navigate:")
          ? t("別画面 ", "Screen ") + c.refs(edge.to)
          : (edge.from === edge.to ? t("自己遷移 ", "Self-transition ") : "") + esc(edge.to))),
        !destinations.length && effect.to ? c.refs(effect.to) : "",
        ...(b?.outcome.errorCodes ?? []).map(c.refs),
        ...displayEvidence(c, (b ?? p?.direct)?.explicitDisplay).map((value, i) =>
          i || !effect.display ? value : '<span id="display-' + c.prefix + '-' + c.id(effect.display) + '">' + value + '</span>')
      ].filter(Boolean);
      if (effect.display) hasDisplay = true;
      result.push(...viewEvidence(c, states, quotedSamples, b));
      const label = b ? [b.outcome.result, b.outcome.response?.definition].filter(Boolean).join(" · ")
        : effect.to || effect.display || effect.sideEffects.length ? t("直接効果", "Direct effects") : t("工程", "Step");
      const key = "outcomes-" + c.prefix + "-" + c.id(a.location);
      const title = first ? '<b id="' + key + '">' + action + '</b>' : action;
      const anchor = "outcome-" + c.prefix + "-" + c.id(effect);
      const line = c.id(effect).split("-l")[1];
      remember(effect, anchor, line);
      const step = p ? [c.ref(p.step, stepName(p))] : [t("その他の場合", "Otherwise")];
      if (p && !seen.has(p)) {
        if (b) remember(p.step, anchor, line);
        seen.add(p);
        step.push(callKind(c, p));
        if (p.step.when.length || p.step.skipWhen.length) step.push(t("実行条件あり", "Conditional"));
        for (const { input, validations } of p.receives) {
          if (input.key === "validation") step.push(validations.length === 1 ? c.ref(validations[0]) : c.refs(input.value));
        }
      }
      rows.push([['<span id="' + anchor + '">' + title + '</span>', from, ...(first ? triggers : [])].join("<br>"),
        step.join("<br>"), c.ref(effect, label) + " · L" + line,
        result.join("<br>") || t("効果の詳細を参照", "See details")]);
      first = false;
    }
    for (const p of a.steps) {
      const s = p.step;
      if (!p.branches.length || s.to || s.display || s.target || s.sideEffects.length) add(p);
      for (const b of p.branches) add(p, b);
    }
    for (const b of a.otherwise) add(undefined, b);
  }
  if (!rows.length) return "";
  return '<h3>' + t("結果早見表", "Outcome index") + '</h3>' +
    '<p class="meta">' + t("起点は操作の先頭行、通信の種類と検証は工程の先頭行に示します。工程名から通信・引数・検査へ、分岐から結果の詳細へ移動できます。L は原文行です。親の条件は配置ごとに第2節で確認してください。",
      "Triggers appear on the first row of each action, call types and validations on the first row of each step. Follow a step for calls, parameters and checks, or a case for its effects. L marks source lines. See §2 for parent conditions by placement.") +
    (hasDisplay ? t(" 表示指定は標準図には未適用です。", " Display instructions do not apply to standard views.") : "") + '</p>' +
    table([t("操作・開始状態・起点", "Action / from / triggers"), t("工程", "Step"), t("分岐", "Case"), t("結果・表示指定", "Result / explicit display")],
      rows, [28, 22, 18, 32]);
}

// State examples can include other viewports and scenarios without this
// trigger. Group only figures with the same viewport and placement status.
function startingFigures(c: HandoffContext, action: ReaderAction, state: string) {
  const { t } = c;
  const groups = new Map<string,string[]>();
  c.doc.views.forEach(({ view, documentPreview: surface },i) => {
    if (view.stateName !== state) return;
    const placements = [...surface.placements,...surface.previewOverlays];
    const triggers = placements.flatMap(p => p.triggers.filter(a => a.actionId === action.id));
    const status = !action.bindings.length ? "" : !triggers.length ? t("起点の項目は未配置","Trigger not placed")
      : triggers.some(a => a.visibleInPreview) ? t("表示中の起点あり","Visible trigger present")
      : t("起点は非表示","Trigger hidden");
    const key = [esc(view.viewport),status].filter(Boolean).join(" · ");
    const links = groups.get(key) ?? [];
    links.push(link(figureId(c,i),figureName(c,i)));
    groups.set(key,links);
  });
  return [esc(state),...Array.from(groups,([label,links]) => label + " " + links.join(" "))].join("<br>");
}

function origins(c: HandoffContext, a: ReaderAction) {
  const { t } = c;
  const rows = a.bindings.map(({ element, item, explicitEvent, previewEvent, location }) => {
    const label = item?.label ?? element.properties.label;
    return [c.ref(element, element.id) + (label ? " · " + esc(label) : ""),
      esc(explicitEvent ?? t("指定なし", "Unspecified")), esc(previewEvent), c.source(location)];
  });
  for (const event of a.events) rows.push([t("イベント", "Event"), esc(event.event), "—", c.source(event)]);
  const forms = a.formSubmissions.map(({ group, submit }) =>
    '<p class="form-submit"><b>' + t("フォーム送信の指定", "Form submission binding") + '</b>　' +
    c.ref(group, group.id + ".submit") + " · " + c.source(submit) + '</p>').join("");
  return '<p class="starts"><b>' + t("開始状態", "From") + '</b>　' + starts(c, a) +
    (a.steps.length || a.otherwise.length ? " · " + link("outcomes-" + c.prefix + "-" + c.id(a.location), t("起点の条件と結果", "Trigger conditions and outcomes")) : "") + '</p>' + forms +
    (rows.length ? table([t("起点", "Trigger"), t("明示イベント", "Explicit event"),
      t("プレビュー", "Preview"), t("原文", "Source")], rows, [32, 23, 20, 25])
      : forms ? "" : '<p>' + t("項目・イベントからの起点指定なし", "No element or event binding specified") + '</p>');
}

function decision(c: HandoffContext, p: ReaderStep) {
  const { t } = c;
  const { step, guard, request } = p;
  if (!request && !step.when.length && !step.skipWhen.length) return "";
  const d = guard.decision;
  const status = d.status === "unknown" ? t("保留", "Pending") + " · " + esc(d.reason)
    : d.value ? t("実行", "Run") : t("スキップ", "Skip");
  const scope = guard.state ? esc(guard.state) : t("状態未指定", "state unspecified");
  return '<p class="note">' + t("条件の判定例（入力・行データ未供給）", "Guard example (no supplied controls or rows)") +
    " · " + scope + " · " + status + (request ? " · " + t("要求引数 ", "Request parameters ") + request.arguments.length : "") + '</p>';
}

function parameterStatus(c: HandoffContext, p: ReaderStep, n: number) {
  const { t } = c;
  const param = p.request?.parameters.find(x => x.line === n);
  if (!param) return "";
  const status = param.status === "send" ? t("送信", "Send") : param.status === "omitted" ? t("省略", "Omit")
    : param.status === "skipped" ? t("工程をスキップ", "Step skipped") : t("保留", "Pending");
  if (param.status === "blocked") {
    const id = /^Missing or invalid control (E-[^.]+)\.(?:value|checked)$/u.exec(param.reason)?.[1];
    if (id) {
      const matches = c.doc.composed.elements.filter(e => e.id === id);
      const why = matches.length === 1 ? t("この判定例では入力値を指定していません", "No control value supplied for this example")
        : t("参照する項目を特定できません", "Control reference cannot be resolved");
      return " · " + why;
    }
  }
  return ' · <b>' + status + '</b> ' + esc("value" in param ? JSON.stringify(param.value) : param.reason);
}

function terms({ t }: HandoffContext) {
  return new Map(Object.entries({
    request: t("要求", "Request"), method: t("方式", "Method"), path: t("パス", "Path"),
    params: t("引数", "Parameters"), "send when": t("送信条件", "Send when"),
    receive: t("受信", "Receive"), response: t("応答", "Response"), validation: t("検証", "Validation"),
    server: t("サーバー処理", "Server call"), input: t("入力", "Input"), result: t("結果", "Result"),
    state: t("遷移後の状態", "Destination state"), navigate: t("遷移先の画面", "Destination screen"),
    "after initial display": t("初期表示後", "After initial display"), route: t("経路", "Route"),
    "error code": t("エラーコード", "Error code"), "business rule": t("業務規則", "Business rule"),
    when: t("実行条件", "Run when"), "skip when": t("省略条件", "Skip when"),
    parallel: t("並列グループ", "Parallel group"), resolve: t("集約対象", "Resolve group"),
    save: t("保存", "Save"), restore: t("復元", "Restore"), discard: t("破棄", "Discard"),
    consume: t("復元して消費", "Consume"), display: t("表示指定", "Explicit display"),
    target: t("対象", "Target"), message: t("文言", "Message"), element: t("表示項目", "Element"),
    partial: t("部分画面", "Partial"), description: t("説明", "Description"), effects: t("効果", "Effects")
  }));
}

function ruleReferenceLabels({ doc, t }: HandoffContext) {
  const messages = messagesForLocale(t("ja", "en"));
  const labels = new Map<number, string>();
  const details = [
    ["when", messages.businessRuleCheckWhen],
    ["passed", messages.businessRuleCheckPassed],
    ["violation", messages.businessRuleCheckViolation]
  ] as const;
  // These lines come from the local definition, since each source file has its own line numbers.
  for (const action of doc.definition.actions) {
    for (const step of action.processSteps) {
      for (const owner of [step, ...step.outcomes]) {
        for (const check of owner.checks ?? []) {
          labels.set(check.line, messages.businessRuleDirectCheck);
          for (const [key, label] of details) {
            const location = check.detailLocations?.[key];
            if (location) labels.set(location.line, label);
          }
        }
      }
      for (const outcome of step.outcomes) {
        for (const reference of outcome.includesViolations ?? []) {
          labels.set(reference.line, messages.businessRuleIncludesViolation);
        }
      }
    }
  }
  return labels;
}

function connections(c: HandoffContext, a: ReaderAction, p: ReaderStep) {
  const related = a.steps.filter(other => p.step.parallelGroup && other.step.resolveGroup === p.step.parallelGroup
    || p.step.resolveGroup && other.step.parallelGroup === p.step.resolveGroup);
  const links = related.map(other => c.ref(other.step, stepName(other)));
  for (const r of p.receives) {
    for (const sender of r.sources) links.push(c.ref(sender.location, sender.action + "." + sender.marker));
    for (const validation of r.validations) links.push(c.ref(validation, validation.id));
  }
  return links.length ? '<p>' + c.t("関連工程・検証", "Related steps and validations") + " · " + links.join(" / ") + '</p>' : "";
}

// Keep the original order, including direct effects after a case, author notes
// and unknown extension properties. Only semantic records determine links and flow.
export function actionDetails(c: HandoffContext, returns: Map<string, string[]>, backlinks: Map<string, string[]>, screens?: ReaderDocument[]): string {
  const { t, doc } = c;
  if (!doc.definition.actions.length) return "";
  const labels = terms(c);
  const messages = messagesForLocale(t("ja", "en"));
  const supersession = buildRequestSupersessionTrace(doc.composed);
  const rowDetails = createRowActionDetailsPresenter(doc.composed, doc.views.map(view => view.view), messages, esc, location => c.source(location));
  const fieldValidationTrace = buildFieldValidationTrace(doc.definition);
  const sequenceStartLines = new Map(Array.from(fieldValidationTrace.byStep.values())
    .filter(sequences => sequences.length)
    .map(sequences => [sequences[0].sequence.location.line, sequences] as const));
  const ruleLabels = ruleReferenceLabels(c);
  const parts: string[] = [];
  let rows: string[][] = [];
  function flush() {
    if (!rows.length) return;
    parts.push(table([t("項目", "Item"), t("条件・処理・結果", "Conditions, operations and effects"),
      t("原文行", "Line")], rows, [27, 63, 10]));
    rows = [];
  }
  const definitions = new Map(doc.definition.actions.map(a => [a.location.line, a]));
  let action: ReaderAction | undefined;
  let step: ReaderStep | undefined;
  let branch: ReaderBranch | undefined;
  function isSupersessionDeclaration(line: number) {
    return step?.step.supersedeRequestsIn?.location.line === line;
  }

  function sourceLabel(key: string, line: number) {
    if (isSupersessionDeclaration(line)) return messages.requestSupersessionScope;
    if (step?.step.rowFrom?.location.line === line) return messages.rowFromOrigin;
    if (key === "match by") return messages.displayMatchBy;
    return ruleLabels.get(line) ?? labels.get(key) ?? key;
  }

  function renderValue(row: ReaderSourceLine) {
    const n = row.line;
    const value = row.value ?? row.raw;
    const transfer = doc.definition.transfers?.find(op => op.line === n);
    if (transfer && screens?.includes(doc)) return link("transfer-" + screens.indexOf(doc) + "-" + n,value);
    if (transfer && !c.model.index && transfer.operation !== "save" && transfer.endpoint.split(".")[0] !== doc.definition.screen.id)
      return esc(value) + " · " + t("この一冊では公開元の画面は照合範囲外です","The publishing screen is outside the scope of this document");
    const received = step?.receives.find(r => r.input.location.line === n);
    if (received?.sources.length) return received.sources.map(sender => c.ref(sender.location,value)).join(" / ");
    if (received?.input.key === "validation") return [c.refs(value), validationEvidence(c, received)].filter(Boolean).join("<br>");
    const owner = branch?.outcome ?? step?.step;
    if (step?.step.rowFrom?.location.line === n) return rowDetails.origin(step.step);
    if (owner?.display?.propertyLocations["match by"]?.[0]?.line === n) {
      return rowDetails.match(owner.display, t("一致したすべての行に表示", "Display on all matching rows"));
    }
    const transition = (branch ?? step?.direct)?.transitions.filter(edge => edge.location.line === n);
    if (transition?.length) {
      const from = transition.map(edge => esc(edge.from)).join(" / ");
      const to = transition[0].to;
      const target = row.key === "state" ? esc(to) + " " + c.figures(to) : c.refs(to);
      return from + " → " + target;
    }
    if (owner?.propertyLocations.state?.some(l => l.line === n)) return esc(value) + " " + c.figures(value);
    if (action?.starts.some(s => s.location?.line === n)) return startingFigures(c,action,value);
    const flow = branch?.outcome.flowDirectives.find(f => f.location.line === n);
    if (flow) return "<b>" + flowLabel(c, flow.value) + "</b> (" + flow.value + ")";
    if (row.kind === "code") return '<code style="white-space:pre-wrap">' + esc(row.raw) + '</code>';
    const display = owner?.display;
    if (display && (display.element || display.message || display.target || display.partial) && display.location.line === n) {
      return c.refs(value) + " " + link("display-" + c.prefix + "-" + c.id(display), t("表示先と内容を確認", "See display details"));
    }
    return c.refs(value) + (step ? parameterStatus(c, step, n) : "");
  }

  const grids = proseTables(c, true);
  for (let index = 0; index < doc.source.lines.length; index++) {
    const row = doc.source.lines[index];
    if (row.sectionKind !== "Actions" || row.kind === "blank" || row.kind === "comment") continue;
    const grid = grids.get(index);
    if (grid) {
      flush();
      parts.push(grid.html);
      index += grid.count - 1;
      continue;
    }
    const n = row.line;
    const sequences = sequenceStartLines.get(n);
    if (sequences) {
      flush();
      parts.push(renderFieldValidationSequences(sequences, key => messages[key], {
        validationLink: (validation, name) => c.ref(validation, name)
      }));
    }
    const id = esc(c.line(n));
    const back = (backlinks.get(c.line(n)) ?? []).join(" / ");
    const definition = definitions.get(n);
    if (row.kind === "heading" && (row.depth ?? 0) <= 3) {
      action = definition && doc.actions.find(a => a.location === definition.location);
      step = undefined;
      branch = undefined;
    }
    if (definition && action) {
      flush();
      parts.push('<h3 id="' + id + '" data-action="' + esc(action.id) + '">' + esc(row.value) + ' <span class="meta">' +
        c.source(row) + '</span></h3>', origins(c, action));
      continue;
    }
    if (row.kind === "heading" && row.depth === 2) {
      flush();
      parts.push('<p class="note" id="' + id + '">' +
        t("工程名は説明です。通信は明示した指定だけを示し、実行や値の保持は保証しません。工程は記載順です。並列処理の完了順や、各分岐に必ず到達することは示しません。",
          "Step names describe intent. Only declared calls are shown. Execution and value retention are not guaranteed. Steps follow declaration order. Parallel completion order and branch reachability are not implied.") + '</p>');
      continue;
    }
    if (row.kind === "heading" && row.depth === 4) {
      flush();
      step = action?.steps.find(p => p.step.location.line === n);
      branch = undefined;
      const heading = row.value === "From" ? t("開始状態と図", "Starting states and figures")
        : row.value === "Otherwise" ? t("その他の場合（操作全体）", "Otherwise (entire action)")
        : step ? stepName(step) : row.value;
      parts.push('<h4 id="' + id + '">' + esc(heading) + ' <span class="meta">' + c.source(row) + '</span></h4>');
      if (step && action) {
        parts.push(back, connections(c, action, step), decision(c, step));
        const entry = supersession.get(step.step);
        if (entry) {
          const rows = requestSupersessionRows(entry, messages, process => c.ref(process.step, requestProcessLabel(process)));
          parts.push('<div class="request-supersession">' +
            table([t("項目", "Item"), t("条件・処理・結果", "Conditions, operations and effects")],
              rows.map(([heading, value]) => [esc(heading), value]), [27, 73]) + '</div>');
        }
      }
      continue;
    }
    if (branch && step && n > doc.source.lines[branch.outcome.location!.line - 1].endLine) branch = undefined;
    const next = (step?.branches ?? action?.otherwise)?.find(b => b.outcome.location?.line === n);
    if (next) {
      branch = next;
      flush();
      parts.push('<h5 id="' + id + '" data-case="' + esc([step?.step.marker, next.outcome.result].filter(Boolean).join(" · ")) + '">' + (step ? c.ref(step.step, stepName(step)) : t("その他の場合", "Otherwise")) + ' · ' +
        t("分岐 ", "Case ") + esc(next.outcome.result) + ' <span class="meta">' + c.source(row) + '</span> · ' + back + '</h5>');
      continue;
    }
    const parent = row.parentLine && doc.source.lines[row.parentLine - 1];
    const key = row.key === "group" ? step?.step.resolveGroup ? "resolve" : "parallel" : row.key;
    const label = parent && parent.key === "params" ? row.key : key ? sourceLabel(key, n)
      : row.kind === "item" ? t("指定", "Directive") : row.kind === "code" ? t("コード", "Code") : row.kind === "prose" ? t("説明", "Description") : "—";
    const prefix = parent && parent.key && parent.key !== "case"
      ? esc(sourceLabel(parent.key, parent.line)) + " / " : "";
    rows.push(['<span id="' + id + '">' + prefix + esc(label) + '</span>', [renderValue(row), ...(returns.get(c.line(n)) ?? [])].join("<br>"), "L" + n]);
  }
  flush();
  return parts.join("");
}
