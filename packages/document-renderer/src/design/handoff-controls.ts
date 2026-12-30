import { validationRuleTargets, type MarkVSpecRenderOptions, type ReaderDocument, type MarkVSpecElement } from "@markvspec/core";
import { esc, type HandoffContext } from "./handoff-common.js";

type Control = Parameters<NonNullable<MarkVSpecRenderOptions["renderControl"]>>[0];

export function masked(e: MarkVSpecElement) {
  return String(e.properties.type).trim().toLowerCase() === "password";
}

// Keep the source and the displayed value separate. A declaration (including
// the submitted value of a checkbox) is not evidence of selection.
function field(t: HandoffContext["t"], control: Control) {
  const {element:e, disabled, caption, origin, unusedSample, selected, checked, rowChecked, repeatChoice, placeholder, hint} = control;
  const {type,properties:p} = e;
  const secret = masked(e);
  const initial = p["initial value"];
  const raw = p.value;
  const reference = typeof raw === "string" && /^(?:E-.+\.value|model\.\S+|\$\{.+\})$/u.test(raw) ? raw : "";
  const choice = ["Select","MultiSelect","RadioGroup","CheckboxGroup"].includes(type);
  const file = type === "FileUpload" || type === "FileInput";
  const toggle = rowChecked || checked !== undefined;
  const unknown = origin === "unknown" || (reference && (origin === "none" || origin === "value" && control.value === reference));
  const empty = t("空文字","Empty string");
  const unspecified = t("値の指定なし","Value unspecified");
  const unresolved = t("未評価","Not evaluated");
  const mask = t("マスク","Masked");
  const sources = {
    initial: t("初期値", "Initial value"), sample: t("サンプル", "Sample"),
    override: t("表示例の値", "Example value"), resolved: t("参照結果", "Resolved value"),
    unknown: unresolved, value: t("値", "Value"), none: unspecified
  };
  const value = (text: string | true) => text === "" ? empty : secret ? "•••• " + mask : String(text);
  const line = (key:string, text?:string) => '<span class="control-line"><b>' + esc(key) + '</b>' +
    (text !== undefined ? ' <bdi>' + esc(text) + '</bdi>' : '') + '</span>';
  const typeName = [type, p.type, secret && mask,
    type === "DateInput" && t("日付を手入力","Enter date"),
    type === "DatePicker" && t("日付を選択","Pick date")].filter(Boolean).join(" · ");
  const selection = (on:boolean) => on ? t("選択済み","Selected") : t("未選択","Not selected");
  const detail:string[] = [];
  const sketch:string[] = [];
  const notes:string[] = [];
  function box(state:"on" | "off" | "unknown") {
    return '<span class="field-check ' + state + '" aria-hidden="true">' +
      (state === "unknown" ? "?" : type === "Switch" ? "●" : state === "on" ? "✓" : "") + '</span>';
  }
  if (reference && !secret) detail.push(line(t("参照式","Reference"),reference));
  if (initial !== undefined && (toggle || origin !== "initial")) detail.push(line(sources.initial,value(initial)));
  if (repeatChoice) {
    const mode = repeatChoice.multiple === undefined ? t("選択方式は未評価", "Selection mode not evaluated")
      : repeatChoice.multiple ? t("複数選択", "Multiple selection") : t("単一選択", "Single selection");
    sketch.push(line(mode));
    detail.push(line(mode));
    const mapping = e.choiceOptions;
    for (const [key, expression] of [
      ["multiple when", p["multiple when"]], ["options.src", mapping?.src], ["options.label", mapping?.label],
      ["options.value", mapping?.value], ["options.selected", mapping?.selected]
    ] as const) {
      if (typeof expression === "string") detail.push(line(key, expression));
    }
    if (!repeatChoice.options?.length) {
      const status = repeatChoice.options === undefined ? t("候補は未評価", "Options not evaluated") : t("候補なし", "No options");
      sketch.push(line(status));
      detail.push(line(status));
    }
    for (const option of repeatChoice.options ?? []) {
      const label = option.label === undefined ? t("表示名は未評価", "Label not evaluated") : value(option.label);
      const status = option.selected === undefined ? t("選択状態は未評価", "Selection not evaluated") : selection(option.selected);
      const modeClass = repeatChoice.multiple === false ? " field-option-radio" : "";
      const mark = repeatChoice.multiple === undefined ? "" : box(option.selected === undefined ? "unknown" : option.selected ? "on" : "off");
      sketch.push('<span class="field-option' + modeClass + '">' + mark + line(status, label) + '</span>');
      const id = option.id === undefined ? unresolved : value(String(option.id));
      detail.push(line(status, label), line(t("候補ID", "Option ID"), id));
    }
  } else if (toggle) {
    if (raw !== undefined && !reference) detail.push(line(sources.value,value(raw)));
    if (p.checked !== undefined) detail.push(line("checked",String(p.checked)));
    const known = rowChecked ? checked !== undefined : p.checked !== undefined || initial !== undefined;
    const status = known ? selection(checked === true) : rowChecked ? t("選択状態は未評価", "Selection not evaluated")
      : t("初期選択の指定なし","Initial selection unspecified");
    sketch.push(box(!known ? "unknown" : checked ? "on" : "off") + "<b>" + status + "</b>");
    detail.push(line(status));
  } else {
    const source = file && origin !== "none" ? sources[origin] + t("（ファイル選択には未適用）"," (not applied to file selection)") : sources[origin];
    const shown = unknown ? line(unresolved) : origin !== "none" ? line(source,value(control.value))
      : initial === "" ? "" : raw === "" ? line(sources.value,empty) : line(unspecified);
    if (file) {
      const status = line(t("ファイル選択の指定なし","File selection unspecified"));
      sketch.push(status);
      detail.push(status);
      if (hint) detail.push(line(t("補足","Hint"),hint));
    } else {
      notes.push(unknown ? unresolved : origin !== "none" ? source : initial === "" ? sources.initial
        : raw === "" ? sources.value : unspecified);
      const visible = unknown ? undefined : origin !== "none" ? value(control.value)
        : initial === "" || raw === "" ? empty : undefined;
      if (visible !== undefined && (!(type.endsWith("Group") || type === "MultiSelect")
        || !selected.size || [...selected].some(v => !e.selectOptions.some(o => o.label === v)))) {
        sketch.push("<bdi>" + esc(visible) + "</bdi>");
      }
    }
    if (shown && (!file || origin !== "none")) detail.push(shown);
    if (placeholder) {
      const example = line(t("入力例","Placeholder"),placeholder);
      detail.push(example);
      if (!file && (unknown || !control.value)) sketch.push("<i>" + example + "</i>");
    }
    if (choice) {
      const known = !unknown && (origin !== "none" || initial === "" || raw === "");
      if (!e.selectOptions.length) {
        const none = line(t("候補の記載なし","No options listed"));
        detail.push(none);
        sketch.push(none);
      } else if (!known || !e.selectOptions.some(o => selected.has(o.label))) {
        const status = line(!known ? t("選択不明","Selection unknown") : t("選択候補なし","No option selected"));
        sketch.push(status);
        detail.push(status);
      }
      for (const option of e.selectOptions) {
        const status = !known ? t("候補","Option") : selection(selected.has(option.label));
        const item = line(status,option.label || empty);
        detail.push(item);
        if (type.endsWith("Group") || type === "MultiSelect") {
          const check = box(!known ? "unknown" : selected.has(option.label) ? "on" : "off");
          sketch.push('<span class="field-option">' + check + item + '</span>');
        }
      }
    }
  }
  // The element declaration and the scenario are independent. A reference
  // may prevent both from supplying the value shown in this drawing.
  if (p.sample !== undefined && (toggle || origin !== "sample")) {
    detail.push(line(t("未適用の要素サンプル","Declared sample not applied"),value(p.sample)));
  }
  if (unusedSample !== undefined) detail.push(line(t("図に未適用のサンプル","Sample not applied"), value(unusedSample)));
  for (const key of ["source","src","required","min","max","step","accept","multiple","format"]) {
    if (p[key] !== undefined) detail.push(line(key,String(p[key])));
  }
  for (const rule of e.inputRules) detail.push(line(rule.key,rule.value));
  if (e.propertyMetadata.value?.source) detail.push(line("source",e.propertyMetadata.value.source));
  const head = line(typeName,disabled ? t("無効","Disabled") : undefined);
  const summary = '<span class="field-kind">' + head + (notes.length ? ' · ' + esc(notes.join(" · ")) : "") + ' </span>';
  return { head, caption, sketch:summary + '<span class="field-value">' + sketch.join("") + '</span>', detail:detail.join("") };
}

export function drawingControls(t:HandoffContext["t"]) {
  const fields:ReturnType<typeof field>[] = [];
  function render(control:Control) {
    const {element, classes, disabled} = control;
    const item = field(t,control);
    const index = fields.push(item)-1;
    return `<span class="${esc(classes)} control-text" data-mm-id="${esc(element.id)}" data-mm-field="${index}"${disabled ? ' aria-disabled="true"' : ''}>${item.sketch}</span>`;
  }
  return {fields,render};
}

export function fieldReferences(c:HandoffContext, doc:ReaderDocument, e:MarkVSpecElement) {
  const links:string[] = [];
  for (const v of doc.composed.validations) {
    const targets = [v.properties.target,v.properties.input,...v.rules.flatMap(validationRuleTargets)].flat();
    if (targets.some(x => x?.split(".")[0] === e.id) || e.validations.includes(v.id)) {
      links.push(c.ref(v,[v.id,...v.rules.map(rule => rule.name)].join(" · ")));
    }
  }
  for (const form of doc.composed.formGroups) {
    if (form.fields.some(f => f.elementId === e.id)) links.push(c.ref(form,form.id));
  }
  return links.join(" · ");
}
