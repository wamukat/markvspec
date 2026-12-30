import { stateFlowLabelLayoutScript } from "@markvspec/document-renderer";

export type PreviewHtmlTarget = "webview" | "standalone";

export interface PreviewClientScriptOptions {
  target: PreviewHtmlTarget;
  messages: unknown;
  diagnostics?: unknown;
  sourceLabel?: string;
  defaultPositionKey: string;
  mermaidRenderIdPrefix: string;
  updateTimeoutMs: number;
}

export function renderPreviewClientScript(options: PreviewClientScriptOptions): string {
  const webviewMessaging = options.target === "webview";
  const vscodeApiScript = webviewMessaging ? renderVscodeApiClientScript() : "";
  return `      ${vscodeApiScript}
      function serializePreviewClientError(error) {
        if (error instanceof Error) {
          return {
            message: error.message,
            stack: error.stack || ""
          };
        }
        return {
          message: String(error),
          stack: ""
        };
      }
      function reportPreviewClientError(phase, error, detail) {
        const serialized = serializePreviewClientError(error);
        ${webviewMessaging ? `
        try {
          const previewApi = window.__markvspecVscodeApi;
          if (previewApi && typeof previewApi.postMessage === "function") {
            previewApi.postMessage({
              command: "previewClientError",
              phase,
              message: serialized.message,
              stack: serialized.stack,
              detail
            });
            return;
          }
          console.error("MarkVSpec preview error.", phase, error, detail);
        } catch (postError) {
          console.error("Unable to report MarkVSpec preview error.", postError, phase, error);
        }` : `console.error("MarkVSpec preview error.", phase, error, detail, serialized);`}
      }
      window.addEventListener("error", (event) => {
        reportPreviewClientError("window.error", event.error || event.message, {
          filename: event.filename,
          lineno: event.lineno,
          colno: event.colno
        });
      });
      window.addEventListener("unhandledrejection", (event) => {
        reportPreviewClientError("window.unhandledrejection", event.reason);
      });
      function runPreviewInitializer(name, initializer) {
        try {
          const result = initializer();
          if (result && typeof result.then === "function") {
            result.catch((error) => reportPreviewClientError(name, error));
          }
          return result;
        } catch (error) {
          reportPreviewClientError(name, error);
          return undefined;
        }
      }
      const markvspecMessages = ${scriptJson(options.messages)};
      const markvspecDiagnostics = ${scriptJson(options.diagnostics ?? [])};
      const markvspecPreviewPositionKey = ${scriptJson(options.sourceLabel ?? options.defaultPositionKey)};
      let previewPositionRestorePending = true;
      let previewSourceJumpEventsInitialized = false;
      let previewDiagnosticsSummaryInitialized = false;
      let activePreviewSourceAnchor = "";
      let navigationTargetId = "";
      const markvspecMermaidRenderIdPrefix = ${scriptJson(options.mermaidRenderIdPrefix)};
      const pendingRenderCommits = new Map();
      ${stateFlowLabelLayoutScript()}
      runPreviewInitializer("renderMermaidDiagrams", () => renderMermaidDiagrams());
      runPreviewInitializer("initDefinitionLinks", () => initDefinitionLinks());
      runPreviewInitializer("initTableOfContents", () => initTableOfContents());
      runPreviewInitializer("initActiveTableOfContents", () => initActiveTableOfContents());
      runPreviewInitializer("initTableOfContentsToggle", () => initTableOfContentsToggle());
      runPreviewInitializer("initDocumentNavigation", () => initDocumentNavigation());
      runPreviewInitializer("initRepeatedContentToggle", () => initRepeatedContentToggle());
      runPreviewInitializer("initPreviewRefreshControls", () => initPreviewRefreshControls());
      runPreviewInitializer("initPreviewSourceJump", () => initPreviewSourceJump());
      runPreviewInitializer("initPreviewSourceSync", () => initPreviewSourceSync());
      runPreviewInitializer("initPreviewDiagnostics", () => initPreviewDiagnostics());
      runPreviewInitializer("initPreviewFragmentUpdates", () => initPreviewFragmentUpdates());
      runPreviewInitializer("initPreviewPositionTracking", () => initPreviewPositionTracking());
      runPreviewInitializer("restorePreviewPosition", () => restorePreviewPosition());

      async function renderMermaidDiagrams() {
        const blocks = Array.from(document.querySelectorAll("[data-mermaid-source]"));
        const prepared = blocks.map((block) => {
          const source = block.textContent || "";
          const cacheKey = mermaidCacheKey(source);
          return {
            ...prepareMermaidBlock(block, cacheKey),
            cacheKey,
            source
          };
        });
        function diagramFailure(item, reason) {
          const link = item.wrapper.closest(".state-flow-section")?.querySelector(".state-flow-table-link");
          item.placeholder.textContent = [reason, link?.title].filter(Boolean).join(" ");
        }
        if (!window.mermaid) {
          prepared.forEach((item) => {
            diagramFailure(item, markvspecMessages.mermaidUnavailable);
          });
          return;
        }

        try {
          window.mermaid.initialize({
            startOnLoad: false,
            securityLevel: "strict",
            theme: "default"
          });
        } catch (error) {
          prepared.forEach((item) => {
            diagramFailure(item, markvspecMessages.mermaidRenderFailed);
          });
          reportPreviewClientError("renderMermaidDiagrams.initialize", error);
          return;
        }

        await document.fonts.ready;
        for (let index = 0; index < prepared.length; index += 1) {
          const item = prepared[index];
          const output = document.createElement("div");
          output.className = "mermaid-render";
          applyCachedMermaidSize(output, item.cacheKey);
          try {
            const source = stateFlowMermaidSource(item.source, item.wrapper);
            const rendered = await window.mermaid.render(markvspecMermaidRenderIdPrefix + index, source);
            output.innerHTML = rendered.svg;
            item.placeholder.before(output);
            layoutStateFlowLabels(output);
            item.placeholder.remove();
            ${webviewMessaging ? `if (item.wrapper.closest(".state-flow-diagram") && output.querySelector("svg")) {
              enableStateFlowZoom(item.wrapper, output);
            }` : ""}
            rememberMermaidSize(item.cacheKey, item.wrapper);
          } catch (error) {
            output.remove();
            diagramFailure(item, markvspecMessages.mermaidRenderFailed);
            reportPreviewClientError("renderMermaidDiagrams", error, { index });
          }
        }
      }

      ${webviewMessaging ? renderStateFlowZoomScript() : ""}
      function prepareMermaidBlock(block, cacheKey) {
        const wrapper = document.createElement("div");
        wrapper.className = "mermaid-block";
        applyCachedMermaidSize(wrapper, cacheKey);
        const existingPlaceholder = block.nextElementSibling && block.nextElementSibling.matches("[data-mermaid-placeholder]")
          ? block.nextElementSibling
          : undefined;
        const placeholder = existingPlaceholder || document.createElement("div");
        placeholder.className = "mermaid-placeholder";
        placeholder.textContent = placeholder.textContent || markvspecMessages.mermaidRendering;
        applyCachedMermaidSize(placeholder, cacheKey);
        const toggle = document.createElement("button");
        toggle.className = "mermaid-source-toggle";
        toggle.type = "button";
        toggle.textContent = markvspecMessages.mermaidShowSource;
        toggle.setAttribute("aria-label", markvspecMessages.mermaidShowSource);
        toggle.setAttribute("aria-pressed", "false");
        toggle.addEventListener("click", () => {
          const visible = !wrapper.classList.contains("is-source-visible");
          wrapper.classList.toggle("is-source-visible", visible);
          toggle.textContent = visible ? markvspecMessages.mermaidHideSource : markvspecMessages.mermaidShowSource;
          toggle.setAttribute("aria-label", visible ? markvspecMessages.mermaidHideSource : markvspecMessages.mermaidShowSource);
          toggle.setAttribute("aria-pressed", String(visible));
        });
        block.before(wrapper);
        wrapper.appendChild(block);
        wrapper.appendChild(toggle);
        wrapper.appendChild(placeholder);
        return { wrapper, placeholder };
      }

      function mermaidSizeCache() {
        if (!(window.__markvspecMermaidSizeCache instanceof Map)) {
          window.__markvspecMermaidSizeCache = new Map();
        }
        return window.__markvspecMermaidSizeCache;
      }

      function mermaidCacheKey(source) {
        let hash = 2166136261;
        for (let index = 0; index < source.length; index += 1) {
          hash ^= source.charCodeAt(index);
          hash = Math.imul(hash, 16777619);
        }
        return "mmd:" + source.length + ":" + (hash >>> 0).toString(36);
      }

      function applyCachedMermaidSize(element, cacheKey) {
        const cached = mermaidSizeCache().get(cacheKey);
        if (!cached || typeof cached.height !== "number" || !Number.isFinite(cached.height) || cached.height <= 0) {
          return;
        }
        element.style.minHeight = cached.height + "px";
      }

      function rememberMermaidSize(cacheKey, element) {
        requestAnimationFrame(() => {
          const rect = element.getBoundingClientRect();
          const height = Math.ceil(rect.height);
          if (!Number.isFinite(height) || height <= 0 || height > 10000) {
            return;
          }
          mermaidSizeCache().set(cacheKey, { height });
          if (!element.classList.contains("has-flow-zoom")) {
            element.style.minHeight = height + "px";
          }
        });
      }

      document.querySelectorAll("[data-marker-toggle]").forEach((toggle) => {
        toggle.addEventListener("click", () => {
          const category = toggle.getAttribute("data-marker-toggle");
          if (!category) {
            return;
          }

          const nextPressed = toggle.getAttribute("aria-pressed") !== "true";
          toggle.setAttribute("aria-pressed", String(nextPressed));
          document.body.classList.toggle("hide-marker-" + category, !nextPressed);
          ${webviewMessaging ? `
          vscode.postMessage({
            command: "toggleMarker",
            category
          });` : ""}
        });
      });

      // Scope definitions by the actual rendered section. The same stable ID can
      // have several placements, scenarios, and viewports in this document.
      function initDefinitionLinks() {
        for (const view of document.querySelectorAll(".state-screen-section")) {
          const definitions = new Map();
          for (const ref of view.querySelectorAll(".layout-spec-fragment td:first-child [data-mm-ref-id], .element-spec-fragment td:first-child [data-mm-ref-id]")) {
            const id = ref.getAttribute("data-mm-ref-id");
            if (!definitions.has(id)) definitions.set(id, ref.closest("tr"));
          }
          for (const marker of view.querySelectorAll(".wireframe-section .mm-marker")) {
            // Inline display replacements share the partial styling but belong to this view.
            if (marker.closest("a, [data-mm-partial-id]")) continue;
            const category = marker.dataset.mmMarkerCategory;
            let row;
            if (category === "form-group") {
              const forms = view.closest(".document").querySelectorAll(".form-group-spec-fragment td:first-child .mm-marker-form-group");
              row = Array.from(forms).find(form => form.textContent === marker.textContent)?.closest("tr");
            } else {
              const owner = category === "layout" ? marker.closest(".mm-layout")
                : marker.closest(".mm-element-wrap")?.querySelector("[data-mm-id]");
              row = definitions.get(owner?.getAttribute("data-mm-id"));
            }
            if (!row) {
              marker.removeAttribute("role");
              marker.removeAttribute("tabindex");
              marker.onclick = marker.onkeydown = null;
              continue;
            }
            marker.setAttribute("role", "link");
            marker.tabIndex = 0;
            marker.title = row.querySelector("[data-mm-ref-id]")?.dataset.mmRefId || "";
            marker.onclick = () => {
              if (!row.getClientRects().length) restoreRepeatedContent();
              row.tabIndex = -1;
              row.focus({ preventScroll: true });
              row.scrollIntoView({ block: "center", inline: "nearest" });
              updateActiveTableOfContents();
            };
            marker.onkeydown = event => {
              if (event.key === "Enter") {
                event.stopPropagation();
                marker.click();
              }
            };
          }
        }
      }

      function restoreRepeatedContent() {
        const toggle = document.querySelector("[data-repeated-toggle]");
        if (toggle && !toggle.checked) toggle.click();
      }

      function initDocumentNavigation() {
        const bar = document.querySelector(".toolbar");
        if (!bar) return;
        const position = document.createElement("div");
        position.className = "doc-position";
        bar.prepend(position);
        bar.ownerDocument.addEventListener("click", event => {
          if (event.target.closest("[data-restore-repeated]")) restoreRepeatedContent();
          // Webviews may scroll to a local link without setting :target.
          navigationTargetId = event.target.closest('a[href^="#"]')?.hash.slice(1) || "";
          if (navigationTargetId) requestAnimationFrame(updateActiveTableOfContents);
        });
      }

      function initRepeatedContentToggle() {
        const toggle = document.querySelector("[data-repeated-toggle]");
        if (!toggle) {
          return;
        }
        toggle.addEventListener("change", () => {
          const enabled = Boolean(toggle.checked);
          document.body.classList.toggle("hide-repeated-content", !enabled);
          ${webviewMessaging ? `
          vscode.postMessage({
            command: "toggleRepeatedContent",
            enabled
          });` : ""}
        });
      }

      ${webviewMessaging ? `document.querySelectorAll("[data-mm-reference-path]").forEach((link) => {
        link.addEventListener("click", (event) => {
          const path = link.getAttribute("data-mm-reference-path");
          if (!path) {
            return;
          }

          event.preventDefault();
          vscode.postMessage({
            command: "openReference",
            path
          });
        });
      });` : ""}

      function initPreviewSourceJump() {
        document.querySelectorAll("[data-mm-source-anchor]").forEach((item) => {
          const missing = item.getAttribute("data-mm-source-missing");
          if (missing) {
            item.classList.add("mm-source-jump-unavailable");
            item.setAttribute("title", markvspecMessages.sourceJumpUnavailable + ": " + missing);
            return;
          }

          if (!item.getAttribute("data-mm-source-start-line")) {
            item.classList.add("mm-source-jump-unavailable");
            item.setAttribute("title", markvspecMessages.sourceJumpUnavailable);
            return;
          }

          item.classList.add("mm-source-jump-target");
          item.setAttribute("title", markvspecMessages.sourceJumpHint);
          if (!isNativeKeyboardTarget(item)) {
            item.setAttribute("tabindex", item.getAttribute("tabindex") || "0");
          }
        });

        if (previewSourceJumpEventsInitialized) {
          return;
        }
        previewSourceJumpEventsInitialized = true;
        document.addEventListener("dblclick", (event) => {
          const target = sourceJumpTargetForEvent(event);
          if (!target) {
            return;
          }
          requestSourceJump(target);
        });

        document.addEventListener("keydown", (event) => {
          if (event.key !== "Enter") {
            return;
          }
          const target = sourceJumpTargetForEvent(event);
          if (!target) {
            return;
          }
          ${webviewMessaging ? "event.preventDefault();" : ""}
          requestSourceJump(target);
        });
      }

      function sourceJumpTargetForEvent(event) {
        const origin = event.target && event.target.closest ? event.target.closest("[data-mm-source-anchor]") : undefined;
        if (!origin || origin.getAttribute("data-mm-source-missing")) {
          return undefined;
        }
        if (!origin.getAttribute("data-mm-source-start-line")) {
          return undefined;
        }
        return origin;
      }

      function requestSourceJump(target) {
        rememberFocusedSourceAnchor(target.getAttribute("data-mm-source-anchor") || "");
        ${webviewMessaging ? `
        vscode.postMessage({
          command: "jumpToSource",
          sourceAnchor: target.getAttribute("data-mm-source-anchor") || "",
          sourceDocument: target.getAttribute("data-mm-source-document") || "",
          sourceKind: target.getAttribute("data-mm-source-kind") || "",
          sourceId: target.getAttribute("data-mm-source-id") || "",
          startLine: target.getAttribute("data-mm-source-start-line") || "",
          endLine: target.getAttribute("data-mm-source-end-line") || ""
        });` : "(void target);"}
      }

      function requestDiagnosticSourceJump(line) {
        ${webviewMessaging ? `
        vscode.postMessage({
          command: "jumpToSource",
          sourceAnchor: "diagnostic:" + line,
          sourceKind: "diagnostic",
          sourceId: "diagnostic:" + line,
          startLine: line,
          endLine: line
        });` : "(void line);"}
      }

      function isNativeKeyboardTarget(item) {
        return /^(A|BUTTON|INPUT|SELECT|TEXTAREA)$/.test(item.tagName);
      }

      function initPreviewDiagnostics() {
        annotateDiagnosticTargets();
        if (previewDiagnosticsSummaryInitialized) {
          return;
        }
        previewDiagnosticsSummaryInitialized = true;
        document.querySelectorAll("[data-mm-diagnostic-summary-severity]").forEach((summary) => {
          summary.addEventListener("click", () => {
            const severity = summary.getAttribute("data-mm-diagnostic-summary-severity") || "";
            const target = document.querySelector(".mm-diagnostic-affected-" + cssClassNamePart(severity));
            if (target) {
              target.scrollIntoView({ block: "center", inline: "nearest" });
            }
          });
        });
        document.querySelectorAll("[data-mm-diagnostic-line]").forEach((item) => {
          item.addEventListener("click", () => {
            requestDiagnosticSourceJump(item.getAttribute("data-mm-diagnostic-line") || "");
          });
        });
      }

      function annotateDiagnosticTargets() {
        document.querySelectorAll(".mm-diagnostic-affected").forEach((item) => {
          item.classList.remove("mm-diagnostic-affected", "mm-diagnostic-affected-error", "mm-diagnostic-affected-warning", "mm-diagnostic-affected-info");
          item.removeAttribute("data-mm-diagnostic-severity");
        });
        document.querySelectorAll(".mm-diagnostic-indicator").forEach((item) => item.remove());
        if (!Array.isArray(markvspecDiagnostics)) {
          return;
        }
        for (const diagnostic of markvspecDiagnostics) {
          if (!diagnostic || typeof diagnostic.sourceAnchor !== "string" || !diagnostic.sourceAnchor) {
            continue;
          }
          const target = previewSourceHighlightTarget(diagnostic.sourceAnchor);
          if (!target) {
            continue;
          }
          const severity = typeof diagnostic.severity === "string" ? diagnostic.severity : "info";
          target.classList.add("mm-diagnostic-affected", "mm-diagnostic-affected-" + cssClassNamePart(severity));
          target.setAttribute("data-mm-diagnostic-severity", severity);
          target.appendChild(renderDiagnosticIndicator(diagnostic, severity));
        }
      }

      function renderDiagnosticIndicator(diagnostic, severity) {
        const indicator = document.createElement("button");
        indicator.type = "button";
        indicator.className = "mm-diagnostic-indicator mm-diagnostic-indicator-" + cssClassNamePart(severity);
        indicator.textContent = severityLabel(severity);
        indicator.setAttribute("aria-label", diagnostic.message || severity);
        indicator.title = diagnostic.message || severity;
        indicator.addEventListener("click", () => {
          if (diagnostic.sourceAnchor) {
            const target = previewSourceHighlightTarget(diagnostic.sourceAnchor);
            if (target) {
              requestSourceJump(target);
            }
          }
        });
        return indicator;
      }

      function severityLabel(severity) {
        if (severity === "error") {
          return "E";
        }
        if (severity === "warning") {
          return "W";
        }
        return "I";
      }

      function cssClassNamePart(value) {
        return String(value || "").replace(/[^a-z0-9_-]/gi, "-").toLowerCase();
      }

      function initPreviewSourceSync() {
        ${webviewMessaging ? `
        window.addEventListener("message", (event) => {
          const message = event.data || {};
          if (message.command !== "highlightSourceAnchor") {
            return;
          }
          applyPreviewSourceHighlight(typeof message.sourceAnchor === "string" ? message.sourceAnchor : "", Boolean(message.scroll));
        });
        vscode.postMessage({ command: "sourceSyncReady" });` : ""}
      }

      function applyPreviewSourceHighlight(sourceAnchor, scroll) {
        activePreviewSourceAnchor = sourceAnchor;
        document.querySelectorAll(".mm-source-highlighted").forEach((item) => {
          item.classList.remove("mm-source-highlighted");
          item.removeAttribute("aria-current");
        });
        if (!sourceAnchor) {
          saveFocusedSourceAnchor("");
          return;
        }
        const target = previewSourceHighlightTarget(sourceAnchor);
        if (!target) {
          activePreviewSourceAnchor = "";
          saveFocusedSourceAnchor("");
          return;
        }
        target.classList.add("mm-source-highlighted");
        target.setAttribute("aria-current", "location");
        saveFocusedSourceAnchor(sourceAnchor);
        if (scroll) {
          target.scrollIntoView({ block: "center", inline: "nearest" });
        }
      }

      function rememberFocusedSourceAnchor(sourceAnchor) {
        activePreviewSourceAnchor = sourceAnchor || "";
        saveFocusedSourceAnchor(activePreviewSourceAnchor);
      }

      function saveFocusedSourceAnchor(sourceAnchor) {
        if (previewPositionRestorePending) {
          return;
        }
        savePreviewPosition(currentActiveSectionId(), sourceAnchor);
      }

      function previewSourceHighlightTarget(sourceAnchor) {
        const selector = '[data-mm-source-anchor="' + cssAttributeEscape(sourceAnchor) + '"]';
        const candidates = Array.from(document.querySelectorAll(selector));
        return candidates.find((item) => !item.classList.contains("mm-ref-chip")) || candidates[0];
      }

      function initPreviewFragmentUpdates() {
        ${webviewMessaging ? `
        window.addEventListener("message", async (event) => {
          const message = event.data || {};
          if (message.command === "renderReadyResult") {
            const resolve = pendingRenderCommits.get(message.updateId);
            if (resolve) {
              pendingRenderCommits.delete(message.updateId);
              resolve(Boolean(message.commit));
            }
            return;
          }

          if (message.command !== "replaceFragments") {
            return;
          }

          const requestId = message.requestId || "";
          const updateId = message.updateId || requestId;
          const generationId = message.generationId;
          const result = await applyFragmentUpdate(message.fragments, generationId, updateId);
          vscode.postMessage({
            command: "fragmentUpdateResult",
            generationId,
            reason: result.reason,
            requestId,
            success: result.success,
            updateId,
            webviewPatchMs: result.webviewPatchMs
          });
        });` : ""}
      }

      async function applyFragmentUpdate(fragments, generationId, updateId) {
        const patchStarted = performance.now();
        const patchResult = (success, reason, measuredMs) => ({
          success,
          reason,
          webviewPatchMs: Math.round(measuredMs ?? (performance.now() - patchStarted))
        });
        if (!Array.isArray(fragments)) {
          return patchResult(false, "invalid-fragments");
        }
        if (typeof generationId !== "number" || typeof updateId !== "string" || updateId.length === 0) {
          return patchResult(false, "invalid-update-id");
        }

        const replacements = [];
        for (const fragment of fragments) {
          if (!fragment || typeof fragment.renderKey !== "string" || !Array.isArray(fragment.html)) {
            return patchResult(false, "invalid-fragment");
          }
          const targets = Array.from(document.querySelectorAll('[data-mm-render-key="' + cssAttributeEscape(fragment.renderKey) + '"]'));
          if (targets.length === 0 || targets.length !== fragment.html.length) {
            return patchResult(false, "target-count-mismatch:" + fragment.renderKey);
          }

          for (let index = 0; index < targets.length; index += 1) {
            const template = document.createElement("template");
            template.innerHTML = String(fragment.html[index]).trim();
            const replacement = template.content.firstElementChild;
            const significantNodes = Array.from(template.content.childNodes).filter((node) => !(node.nodeType === Node.TEXT_NODE && !node.textContent.trim()));
            if (!replacement || significantNodes.length !== 1 || significantNodes[0] !== replacement || replacement.getAttribute("data-mm-render-key") !== fragment.renderKey) {
              return patchResult(false, "replacement-root-mismatch:" + fragment.renderKey);
            }
            replacements.push({ target: targets[index], replacement });
          }
        }

        const preCommitPatchMs = performance.now() - patchStarted;
        const commit = await requestRenderCommit(generationId, updateId);
        if (!commit) {
          return patchResult(false, "render-commit-rejected", preCommitPatchMs);
        }

        const domPatchStarted = performance.now();
        const scrollYBeforePatch = window.scrollY;
        for (const item of replacements) {
          item.target.replaceWith(item.replacement);
        }
        initDefinitionLinks();
        initTableOfContents();
        updateTableOfContentsVisibility();
        updateStickyOffset();
        initPreviewSourceJump();
        annotateDiagnosticTargets();
        if (activePreviewSourceAnchor) {
          applyPreviewSourceHighlight(activePreviewSourceAnchor, false);
        }
        window.scrollTo(0, scrollYBeforePatch);
        updateActiveTableOfContents();
        savePreviewPosition(currentActiveSectionId(), activePreviewSourceAnchor);
        return patchResult(true, "applied", preCommitPatchMs + (performance.now() - domPatchStarted));
      }

      function requestRenderCommit(generationId, updateId) {
        ${webviewMessaging ? `
        return new Promise((resolve) => {
          const timer = setTimeout(() => {
            pendingRenderCommits.delete(updateId);
            resolve(false);
          }, ${options.updateTimeoutMs});
          pendingRenderCommits.set(updateId, (commit) => {
            clearTimeout(timer);
            resolve(commit);
          });
          vscode.postMessage({
            command: "renderReady",
            generationId,
            updateId
          });
        });` : "return Promise.resolve(false);"}
      }

      function cssAttributeEscape(value) {
        if (window.CSS && typeof window.CSS.escape === "function") {
          return window.CSS.escape(value);
        }
        return String(value).replace(/\\\\/g, "\\\\\\\\").replace(/"/g, '\\\\"');
      }

      function initPreviewRefreshControls() {
        const refresh = document.querySelector("[data-refresh-preview]");
        const autoUpdate = document.querySelector("[data-auto-update]");
        const syncRefreshState = () => {
          if (refresh && autoUpdate) {
            refresh.disabled = Boolean(autoUpdate.checked);
          }
        };
        if (autoUpdate) {
          autoUpdate.addEventListener("change", () => {
            syncRefreshState();
            ${webviewMessaging ? `
            vscode.postMessage({ command: "setAutoUpdate", enabled: Boolean(autoUpdate.checked) });
            ` : ""}
          });
        }
        if (refresh) {
          refresh.addEventListener("click", () => {
            if (refresh.disabled) {
              return;
            }
            savePreviewPosition(currentActiveSectionId());
            ${webviewMessaging ? `
            vscode.postMessage({ command: "refreshPreview" });
            ` : ""}
          });
        }
        syncRefreshState();

      }

      function initTableOfContents() {
        const lists = Array.from(document.querySelectorAll("[data-toc-list]"));
        if (lists.length === 0) {
          return;
        }

        try {
          lists.forEach((list) => setTableOfContentsStatus(list, "loading"));
          const sections = Array.from(document.querySelectorAll(".document > .doc-section"));
          lists.forEach((list) => {
            list.innerHTML = "";
            appendTableOfContentsItems(list, sections);
            if (list.querySelector("[data-toc-target]")) {
              clearTableOfContentsStatus(list);
            } else {
              setTableOfContentsStatus(list, "empty");
            }
          });
          updateTableOfContentsVisibility();
        } catch (error) {
          lists.forEach((list) => setTableOfContentsStatus(list, "error"));
          throw error;
        }
      }

      function clearTableOfContentsStatus(list) {
        list.removeAttribute("aria-busy");
        list.removeAttribute("aria-live");
      }

      function setTableOfContentsStatus(list, status) {
        const messages = {
          loading: markvspecMessages.contentsLoading,
          empty: markvspecMessages.contentsEmpty,
          error: markvspecMessages.contentsError
        };
        list.innerHTML = "";
        list.setAttribute("aria-busy", status === "loading" ? "true" : "false");
        list.setAttribute("aria-live", "polite");
        const item = document.createElement("li");
        item.className = "toc-status is-" + status;
        item.dataset.tocStatus = status;
        item.textContent = messages[status] || status;
        list.appendChild(item);
      }

      function appendTableOfContentsItems(list, sections) {
        const viewportGroups = new Map();
        sections.forEach((section, index) => {
          const heading = representativeSectionHeading(section);
          if (!heading) {
            return;
          }

          ensureSectionId(section, index);
          if (section.classList.contains("state-views-section")) {
            appendStateViewsTableOfContentsItem(list, section);
            return;
          }
          if (section.classList.contains("state-screen-section")) {
            appendStateTableOfContentsItem(list, viewportGroups, section, heading);
            return;
          }

          const item = document.createElement("li");
          item.dataset.tocTarget = section.id;
          const link = document.createElement("a");
          link.href = "#" + section.id;
          link.textContent = headingText(heading);
          item.appendChild(link);
          list.appendChild(item);
        });
      }

      function representativeSectionHeading(section) {
        if (section.classList.contains("screen-spec-section")) {
          return undefined;
        }
        const directHeading = Array.from(section.children).find((child) => child.tagName === "H2");
        if (directHeading) {
          return directHeading;
        }
        if (section.classList.contains("state-screen-section")) {
          return section.querySelector(".state-screen-heading");
        }
        return undefined;
      }

      function appendStateTableOfContentsItem(list, viewportGroups, section, heading) {
        const viewport = section.getAttribute("data-viewport") || "__default__";
        let group = viewportGroups.get(viewport);
        if (!group) {
          const groupItem = document.createElement("li");
          groupItem.className = "toc-state-group";
          const groupLink = document.createElement("a");
          groupLink.href = "#" + section.id;
          groupLink.textContent = viewportGroupText(section, heading);
          const sublist = document.createElement("ol");
          sublist.className = "toc-sublist";
          groupItem.appendChild(groupLink);
          groupItem.appendChild(sublist);
          list.appendChild(groupItem);
          group = { item: groupItem, sublist };
          viewportGroups.set(viewport, group);
        }

        const item = document.createElement("li");
        item.dataset.tocTarget = section.id;
        const link = document.createElement("a");
        link.href = "#" + section.id;
        link.textContent = stateHeadingText(section, heading);
        item.appendChild(link);
        group.sublist.appendChild(item);
      }

      function appendStateViewsTableOfContentsItem(list, section) {
        const heading = representativeSectionHeading(section);
        if (!heading) {
          return;
        }

        const item = document.createElement("li");
        item.dataset.tocTarget = section.id;
        const link = document.createElement("a");
        link.href = "#" + section.id;
        link.textContent = headingText(heading);
        const viewportList = document.createElement("ol");
        viewportList.className = "toc-sublist";
        item.appendChild(link);
        item.appendChild(viewportList);
        list.appendChild(item);

        const viewports = Array.from(section.querySelectorAll(":scope > .state-viewport-section"));
        viewports.forEach((viewportSection, viewportIndex) => {
          ensureSectionId(viewportSection, "state-viewport-" + viewportIndex);
          const viewportHeading = Array.from(viewportSection.children).find((child) => child.tagName === "H3");
          const viewportItem = document.createElement("li");
          viewportItem.className = "toc-state-group";
          viewportItem.dataset.tocTarget = viewportSection.id;
          const viewportLink = document.createElement("a");
          viewportLink.href = "#" + viewportSection.id;
          viewportLink.textContent = viewportHeading ? viewportTocText(viewportSection, viewportHeading) : viewportSection.getAttribute("data-viewport") || "Viewport";
          const stateList = document.createElement("ol");
          stateList.className = "toc-sublist";
          viewportItem.appendChild(viewportLink);
          viewportItem.appendChild(stateList);
          viewportList.appendChild(viewportItem);

          Array.from(viewportSection.querySelectorAll(":scope > .state-screen-section")).forEach((stateSection, stateIndex) => {
            ensureSectionId(stateSection, "state-screen-" + viewportIndex + "-" + stateIndex);
            const stateHeading = stateSection.querySelector(".state-screen-heading");
            const stateItem = document.createElement("li");
            stateItem.dataset.tocTarget = stateSection.id;
            const stateLink = document.createElement("a");
            stateLink.href = "#" + stateSection.id;
            stateLink.textContent = numberedTocText(stateSection, stateSection.getAttribute("data-state-view-title") || stateSection.getAttribute("data-state") || (stateHeading ? stateHeadingText(stateSection, stateHeading) : "State"));
            stateItem.appendChild(stateLink);
            stateList.appendChild(stateItem);
          });
        });
      }

      function ensureSectionId(section, index) {
        if (!section.id) {
          section.id = "markvspec-section-" + index;
        }
      }

      function headingText(heading) {
        const parts = Array.from(heading.childNodes)
          .map((node) => node.textContent || "")
          .map((value) => value.trim())
          .filter(Boolean);
        return parts.join(" ") || "Section";
      }

      function viewportHeadingText(heading) {
        const parts = Array.from(heading.childNodes)
          .filter((node) => !(node.nodeType === Node.ELEMENT_NODE && (node.classList.contains("state-label") || node.classList.contains("state-badge"))))
          .map((node) => node.textContent || "")
          .map((value) => value.trim())
          .filter(Boolean);
        return parts.join(" ");
      }

      function viewportGroupText(section, heading) {
        const viewport = section.getAttribute("data-viewport");
        if (!viewport) {
          return viewportHeadingText(heading) || "Default";
        }
        const headingViewport = viewportHeadingText(heading);
        return headingViewport && headingViewport.includes(viewport) ? headingViewport : "Viewport " + viewport;
      }

      function viewportTocText(section, heading) {
        const viewport = section.getAttribute("data-viewport");
        const parts = Array.from(heading.childNodes)
          .filter((node) => !(node.nodeType === Node.ELEMENT_NODE && node.classList.contains("state-badge")))
          .map((node) => node.textContent || "")
          .map((value) => value.trim())
          .filter(Boolean);
        return parts.join(" ") || (viewport ? "Viewport " + viewport : "Viewport");
      }

      function stateHeadingText(section, heading) {
        const stateViewTitle = section.getAttribute("data-state-view-title");
        if (stateViewTitle) {
          return stateViewTitle;
        }
        const parts = Array.from(heading.querySelectorAll(".state-label"))
          .map((node) => node.textContent || "")
          .map((value) => value.trim())
          .filter(Boolean);
        return parts.join(" ") || headingText(heading);
      }

      function numberedTocText(section, label) {
        const sectionNumber = section.getAttribute("data-section-number");
        return sectionNumber ? sectionNumber + ". " + label : label;
      }

      function updateTableOfContentsVisibility() {
        document.querySelectorAll("[data-toc-target]").forEach((item) => {
          const target = item.getAttribute("data-toc-target");
          const section = target ? document.getElementById(target) : undefined;
          item.hidden = Boolean(section && section.hidden);
        });
        document.querySelectorAll(".toc-state-group").forEach((group) => {
          const stateItems = Array.from(group.querySelectorAll("[data-toc-target]"));
          group.hidden = stateItems.length > 0 && stateItems.every((item) => item.hidden);
        });
        updateActiveTableOfContents();
      }

      function initActiveTableOfContents() {
        initStickyOffsetTracking();
        updateActiveTableOfContents();
        window.addEventListener("scroll", updateActiveTableOfContents, { passive: true });
        window.addEventListener("resize", updateActiveTableOfContents);
      }

      function initStickyOffsetTracking() {
        updateStickyOffset();
        const toolbar = document.querySelector(".toolbar");
        if (toolbar && typeof ResizeObserver === "function") {
          const observer = new ResizeObserver(() => {
            updateStickyOffset();
            updateActiveTableOfContents();
          });
          observer.observe(toolbar);
        }
      }

      function updateStickyOffset() {
        const toolbar = document.querySelector(".toolbar");
        const visible = toolbar && getComputedStyle(toolbar).display !== "none";
        const offset = visible ? Math.ceil(toolbar.getBoundingClientRect().height + 12) : 0;
        document.documentElement.style.setProperty("--markvspec-sticky-offset", offset + "px");
        return offset;
      }

      function updateActiveTableOfContents() {
        const items = Array.from(document.querySelectorAll("[data-toc-target]"));
        if (items.length === 0) {
          return;
        }

        const activeSection = findActiveSection();
        const activeId = activeSection?.id || "";
        items.forEach((item) => {
          item.classList.toggle("is-active", !item.hidden && item.getAttribute("data-toc-target") === activeId);
        });
        const position = document.querySelector(".doc-position");
        if (position) {
          const active = document.querySelector(".toc .is-active > a");
          const viewport = activeSection?.dataset.viewport;
          const title = [viewport, active?.textContent || document.title].filter(Boolean).join(" / ");
          if (position.textContent !== title) position.textContent = title;
        }
        savePreviewPosition(activeId, activePreviewSourceAnchor);
      }

      function findActiveSection() {
        const sections = Array.from(document.querySelectorAll(".document .doc-section, .document .state-viewport-section"))
          .filter((section) => !section.hidden && section.offsetParent !== null);
        const offset = updateStickyOffset();
        // A centered definition can be closer to the next heading than its own.
        const focused = document.activeElement;
        if (focused?.matches("tr[tabindex]")) {
          const view = focused.closest(".state-screen-section");
          const bounds = focused.getBoundingClientRect();
          if (view && bounds.bottom > offset && bounds.top < window.innerHeight) return view;
        }
        // A fragment aligned below the toolbar owns the position until
        // the reader scrolls away. Otherwise follow the centered content.
        const target = document.getElementById(navigationTargetId) || document.querySelector(".document :target");
        if (target && target.getClientRects().length) {
          const top = target.getBoundingClientRect().top;
          // A short final section cannot always reach the toolbar.
          const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1;
          if (Math.abs(top - offset) <= 2 || (atEnd && top > offset && top < window.innerHeight)) {
            const section = target.closest(".doc-section, .state-viewport-section");
            if (section) return section;
          }
        }
        const anchorY = Math.max(offset + 16, window.innerHeight / 2);
        // Prefer the innermost section containing the reading line. A long
        // section still owns its last rows even if the next heading is closer.
        let current;
        for (const section of sections) {
          const rect = section.getBoundingClientRect();
          if (rect.top > anchorY) return current || section;
          if (rect.bottom >= anchorY) current = section;
        }
        return current || sections.at(-1);
      }

      function currentActiveSectionId() {
        return findActiveSection()?.id || "";
      }

      function initPreviewPositionTracking() {
        window.addEventListener("scroll", () => {
          savePreviewPosition(currentActiveSectionId(), activePreviewSourceAnchor);
        }, { passive: true });
      }

      function savePreviewPosition(activeSectionId, sourceAnchor) {
        if (previewPositionRestorePending) {
          return;
        }
        const activeSection = activeSectionId ? document.getElementById(activeSectionId) : undefined;
        const activeSectionOffset = activeSection ? window.scrollY - activeSection.offsetTop : undefined;
        const state = previewState();
        const positionsBySource = {
          ...(state.positionsBySource && typeof state.positionsBySource === "object" ? state.positionsBySource : {})
        };
        positionsBySource[markvspecPreviewPositionKey] = {
          activeSectionId,
          activeSectionOffset,
          scrollY: window.scrollY,
          sourceAnchor: sourceAnchor || activePreviewSourceAnchor || ""
        };
        savePreviewState({
          ...state,
          positionsBySource
        });
      }

      function restorePreviewPosition() {
        const state = previewPositionState();
        requestAnimationFrame(() => {
          try {
            if (state.sourceAnchor) {
              const sourceTarget = previewSourceHighlightTarget(state.sourceAnchor);
              if (sourceTarget) {
                applyPreviewSourceHighlight(state.sourceAnchor, false);
                sourceTarget.scrollIntoView({ block: "center", inline: "nearest" });
                return;
              }
            }
            if (state.activeSectionId) {
              const section = document.getElementById(state.activeSectionId);
              if (section && Number.isFinite(state.activeSectionOffset)) {
                window.scrollTo(0, Math.max(0, section.offsetTop + state.activeSectionOffset));
                return;
              }
              if (section) {
                section.scrollIntoView({ block: "start" });
                return;
              }
            }
            if (Number.isFinite(state.scrollY)) {
              window.scrollTo(0, state.scrollY);
              return;
            }
            window.scrollTo(0, 0);
          } finally {
            previewPositionRestorePending = false;
            updateActiveTableOfContents();
          }
        });
      }

      function initTableOfContentsToggle() {
        const toggle = document.querySelector("[data-toc-toggle]");
        if (!toggle) {
          return;
        }

        const wide = window.matchMedia("(min-width:760px)");
        let wideCollapsed = Boolean(previewState().tocCollapsed);
        const sync = () => {
          document.body.classList.remove("toc-open");
          setTableOfContentsCollapsed(wide.matches ? wideCollapsed : true, false);
        };
        sync();
        wide.addEventListener("change", sync);
        toggle.addEventListener("click", () => {
          const collapsed = !document.body.classList.contains("toc-collapsed");
          if (wide.matches) wideCollapsed = collapsed;
          document.body.classList.toggle("toc-open", !wide.matches && !collapsed);
          setTableOfContentsCollapsed(collapsed, wide.matches);
          if (!wide.matches && !collapsed) document.querySelector(".toc a")?.focus();
        });
        document.addEventListener("click", event => {
          if (!wide.matches && event.target.closest(".toc a")) sync();
        });
        document.addEventListener("keydown", event => {
          if (event.key === "Escape" && document.body.classList.contains("toc-open")) {
            sync();
            toggle.focus();
          }
        });
      }

      function setTableOfContentsCollapsed(collapsed, persist) {
        const toggle = document.querySelector("[data-toc-toggle]");
        document.body.classList.toggle("toc-collapsed", collapsed);
        if (toggle) {
          toggle.setAttribute("aria-expanded", String(!collapsed));
          toggle.setAttribute("title", collapsed ? markvspecMessages.showContents : markvspecMessages.hideContents);
        }
        if (persist) {
          savePreviewState({ ...previewState(), tocCollapsed: collapsed });
        }
      }

      function previewState() {
        ${webviewMessaging ? `
        if (typeof vscode !== "undefined" && typeof vscode.getState === "function") {
          return vscode.getState() || {};
        }` : ""}
        return {};
      }

      function previewPositionState() {
        const state = previewState();
        const positionsBySource = state.positionsBySource;
        if (positionsBySource && typeof positionsBySource === "object") {
          return positionsBySource[markvspecPreviewPositionKey] || {};
        }
        return {};
      }

      function savePreviewState(state) {
        ${webviewMessaging ? `
        if (typeof vscode !== "undefined" && typeof vscode.setState === "function") {
          vscode.setState(state);
        }` : "(void state);"}
      }

      function markerLabel(category) {
        if (category === "layout") return markvspecMessages.layout;
        if (category === "element") return markvspecMessages.element;
        return markvspecMessages.action;
      }`;
}

