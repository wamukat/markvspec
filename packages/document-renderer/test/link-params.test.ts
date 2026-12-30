import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { parseMarkVSpec } from "@markvspec/core";
import { renderStaticDesignDocumentHtml } from "../src/index.js";
import { renderDesignDocumentHtml } from "../src/design/document.js";

const noticeDetail = readFileSync("../../examples/04-real-world-screens/notice-detail.vspec.md", "utf8");
const renderers = {
  static: renderStaticDesignDocumentHtml,
  preview: (result: ReturnType<typeof parseMarkVSpec>) => renderDesignDocumentHtml(result, ""),
  print: (result: ReturnType<typeof parseMarkVSpec>) => renderDesignDocumentHtml(result, "", { pdf: true })
};

function displayContentTable(html: string, heading: string): string {
  const table = html.match(new RegExp(`>${heading}</h[46]>[\\s\\S]*?</table>`))?.[0];
  assert.ok(table, `Missing ${heading} table`);
  return table;
}

function linkRows(table: string, id: string): string {
  const group = [...table.matchAll(/<tbody class="spec-item">([\s\S]*?)<\/tbody>/g)]
    .find(([, rows]) => rows.includes(`data-mm-ref-id="${id}"`))?.[1];
  assert.ok(group, `Missing rows for ${id}`);
  return group;
}

function paramValues(rows: string): string[] {
  return [...rows.matchAll(/<td>params<\/td><td>(.*?)<\/td>/g)]
    .map(([, value]) => value.replace(/<\/?span(?: class="mm-inline-token")?>/g, ""));
}

for (const [mode, render] of Object.entries(renderers)) {
  for (const [locale, heading] of [["en", "Display Content Spec"], ["ja", "表示内容仕様"]]) {
    test(`${mode} ${locale} keeps navigation parameters with their link and destination`, () => {
      const html = render(parseMarkVSpec(noticeDetail.replace("locale: en", `locale: ${locale}`)));
      const table = displayContentTable(html, heading);
      const invoice = linkRows(table, "E-RelatedInvoiceLink");
      const backToList = linkRows(table, "E-BackToListLink");
      const contact = linkRows(table, "E-ContactEmail");

      assert.match(invoice, /<td rowspan="5">/);
      assert.match(invoice, /<td>href<\/td><td>SCR-INVOICE-DETAIL<\/td>/);
      assert.deepEqual(paramValues(invoice), ["invoiceId ← ${data.notice.invoiceId}"]);
      assert.match(backToList, /<td rowspan="4">/);
      assert.match(backToList, /<td>href<\/td><td>SCR-NOTICE-LIST<\/td>/);
      assert.deepEqual(paramValues(backToList), ["keyword ← ${data.search.keyword}", "readStatus ← ${data.search.readStatus}"]);
      assert.match(contact, /<td>href<\/td><td>mailto:support@example\.com<\/td>/);
      assert.deepEqual(paramValues(contact), []);
    });
  }

  test(`${mode} keeps link parameter text escaped and out of the URL`, () => {
    const longKey = "unbroken".repeat(24);
    const value = '${data.search.' + longKey + '["<mark>日本語&</mark>"]}';
    const source = noticeDetail.replace("keyword: ${data.search.keyword}", `keyword: ${value}`);
    const html = render(parseMarkVSpec(source));
    const rows = linkRows(displayContentTable(html, "Display Content Spec"), "E-BackToListLink");

    assert.deepEqual(paramValues(rows), [
      'keyword ← ${data.search.' + longKey + '[&quot;&lt;mark&gt;日本語&amp;&lt;/mark&gt;&quot;]}',
      "readStatus ← ${data.search.readStatus}"
    ]);
    assert.doesNotMatch(rows, /<mark\b/u);
    assert.doesNotMatch(html, /href="[^"]*unbroken/u);
    assert.match(html, /href="SCR-NOTICE-LIST"/u);
  });
}
