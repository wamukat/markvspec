import {
  evaluateMarkVSpecDiagnostics,
  parseMarkVSpec,
  renderDiagnosticMessageForLocale,
  renderMarkVSpecHtml
} from '@markvspec/core/browser';

const configElement = document.querySelector('#online-live-editor-config');
const editorElement = document.querySelector('[data-online-editor-source]');
const previewElement = document.querySelector('[data-online-editor-preview]');
const diagnosticsElement = document.querySelector('[data-online-editor-diagnostics]');
const statusElement = document.querySelector('[data-online-editor-status]');
const metricsElement = document.querySelector('[data-online-editor-metrics]');
const resetButton = document.querySelector('[data-online-editor-reset]');
const copyButton = document.querySelector('[data-online-editor-copy]');
const downloadButton = document.querySelector('[data-online-editor-download]');
const failureElement = document.querySelector('[data-online-editor-failure]');
const retryButton = document.querySelector('[data-online-editor-retry]');

let initialSource;
let config;
let renderTimer;

function setStatus(kind, message) {
  statusElement.dataset.status = kind;
  statusElement.textContent = message;
}

function setDiagnostics(diagnostics) {
  diagnosticsElement.replaceChildren();
  if (!diagnostics.length) {
    const item = document.createElement('li');
    item.textContent = 'No diagnostics.';
    diagnosticsElement.append(item);
    return;
  }

  const lines = editorElement.value.split('\n');
  const offsets = [];
  let offset = 0;
  for (const line of lines) {
    offsets.push(offset);
    offset += line.length + 1;
  }
  for (const diagnostic of diagnostics) {
    const item = document.createElement('li');
    item.dataset.severity = diagnostic.severity;
    const message = renderDiagnosticMessageForLocale(diagnostic, config.locale);
    const line = diagnostic.line;
    if (line > 0 && line <= lines.length) {
      // Core supplies a line. Use its first non-space as the editor jump column.
      const text = lines[line - 1];
      const column = Math.max(0, text.search(/\S/u));
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = `${diagnostic.severity} · line ${line}, column ${column + 1} · ${message}`;
      button.addEventListener('click', () => {
        const start = offsets[line - 1];
        editorElement.focus();
        editorElement.setSelectionRange(start + column, start + text.length);
      });
      item.append(button);
    } else {
      item.textContent = `${diagnostic.severity} · line —, column — · ${message}`;
    }
    diagnosticsElement.append(item);
  }
}

function showFailure(message) {
  setStatus('error', message);
  failureElement.hidden = false;
  metricsElement.textContent = '';
  diagnosticsElement.replaceChildren();
  previewElement.textContent = 'Preview unavailable. Retry or open the original example.';
}

function renderSource() {
  clearTimeout(renderTimer);
  failureElement.hidden = true;
  try {
    const source = editorElement.value;
    const result = parseMarkVSpec(source);
    const validation = evaluateMarkVSpecDiagnostics(result.diagnostics);
    setDiagnostics(validation.diagnostics);
    metricsElement.textContent = `${validation.errorCount} errors · ${validation.warningCount} warnings`;
    if (!validation.passed) {
      previewElement.textContent = 'Preview paused. Fix the errors below or reset the source.';
      setStatus('diagnostics', 'Check the highlighted diagnostics below the preview.');
      return;
    }
    const html = renderMarkVSpecHtml(result, { showIds: true });
    previewElement.innerHTML = html;
    if (!previewElement.querySelector('.mm-element, [data-mm-id]')) {
      previewElement.textContent = 'No visible items. Check the initial state and layout.';
    }
    setStatus('ready', 'Preview updated.');
  } catch (error) {
    showFailure(`Cannot preview this source. Edit or reset it. ${error.message}`);
  }
}

async function loadSource() {
  failureElement.hidden = true;
  setStatus('loading', 'Loading source…');
  try {
    config = JSON.parse(configElement.textContent);
    const response = await fetch(config.sourceHref, { cache: 'no-cache' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const source = await response.text();
    if (!source.trim()) throw new Error('Empty source file.');
    editorElement.value = source;
    initialSource = editorElement.value;
    for (const control of [editorElement, resetButton, copyButton, downloadButton]) {
      control.disabled = false;
    }
    renderSource();
  } catch (error) {
    showFailure(`Could not load source. ${error.message}`);
  }
}

retryButton.addEventListener('click', () => {
  if (initialSource === undefined) loadSource();
  else renderSource();
});

editorElement.addEventListener('input', () => {
  clearTimeout(renderTimer);
  diagnosticsElement.replaceChildren();
  setStatus('loading', 'Updating preview…');
  renderTimer = setTimeout(renderSource, 120);
});

resetButton.addEventListener('click', () => {
  editorElement.value = initialSource;
  renderSource();
  if (statusElement.dataset.status === 'ready') setStatus('ready', 'Source reset. Preview updated.');
  editorElement.focus();
});

copyButton.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(editorElement.value);
    setStatus('ready', 'Source copied.');
  } catch {
    editorElement.select();
    setStatus('error', 'Copy unavailable. Source selected. Press Ctrl+C or Command+C to copy.');
  }
});

downloadButton.addEventListener('click', () => {
  let url;
  try {
    const link = document.createElement('a');
    url = URL.createObjectURL(new Blob([editorElement.value], { type: 'text/markdown;charset=utf-8' }));
    link.href = url;
    link.download = config.fileName;
    link.click();
    setStatus('ready', 'Download requested. If blocked, use Copy.');
  } catch {
    setStatus('error', 'Download unavailable. Use Copy to save your work.');
  } finally {
    if (url) setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
});

loadSource();