export function renderPreviewMermaidScriptTag(options: {
  target: PreviewHtmlTarget;
  mermaidScript?: string;
  mermaidScriptUri?: string;
}, scriptNonce: string): string {
  if (options.target === "standalone") {
    return options.mermaidScript ? `<script>\n${options.mermaidScript}\n    </script>` : "";
  }
  return options.mermaidScriptUri ? `<script${scriptNonce} src="${options.mermaidScriptUri}"></script>` : "";
}

function renderVscodeApiClientScript(): string {
  return `function markvspecAcquireVscodeApi() {
        if (window.__markvspecVscodeApi) {
          return window.__markvspecVscodeApi;
        }
        try {
          window.__markvspecVscodeApi = acquireVsCodeApi();
          return window.__markvspecVscodeApi;
        } catch (error) {
          console.warn("Unable to acquire VS Code API for MarkVSpec preview.", error);
          return { postMessage() {} };
        }
      }
      const vscode = markvspecAcquireVscodeApi();`;
}

function scriptJson(value: unknown): string {
  return JSON.stringify(value).replaceAll("<", "\\u003c");
}

function renderStateFlowZoomScript(): string {
  return `
      function enableStateFlowZoom(wrapper, output) {
        // Cached sizes reserve space only until the responsive SVG is ready.
        wrapper.style.removeProperty("min-height");
        output.style.removeProperty("min-height");
        wrapper.classList.add("has-flow-zoom");
        const controls = document.createElement("div");
        controls.className = "flow-controls";
        const scale = document.createElement("output");
        let zoom = 100;
        function button(text, label, action) {
          const control = document.createElement("button");
          control.type = "button";
          control.textContent = text;
          control.title = label;
          control.setAttribute("aria-label", label);
          control.addEventListener("click", action);
          return control;
        }
        const smaller = button("−", markvspecMessages.diagramZoomOut, () => resize(zoom - 25));
        const larger = button("+", markvspecMessages.diagramZoomIn, () => resize(zoom + 25));
        const fit = button(markvspecMessages.diagramFitWidth, markvspecMessages.diagramFitWidth, () => resize(100));
        function resize(percent) {
          zoom = percent;
          output.style.setProperty("--flow-width", zoom + "%");
          scale.textContent = zoom + "%";
          smaller.disabled = zoom <= 25;
          larger.disabled = zoom >= 400;
          if (zoom <= 100) output.scrollLeft = 0;
        }
        controls.append(smaller, scale, larger, fit, wrapper.querySelector(".mermaid-source-toggle"));
        wrapper.prepend(controls);
        resize(100);
      }
  `;
}
