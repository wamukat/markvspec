import { parseMarkVSpec } from "@markvspec/core";
import { receiptDom } from "./receipt-dom.js";

// Paths are scoped to the reader's decision, never a search over the whole document.
// Arrays retain order and multiplicity, including duplicate headings, effects and links.
type Facts = Record<string, string[]>;
const clean = (text: string) => text.replace(/\s+/g, " ").trim();

// case.response mixes codes and references with authored prose. A changed
// code or ID affects the contract. The meaning of wording around the same
// tokens, including negation and conjunctions, requires independent review.
function responseNeedsReview(before: string[], after: string[]): boolean {
  if (before.length !== 1 || after.length !== 1 || !before[0] || !after[0]) return false;
  // Match whole references first. A hyphen outside a reference can separate
  // prose from a status code. Only HTTP status families are case-insensitive.
  const token = /\b(?:(?:A|E|F|L|R|V|SCR|ERR|TPL|PRT)-[\w-]+(?:\.[\w-]+)*|[A-Z]+\d+|\d[xX]{2}|\d+)\b/g;
  const tokens = (text: string) => (text.match(token) ?? [])
    .map(value => /^\d[xX]{2}$/.test(value) ? value.toLowerCase() : value)
    .sort();
  return JSON.stringify(tokens(before[0])) === JSON.stringify(tokens(after[0]));
}

