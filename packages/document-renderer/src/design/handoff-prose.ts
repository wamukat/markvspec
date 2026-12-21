import type { ReaderSourceLine } from "@markvspec/core";
import { esc, type HandoffContext } from "./handoff-common.js";

// Work only on paragraph lines from the source inventory. In particular,
// fenced and indented code must never be interpreted as tabular data.
function cells(row: ReaderSourceLine | undefined): string[] | undefined {
  if (row?.kind !== "prose" || !row.raw.includes("|")) return;
  const text = row.raw.trim();
  const values: string[] = [];
  let value = "";
  for (let i = text.startsWith("|") ? 1 : 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === "\\" && (text[i+1] === "|" || text[i+1] === "\\")) {
      value += text[++i];
    } else if (ch === "|") {
      values.push(value.trim());
      value = "";
    } else value += ch;
  }
  if (value) values.push(value.trim());
  return values.length ? values : undefined;
}

function separator(values: string[]) {
  return values.every(value => /^:?-+:?$/u.test(value));
}

// Consume a candidate as one block, including on fallback. A row made
// entirely of dashes after the delimiter is data, never a second delimiter.
export function proseTables(c: HandoffContext, actions: boolean, excluded?: ReadonlyMap<number, unknown>) {
  const { lines } = c.doc.source;
  const tables = new Map<number, { html: string; count: number }>();
  for (let index = 0; index < lines.length; index++) {
    const row = lines[index];
    if ((row.sectionKind === "Actions" && c.doc.definition.actions.length > 0) !== actions) continue;
    const header = cells(row);
    if (!header || separator(header)) continue;
    const rule = cells(lines[index + 1]);
    if (!rule || !separator(rule)) continue;
    const start = index;
    index++;
    const body: string[][] = [];
    while (index + 1 < lines.length) {
      const values = cells(lines[index + 1]);
      if (!values) break;
      body.push(values);
      index++;
    }
    // Repeated headings, mobile labels and wide-table keys must stay bounded.
    if (!body.length || rule.length !== header.length || header.some(value => value.length > 128) ||
        body.some(values => values.length !== header.length || (header.length > 5 && values[0].length > 512)) ||
        (excluded && lines.slice(start, index + 1).some(line => excluded.has(line.line)))) continue;
    tables.set(start, renderTable(c, row.line, header, body));
  }
  return tables;
}

// Keep these as top-level specification tables, so the print pass can
// repeat both the enclosing section and the column headings. Never emit
// active Markdown (including images) from an author's cell or label.
function renderTable(c: HandoffContext, first: number, header: string[], body: string[][]) {
  const lineLabel = c.t("原文行", "Line");
  const labels = header.map((value, i) => esc(value || c.t("列 ", "Column ") + (i + 1)));
  const parts: string[] = [];
  // Keep the first column and source line as row keys across wide tables.
  for (let start = 1; start === 1 || start < header.length; start += 4) {
    const columns = [0];
    for (let j = start; j < Math.min(start + 4, header.length); j++) columns.push(j);
    const anchor = (n: number) => start === 1 ? ' id="' + c.line(n) + '"' : "";
    const head = columns.map(j => '<th scope="col">' + labels[j] + '</th>').join("");
    const rows = body.map((values,i) => {
      const n = first + 2 + i;
      const data = columns.map(j => '<td data-label="' + labels[j] + '">' + esc(values[j]) + '</td>').join("");
      return '<tr' + anchor(n) + '>' + data + '<td class="src" data-label="' + lineLabel + '">' + n + '</td></tr>';
    });
    parts.push('<table class="spec prose-table"><thead' + anchor(first) + '><tr' + anchor(first + 1) + '>' +
      head + '<th scope="col" style="width:10%">' + lineLabel + '</th></tr></thead><tbody>' + rows.join("") + '</tbody></table>');
  }
  return { html: parts.join(""), count: body.length + 2 };
}
