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

// Keep these as top-level specification tables, so the print pass can
// repeat both the enclosing section and the column headings. Never emit
// active Markdown (including images) from an author's cell or label.
export function proseTable(c: HandoffContext, index: number, excluded?: ReadonlyMap<number, unknown>) {
  const { lines } = c.doc.source;
  const header = cells(lines[index]);
  // A heading repeats in the PDF and as a mobile label in every row.
  // Keep oversized headings in the source instead of multiplying them.
  if (!header || separator(header) || header.some(value => value.length > 128)) return;
  const rule = cells(lines[index + 1]);
  if (!rule || rule.length !== header.length || !separator(rule)) return;
  const first = lines[index].line;
  if (excluded?.has(first) || excluded?.has(first + 1)) return;
  const body: string[][] = [];
  for (let i = index + 2; i < lines.length; i++) {
    const values = cells(lines[i]);
    if (!values || excluded?.has(lines[i].line)) break;
    // Leave ambiguous or ragged input intact instead of dropping cells.
    if (values.length !== header.length || separator(values)) return;
    if (header.length > 5 && values[0].length > 512) return;
    body.push(values);
  }
  if (!body.length) return;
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
