import { propertyString, renderMarkVSpecHtmlFragment, type MarkVSpecParseResult, type MarkVSpecRenderOptions } from "@markvspec/core/browser";
import { escapeHtml } from "./index.js";
import { appendHtmlBeforeClosingRootDiv } from "./design/preview-html-postprocess.js";

type Display = NonNullable<MarkVSpecParseResult["actions"][number]["outcomes"][number]["display"]>;

// Targetless dialogs and toasts have no layout slot. Render only the overlays
// selected by this scenario, with the same values and markers as its drawing.
export function appendDisplayOverlays(
  html: string,
  result: MarkVSpecParseResult,
  displays: readonly Display[],
  options: MarkVSpecRenderOptions
): string {
  const toasts: Array<{ elementId: string; html: string; placement: string }> = [];
  for (const { target, element: id } of displays) {
    if (target || !id) continue;
    const element = result.elements.find(item => item.id === id);
    if (element?.type !== "Dialog" && element?.type !== "Toast") continue;
    const fragment = renderMarkVSpecHtmlFragment(result, `element:${id}`, {
      ...options, includeConditionalContent: false, includeStyles: false
    });
    if (!fragment?.html) continue;
    if (element.type === "Dialog") {
      const overlay = `<div class="mm-modal-overlay" data-mm-display-modal="${escapeHtml(id)}"><div class="mm-modal-content">${fragment.html}</div></div>`;
      html = appendHtmlBeforeClosingRootDiv(html, overlay);
    } else {
      toasts.push({ elementId: id, html: fragment.html, placement: propertyString(element, "placement") || "top-right" });
    }
  }
  return toasts.length ? appendToastOverlays(html, toasts) : html;
}

function appendToastOverlays(
  html: string,
  toasts: Array<{ elementId: string; html: string; placement: string }>
): string {
  const groups = new Map<string, Array<{ elementId: string; html: string }>>();
  for (const toast of toasts) {
    const placement = normalizeToastPlacement(toast.placement);
    const group = groups.get(placement) ?? [];
    group.push({ elementId: toast.elementId, html: toast.html });
    groups.set(placement, group);
  }

  const overlays = [...groups.entries()]
    .map(([placement, group]) => {
      const items = group
        .map((toast) => `<div class="mm-toast-item" data-mm-display-toast="${escapeHtml(toast.elementId)}">${toast.html}</div>`)
        .join("");
      return `<div class="mm-toast-region mm-toast-region-${escapeHtml(placement)}" data-mm-display-toast-region="${escapeHtml(placement)}">${items}</div>`;
    })
    .join("");
  return appendHtmlBeforeClosingRootDiv(html, overlays);
}

function normalizeToastPlacement(value: string): string {
  return ["top-right", "top-left", "bottom-right", "bottom-left", "top", "bottom"].includes(value)
    ? value
    : "top-right";
}
