import { parseMarkVSpec, evaluateMarkVSpecDiagnostics, renderDiagnosticMessageForLocale } from '@markvspec/core/browser';
import { renderBrowserDesignDocumentHtml } from '@markvspec/document-renderer/browser';

export function showViews(source, note, output, { hideMarkers = false } = {}) {
  const result = typeof source === 'string' ? parseMarkVSpec(source) : source;
  const check = evaluateMarkVSpecDiagnostics(result.diagnostics);
  note.textContent = [
    `エラー ${check.errorCount} 件、警告 ${check.warningCount} 件`,
    ...check.diagnostics.map(d => `${d.line} 行　${renderDiagnosticMessageForLocale(d, 'ja')}`),
  ].join('\n');
  if (!check.passed) return;
  // Parse into an inert template. Never attach user-supplied markup to the host document.
  const template = document.createElement('template');
  template.innerHTML = renderBrowserDesignDocumentHtml(result);
  const style = template.content.querySelector('style')?.outerHTML ?? '';
  for (const view of template.content.querySelectorAll('.state-screen-section')) {
    const diagram = view.querySelector('.mm-wireframe');
    if (!diagram) continue;
    if (hideMarkers) diagram.querySelectorAll('.mm-id').forEach(marker => marker.remove());
    const title = document.createElement('p');
    title.textContent = [view.dataset.viewport, view.dataset.stateViewTitle || view.dataset.state].filter(Boolean).join(' / ') || '画面図';
    const frame = document.createElement('iframe');
    frame.title = title.textContent;
    frame.setAttribute('sandbox', '');
    frame.referrerPolicy = 'no-referrer';
    frame.srcdoc = `<!doctype html><html lang="ja"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'">${style}<style>body{font:16px system-ui;pointer-events:none}</style><body inert>${diagram.outerHTML}</body></html>`;
    output.append(title, frame);
  }
  if (!output.childElementCount) note.textContent += '\n画面図がありません。Layout と Items を確認してください。';
}
