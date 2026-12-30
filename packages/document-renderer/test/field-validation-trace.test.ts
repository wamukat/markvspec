import assert from "node:assert/strict";
import test from "node:test";
import { buildReaderModel, parseMarkVSpec } from "@markvspec/core";
import { renderDesignDocumentHtml } from "../src/design/document.js";
import { renderHandoffHtml } from "../src/design/handoff.js";
import { renderStaticDesignDocumentHtml } from "../src/index.js";

function source(locale: string, swapped: boolean): string {
  return `---
id: SCR-VALIDATION-ORDER
type: screen
title: Validation order
locale: ${locale}
---

# SCR-VALIDATION-ORDER Validation order

## States

- idle*

## Layout: desktop

### L-Page Page

- stack

#### Items

- E-Old
- E-New
- E-Submit

## Elements

### E-Old Input

- label: Current value

### E-New Input

- label: New value

### E-Submit Button

- label: Submit
- action: A-Submit

## Actions

### A2:A-Submit Submit values

#### From

- idle

#### P1: Process Send values

- request:
  - method: POST
  - path: /values
  - params:
    - validations for field: E-New

#### P2: Process Check both fields

- server:
  - Prepare submitted values.
- validations for field: E-Old
  - first violation:
    - V-Required
- validations for field: E-New
  - first violation:
    - ${swapped ? "V-General" : "V-Different"}
    - ${swapped ? "V-Different" : "V-General"}
- case: validation-error
  - description: Keep both field errors.
  - stop
- case: valid
  - continue

#### P3: Process Recheck

- validations for field: E-New
  - first violation:
    - V-Different

## Field Validations

### V1:V-Required Required value

- target: E-Old
- run: server
- check: Reject missing values.
- rules:
  - Reject missing values.
    - error code: REQUIRED
  - Reject blank values.
    - error code: BLANK

## Cross-field Validations

### V2:V-Different Compare values

- target: E-New
- inputs:
  - E-Old
  - E-New
- run: client
- when: Current values are available.
- check: The values must differ.
- messages:
  - Choose a different value.
  - Both values are visible.
- rules:
  - Values match.
    - error code: SAME

## Validations

### V3:V-General Verify account

- target: E-New
- check: Verify the account.
- rules:
  - Account is invalid.
    - error code: INVALID
`;
}

function documents(input: string) {
  const entry = "validation-order.vspec.md";
  const spec = parseMarkVSpec(input);
  const reader = buildReaderModel({ entry, sources: new Map([[entry, input]]) });
  assert.ok(reader.ok, JSON.stringify(reader.diagnostics));
  assert.deepEqual(spec.diagnostics, []);
  return {
    classic: renderStaticDesignDocumentHtml(spec),
    preview: renderDesignDocumentHtml(spec, ""),
    print: renderDesignDocumentHtml(spec, "", { pdf: true }),
    handoff: renderHandoffHtml(reader)
  };
}

function links(html: string): string[] {
  return [...html.matchAll(/href="#([^"]+)"/gu)].map(([, id]) => id);
}

test("all document formats show the declared field orders, candidate codes and exact backlinks in both locales", () => {
  for (const locale of ["en", "ja"]) {
    for (const swapped of [false, true]) {
      for (const [format, html] of Object.entries(documents(source(locale, swapped)))) {
        const sequenceLists = [...html.matchAll(/class="field-validation-sequence">([\s\S]*?)<\/ol>/gu)].map(match => match[1]);
        const applications = [...html.matchAll(/class="field-validation-references">([\s\S]*?)<\/ul>/gu)].map(match => match[1]);
        assert.equal(sequenceLists.length, 3, format);
        assert.match(sequenceLists[0], /Current value.*V1 Required value.*REQUIRED.*BLANK/su);
        assert.match(sequenceLists[1], swapped
          ? /New value.*V3 Verify account.*INVALID.*V2 Compare values.*SAME/su
          : /New value.*V2 Compare values.*SAME.*V3 Verify account.*INVALID/su);
        assert.match(sequenceLists[2], /New value.*V2 Compare values.*SAME/su);
        assert.equal(applications.length, 3);
        const compared = applications.find(list => list.includes("New value") && list.includes("Recheck")) ?? "";
        const orderInP2 = swapped ? 2 : 1;
        assert.match(compared, locale === "ja"
          ? new RegExp(`A2\\.P2.*Check both fields.*E-New.*${orderInP2}番目.*A2\\.P3.*Recheck.*E-New.*1番目`, "su")
          : new RegExp(`A2\\.P2.*Check both fields.*E-New.*Position ${orderInP2}.*A2\\.P3.*Recheck.*E-New.*Position 1`, "su"));
        assert.equal(new Set(links(compared)).size, 2);
        for (const id of [...sequenceLists, ...applications].flatMap(links)) {
          assert.equal(html.split(`id="${id}"`).length, 2, `${format}: ${id}`);
        }
        assert.match(html, /validation-error.*Keep both field errors.*valid/su);
        assert.match(html, /Current values are available\..*Choose a different value\..*Both values are visible\./su);
        assert.doesNotMatch(html, /client, server|client, client|Client Cross-field Validations|クライアント複合項目検証/u);
        for (const [run, en, ja] of [["server", "Server", "サーバー"], ["client", "Client", "クライアント"], ["unspecified", "Unspecified", "未指定"]]) {
          assert.equal(html.split(`data-validation-run="${run}">${locale === "ja" ? ja : en}</span>`).length, 2);
        }
      }
    }
  }
});