export function ordinaryFacts(html: string): Facts {
  const $ = receiptDom(html);
  const facts: Facts = Object.create(null);
  const add = (path: string, text: string) => (facts[path] ??= []).push(clean(text));
  const links = (root: ReturnType<typeof $>, path: string) => {
    for (const node of root.find("a, [data-mm-ref-id]")) {
      const a = $(node);
      add(path + "/links", [a.text(), a.attr("href"), a.attr("data-mm-ref-id")].join(" → "));
    }
  };
  for (const node of $("article.action-detail")) {
    const card = $(node);
    const title = clean(card.find("h3").first().text());
    const action = title.split(" ")[0];
    add("actions", action);
    add(action + "/title", title);
    const nameFields: Record<string, string> = {
      "要素の表示名": "trigger", "Element label": "trigger", "フォーム名": "form", "Form name": "form"
    };
    for (const label of card.find("dt")) {
      const row = $(label).next("dd");
      if (row.find(".process-flow").length) continue;
      const key = clean($(label).text());
      if (nameFields[key]) {
        // Preserve the separate name rows as a structural check even when
        // the paired values match the old inline format.
        add(action + "/" + nameFields[key] + "-label", row.text());
        continue;
      }
      const field = ({
        "受信元": "source", "Response source": "source",
        "トリガー": "trigger", Trigger: "trigger", "開始状態": "from", "Start state": "from",
        "遷移元": "from", From: "from", // v0.9.2 labels for the same source states
        "フォーム送信": "form", "Form submission": "form", "概要": "prose", Overview: "prose",
        "備考": "notes", Notes: "notes"
      } as Record<string, string>)[key] ?? key;
      if (field === "trigger" || field === "form") {
        const lines = row.clone();
        lines.find("br").replaceWith("\n");
        const values = lines.text().split("\n").filter(text => text.trim());
        // A name belongs only to the immediately preceding ID.event, never
        // to the nth named control or a reference elsewhere in the document.
        const next = row.next("dt");
        if (values.length === 1 && nameFields[clean(next.text())] === field) {
          add(action + "/" + field, next.next("dd").text() + " " + values[0]);
        } else {
          for (const line of values) add(action + "/" + field, line);
        }
      } else {
        add(action + "/" + field, row.text());
      }
    }
    links(card, action);
    for (const process of card.find(".process-step-card")) {
      const step = $(process);
      const heading = clean(step.find(".process-card-title").text());
      const id = heading.split(" ")[0];
      const path = action + "/" + id;
      add(action + "/steps", id);
      add(path + "/title", heading);
      const group = step.closest("[data-process-group]");
      if (group.length) {
        add(path + "/group", group.attr("data-process-group")!);
        add(path + "/group-label", group.children(".process-card-header").text());
      }
      // Ordinary case tables and the prior list share one position-based
      // contract. Inspect the rendered field names, not producer metadata.
      for (const table of step.children("table.process-case")) {
        const branch = $(table);
        const result = clean(branch.find("thead strong").text());
        add(path + "/cases", result);
        const key = path + "/" + result;
        for (const line of branch.children("tbody").children("tr")) {
          const field = clean($(line).children("th").text());
          const value = clean($(line).children("td").text());
          switch (field) {
            case "Response condition": case "応答条件": add(key + "/case-response", value); break;
            case "description": case "説明": add(key + "/description", field + ": " + value); break;
            case "set state": case "navigate to": add(key, "effect " + field + " " + value); break;
            case "状態更新": add(key, "効果 set state " + value); break;
            case "画面遷移": add(key, "効果 navigate to " + value); break;
            case "Location": case "表示箇所": add(key + "/display", value); break;
            case "message": case "メッセージ": case "element": case "要素":
            case "Partial": case "partial": add(key + "/display", field + " " + value); break;
            default: add(key, field ? field + " " + value : value);
          }
        }
      }
      for (const item of step.children(".spec-effect-list").children("li")) {
        const row = $(item);
        const params = row.children(".process-params");
        if (params.length) {
          const previous = clean(row.prev("li").text());
          const prefix = /^(server|サーバ): /.test(previous) ? "server.params."
            : /^request\./.test(previous) ? "request.params." : "unknown.params.";
          add(path + "/parameters", params.find("thead").text());
          for (const tr of params.find("tbody tr")) {
            add(path + "/details", prefix + clean($(tr).children("th").text()) + ": " + clean($(tr).children("td").text()));
          }
          continue;
        }
        if (row.children(".process-result").length) {
          add(path + "/operation", clean(row.text()).replace(/^(Result|結果):/, "result:"));
          continue;
        }
        const name = clean(row.clone().children("ul").remove().end().text());
        if (name === "ケース" || name === "Case") {
          for (const branch of row.children("ul").children("li")) {
            const result = clean($(branch).children("strong").text());
            add(path + "/cases", result);
            for (const effect of $(branch).children("ul").children("li")) {
              const li = $(effect);
              const key = path + "/" + result;
              if (li.children("ul").length) {
                add(key, li.clone().children("ul").remove().end().text());
                for (const field of li.children("ul").children("li")) add(key + "/display", $(field).text());
              } else {
                const text = clean(li.text());
                const response = /^(?:応答条件|Response condition|レスポンス|response)(?:\s+|$)/.exec(text);
                if (response) add(key + "/case-response", text.slice(response[0].length));
                else add(key + (/^(説明|description):/.test(text) ? "/description" : ""), text);
              }
            }
          }
        } else {
          add(path + "/operation", name);
          for (const detail of row.find("li")) {
            const source = $(detail).children(".process-source-name");
            if (source.length) add(path + "/source-name", source.text());
            add(path + "/details", $(detail).clone().children("ul,.process-source-name").remove().end().text());
          }
        }
      }
    }
  }
  for (const heading of $(".doc-section > h2")) add("sections", $(heading).text());
  links($(".toc-inline"), "contents");
  for (const chart of $(".mermaid-source")) {
    add("state-flow/chart", $(chart).text().split("\n").filter(line => !line.trim().startsWith("classDef ")).join(" "));
  }
  for (const section of $(".doc-section:has(> h2), .state-comparison")) {
    const root = $(section);
    const key = root.hasClass("state-comparison") ? "comparison" :
      root.children("h2").attr("id") ?? clean(root.children("h2").text());
    for (const [i, table] of root.find("table:not(.process-case)").toArray().entries()) {
      const view = $(table).closest(".state-screen-section").find(".state-view-anchor").attr("id");
      const path = [key, view, "table " + (i + 1)].filter(Boolean).join("/");
      const columns = $(table).find("thead tr").first().children().toArray().map(n => clean($(n).text()));
      for (const [j, row] of $(table).find("tr").toArray().entries()) {
        const line = path + "/row " + (j + 1);
        const id = $(row).find("[data-mm-ref-id]").first().attr("data-mm-ref-id");
        if (id && !view) add(key + "/" + id, $(row).text());
        if (id && view && ["必須", "Required"].includes(columns[2])) {
          const field = view + "/input/" + id;
          $(row).children().each((i, cell) => {
            add(field, columns[i] + "=" + $(cell).text());
            for (const block of $(cell).find(".spec-section")) {
              const label = clean($(block).children("strong").text());
              const kind = ["制約", "Constraints"].includes(label) ? "constraints" : "input";
              for (const item of $(block).find("li")) add(field + "/" + kind, $(item).text());
            }
          });
        }
        for (const cell of $(row).children("th,td")) {
          const field = $(cell);
          add(line, [field.attr("rowspan"), field.attr("colspan"), field.attr("data-region"), field.text()].join("|"));
          links(field, line);
        }
      }
    }
  }
  for (const node of $(".state-screen-section")) {
    const view = $(node);
    const key = view.find(".state-view-anchor").attr("id") ?? "missing anchor";
    add("figures", key);
    add(key + "/heading", view.find(".state-screen-heading").text());
    for (const ref of view.find(".scenario-cases code")) add(key + "/cases", $(ref).text());
    const figure = view.find(".wireframe-section");
    links(figure, key);
    add(key + "/text", figure.text());
    for (const error of figure.find(".mm-field-error-message")) {
      const line = $(error);
      const target = line.closest("[data-mm-field-error-for]").attr("data-mm-field-error-for");
      const marker = line.find(".mm-marker");
      const message = line.clone().find(".mm-marker").remove().end().text();
      add(key + "/error/" + target + ".error", [marker.attr("data-mm-display-source"), marker.text(), clean(message)].join("|"));
    }
    for (const control of figure.find("[data-mm-id],.mm-field-error-message,.mm-marker,option,input,select,button,textarea")) {
      const el = $(control);
      const owner = el.closest("[data-mm-id],[data-mm-field-error-for]");
      const id = owner.attr("data-mm-id") ?? owner.attr("data-mm-field-error-for") ?? "figure";
      const attrs = ["data-mm-display-source", "disabled", "aria-disabled", "checked", "selected", "value",
        "type", "min", "max", "step", "placeholder", "multiple", "accept"];
      add(key + "/" + id, JSON.stringify([el.is(".mm-layout") ? "" : clean(el.text()), ...attrs.map(attr => el.attr(attr))]));
    }
  }
  return facts;
}

