import type { MarkVSpecRenderOptions } from "@markvspec/core";
import { esc, type HandoffContext } from "./handoff-common.js";

// Use document text even for short values. Native controls may truncate inside
// their shadow DOM and a single select may silently select its first option.
export function drawingControl(t: HandoffContext["t"]): NonNullable<MarkVSpecRenderOptions["renderControl"]> {
  const sources = {
    initial: t("初期値", "Initial value"), sample: t("サンプル", "Sample"),
    override: t("表示例の値", "Example value"), resolved: t("参照結果", "Resolved value"),
    unknown: t("未評価", "Not evaluated"), value: t("値", "Value"), none: t("値の指定なし", "Value unspecified")
  };
  function line(label: string, text?: string) {
    return '<span class="control-line"><b>' + label + '</b>' +
      (text ? ' <bdi>' + esc(text) + '</bdi>' : '') + '</span>';
  }
  return ({element, classes, disabled, caption, value, origin, unusedSample, selected, checked, placeholder, hint}) => {
    const raw = element.properties.value;
    const reference = typeof raw === "string" && /^(?:E-.+\.value|model\.\S+|\$\{.+\})$/u.test(raw) ? raw : "";
    const file = element.type === "FileUpload" || element.type === "FileInput";
    const rows: string[] = [];
    const onlyReference = reference && ((origin === "value" && value === reference) || origin === "none");
    if (caption && (file || checked !== undefined || element.type.endsWith("Group"))) {
      rows.push('<span class="control-line">' + esc(caption) + '</span>');
    }
    if (reference) rows.push(line(t("参照式","Reference"), reference));
    if (checked !== undefined) {
      if (typeof raw === "string" && !reference) rows.push(line(t("値","Value"), raw));
      if (element.properties.checked === undefined && element.properties["initial value"] === undefined) {
        rows.push(line(t("初期選択の指定なし","Initial selection unspecified")));
      } else {
        rows.push(line(checked ? t("選択済み","Selected") : t("未選択","Not selected")));
      }
    } else {
      if (file) rows.push(line(t("ファイル選択の指定なし","File selection unspecified")));
      if (!onlyReference && !(file && origin === "none")) {
        const source = file ? sources[origin] + t("（ファイル選択には未適用）", " (not applied to file selection)") : sources[origin];
        rows.push(line(source, origin === "unknown" ? undefined : value));
      }
      if (placeholder) rows.push(line(t("プレースホルダー","Placeholder"), placeholder));
      if (file && hint) rows.push(line(t("補足","Hint"), hint));
      for (const option of element.selectOptions) {
        const status = onlyReference || origin === "unknown" || origin === "none" ? t("候補","Option")
          : selected.has(option.label) ? t("選択済み","Selected") : t("未選択","Not selected");
        rows.push(line(status, option.label));
      }
    }
    if (unusedSample !== undefined) rows.push(line(t("図に未適用のサンプル","Sample not applied"), unusedSample));
    if (disabled) rows.push(line(t("無効","Disabled")));
    return `<span class="${esc(classes)} control-text" data-mm-id="${esc(element.id)}"${disabled ? ' aria-disabled="true"' : ''}>${rows.join("")}</span>`;
  };
}
