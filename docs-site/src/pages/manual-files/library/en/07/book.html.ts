import { resolve } from 'node:path';
import { renderStandaloneHtmlForFile } from '@markvspec/exporter';

// Use the CLI's offline renderer, including the state diagram and English labels.
export function GET() {
  const file = resolve('public/manual-files/library/en/07/book.vspec.md');
  const { html, diagnostics } = renderStandaloneHtmlForFile(file);
  if (diagnostics.some(d => d.severity !== 'info')) {
    throw new Error(`Invalid library lesson: ${JSON.stringify(diagnostics)}`);
  }
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}