export function ordinaryChanges(before: Facts, after: Facts) {
  const issues: string[] = [], review: string[] = [];
  for (const path of new Set([...Object.keys(before), ...Object.keys(after)])) {
    const a = before[path] ?? [], b = after[path] ?? [];
    if (JSON.stringify(a) === JSON.stringify(b)) continue;
    const prose = path.endsWith("/case-response") ? responseNeedsReview(a, b) :
      /\/(prose|notes|description)$/.test(path) && a.length === b.length && b.every(Boolean);
    (prose ? review : issues).push(path + " " + JSON.stringify(a) + " → " + JSON.stringify(b));
  }
  return { issues, review };
}

// Build the contract from the frozen manuscripts, independently of the HTML
// generator. Do not use triggeredBy as the oracle: it can drop later receivers.
export function sourceIssues(source: string, facts: Facts, review: string[] = []) {
  const doc = parseMarkVSpec(source);
  const issues: string[] = [];
  const ja = doc.screen.frontMatter.locale === "ja";
  const expect = (key: string, values: string[]) => {
    if (JSON.stringify(facts[key] ?? []) !== JSON.stringify(values)) issues.push(key + " expected " + JSON.stringify(values));
  };
  const contains = (key: string, value: string) => {
    if (!facts[key]?.some(item => item.includes(value))) issues.push(key + " missing " + value);
  };
  const exact = (key: string, entry: string) => {
    if (facts[key]?.filter(value => value === entry).length !== 1) issues.push(key + " expected once " + entry);
  };
  // A changed explanation needs semantic review. Only an absent or empty
  // explanation is a structural omission. The same applies to a case description.
  const prose = (key: string, lines: string[]) => {
    if (!lines.length) return;
    const expected = clean(lines.join(" ").replaceAll("`", ""));
    const actual = (facts[key] ?? []).map(line => line.replace(/^(説明|description):\s*/, ""));
    if (actual.length !== 1 || !actual[0]) issues.push(key + " expected one explanation");
    else if (actual[0] !== expected) review.push(key + " " + expected + " → " + actual[0]);
  };
  const effect = (key: string, destination: string, navigation: boolean) => {
    exact(key, (ja ? "効果 " : "effect ") + (navigation ? "navigate to " : "set state ") + destination);
  };
  expect("actions", doc.actions.map(a => a.id));
  if (!facts.figures?.length) issues.push("missing state views");
  if (doc.diagnostics.length) issues.push("check source diagnostics: " + doc.diagnostics.map(d => d.code).join(", "));
  for (const a of doc.actions) {
    const controls = doc.elements.filter(e => e.properties.action === a.id);
    const events = doc.events.filter(e => e.actionId === a.id).map(e => e.event);
    const forms = doc.formGroups.filter(f => f.submit?.actionId === a.id);
    const receivers = a.processSteps.flatMap(s => s.receives.filter(r => r.key === "response").map(r => r.value));
    const triggers = [...events, ...controls.map(e =>
      (e.properties.label ? e.properties.label + " " : "") + e.id + "." + (e.properties["action event"] ?? "click")
    )];
    const sources = [...new Set(receivers)];
    if (triggers.length === 0 && sources.length === 1) triggers.push(sources[0]);
    expect(a.id + "/source", triggers.length ? [] : sources);
    for (const event of triggers) exact(a.id + "/trigger", event);
    if ((facts[a.id + "/trigger"]?.length ?? 0) !== triggers.length) issues.push(a.id + "/trigger count");
    expect(a.id + "/title", [a.id + " " + a.name]);
    expect(a.id + "/from", a.fromStates);
    expect(a.id + "/form", forms.map(f => (f.name ? f.name + " " : "") + f.id + ".submit"));
    expect(a.id + "/steps", a.processSteps.map(s => s.marker!));
    prose(a.id + "/prose", a.overview ?? []);
    prose(a.id + "/notes", a.notes ?? []);
    for (const step of a.processSteps) {
      const path = a.id + "/" + step.marker;
      expect(path + "/title", [step.marker + " " + step.name]);
      expect(path + "/group", step.parallelGroup ? [step.parallelGroup] : []);
      expect(path + "/cases", step.outcomes.map(o => o.result));
      const details = [...step.receives, ...step.details, ...step.results];
      for (const { key, value } of details) {
        const field = (key === "server" && ja ? "サーバ" : key) + ": " + value;
        const rows = [...facts[path + "/operation"] ?? [], ...facts[path + "/details"] ?? []];
        if (rows.filter(t => t === field).length !== 1) issues.push(path + " expected once " + field);
      }
      if (step.to) effect(path + "/operation", step.to, !!step.propertyLocations.navigate);
      for (const o of step.outcomes) {
        const branch = path + "/" + o.result;
        const condition = branch + "/case-response";
        const expected = o.response ? [clean(o.response.definition)] : [];
        if (responseNeedsReview(expected, facts[condition] ?? [])) prose(condition, expected);
        else expect(condition, expected);
        if (o.description) prose(branch + "/description", [o.description]);
        if (o.flow) exact(branch, ja ? (o.flow === "stop" ? "処理を停止" : "処理を継続") : o.flow + " process");
        if (o.to) effect(branch, o.to, !!o.propertyLocations.navigate);
        for (const ref of [...o.businessRules, ...o.errorCodes]) contains(branch, ref);
        const display = o.display;
        if (!display) continue;
        const destination = branch + "/display";
        if (display.target) exact(destination, display.target);
        if (display.partial) contains(destination, display.partial);
        if (display.element) {
          const el = doc.elements.find(e => e.id === display.element);
          if (el) {
            const label = (ja ? "要素 " : "element ") + el.id + " (" + el.type + ")";
            const text = [el.properties.text ?? (el.type === "Text" ? el.properties.value : undefined), el.properties.title, el.properties.message].filter(Boolean);
            exact(destination, [label, ...text].join(" — "));
          } else {
            contains(destination, display.element);
          }
        }
        if (display.message) {
          contains(destination, display.message);
          const id = display.message.split(".")[0];
          const definition = [...doc.rules, ...doc.validations].find(r => r.id === id);
          if (definition) {
            const p = definition.properties;
            for (const value of [p.marker, p.message ?? p.messages]) if (value) contains(destination, String(value));
          }
        }
      }
    }
  }
  // Resolve IDs in their owning definition, even if the same token occurs
  // elsewhere. Verify each scenario's field, label and message together.
  for (const [section, definitions] of [
    ["form-groups", doc.formGroups], ["validations", doc.validations],
    ["business-rules", doc.rules], ["error-codes", doc.errorCodes]
  ] as const) {
    for (const def of definitions) {
      const path = section + "/" + def.id;
      const p = def.properties;
      contains(path, String(p.marker));
      for (const key of ["target", "message", "messages", "check", "submit", "business rule", "display"]) {
        const value = p[key];
        if (value) contains(path, [value].flat().join(", "));
      }
      if ("fields" in def) for (const field of def.fields) contains(path, field.elementId);
      if ("rules" in def) for (const rule of def.rules) contains(path, rule.raw.replace(/:$/, ""));
    }
  }
  for (const viewport of new Set(doc.layoutGroups.map(group => group.viewport))) {
    const prefix = "view-" + doc.screen.id + "." + viewport + ".";
    for (const scenario of doc.previewScenarios) {
      const key = prefix + scenario.state + "." + scenario.name;
      contains("figures", key);
      const routes = Object.keys(facts).filter(p => p.startsWith("comparison/") && p.endsWith("/links"));
      if (routes.length && !routes.some(p => facts[p].includes(scenario.name + " → #" + key + " →"))) {
        issues.push(key + " missing comparison link");
      }
      expect(key + "/cases", scenario.cases.map(ref => ref.raw));
      for (const ref of scenario.cases) {
        const action = doc.actions.find(a => a.id === ref.actionId);
        const step = action?.processSteps.find(s => s.marker === ref.processMarker);
        const display = step?.outcomes.find(o => o.result === ref.caseName)?.display;
        if (!display?.message || !display.target) continue;
        const id = display.message.split(".")[0];
        const def = [...doc.validations, ...doc.rules].find(r => r.id === id);
        const field = key + "/error/" + display.target;
        if (def) expect(field, [id + "|" + def.properties.marker + "|" + (def.properties.message ?? def.properties.messages)]);
      }
    }
    for (const key of facts.figures ?? []) {
      if (!key.startsWith(prefix)) continue;
      for (const el of doc.elements) {
        if (!/Input$|^(Select|FileUpload|DatePicker|Textarea|Switch|Checkbox|CheckboxGroup|MultiSelect|RadioGroup)$/.test(el.type)) continue;
        const path = key + "/input/" + el.id;
        for (const attr of ["min", "max", "step", "accept"]) {
          if (el.properties[attr]) exact(path + "/constraints", attr + ": " + el.properties[attr]);
        }
        const constraints = path + "/constraints";
        if (el.properties.multiple) exact(constraints, "multiple");
        else if (facts[constraints]?.includes("multiple")) issues.push(path + " unexpected multiple");
        if (el.properties.type) exact(path + "/input", "type: " + el.properties.type);
        for (const rule of el.inputRules) exact(constraints, rule.raw);
        // The input table represents the element attribute. A validation-time
        // required rule is independently checked in the validation definition.
        const required = String(el.properties.required) === "true";
        exact(path, ja ? (required ? "必須=はい" : "必須=いいえ") : (required ? "Required=yes" : "Required=no"));
        const initial = el.properties["initial value"];
        if (initial && el.properties.value) exact(path + "/input", "value: " + el.properties.value);
        if (initial !== undefined) exact(path, (ja ? "値=" : "Value=") + initial);
      }
    }
  }
  if (doc.validations.some(v => v.id === "V-AgeRange")) contains("validations/V-AgeRange", "when: E-AgeInput.value is present");
  return issues;
}
