import assert from "node:assert/strict";
import test from "node:test";
import {
  buildFieldValidationTrace as buildBrowserTrace,
  parseMarkVSpec as parseBrowser,
  validationRun as browserValidationRun,
  ValidationDomain
} from "../src/browser.js";
import {
  buildFieldValidationTrace,
  buildMarkVSpecProcessStepReadModel,
  composeMarkVSpecTemplate,
  displayMessageExplanationKind,
  evaluateMarkVSpecDiagnostics,
  parseDisplayMessageReference,
  parseMarkVSpec,
  validationRun
} from "../src/index.js";
import { parseReaderDocument } from "../src/parser.js";

const preamble = `---
id: SCR-FIELD-VALIDATION
type: screen
title: Field validation trace
---

# SCR-FIELD-VALIDATION Field validation trace

## States

- idle*

## Layout: desktop

### L-Form Form

- stack

#### Items

- E-First
- E-Second
- E-Message
- E-Submit

## Elements

### E-First Input

- label: First

### E-Second Select

- label: Second
- options:
  - first: First
  - second: Second

### E-Message Text

- value: Choose an option.

### E-Submit Button

- label: Submit
- action: A-Submit

`;

const actions = `## Actions

### A-Submit Submit

#### From

- idle

#### P1: Process Send

- request:
  - method: POST
  - path: /form
  - params:
    - validations for field: E-First.value
    - first violation: E-Second.value

#### P2: Process Validate

- server:
  - validations for field: Log the field value
  - first violation: Record the result
- validations for field: E-First
  - first violation:
    - V-Required
    - V-Different
    - V-General
- validations for field: E-Second
  - first violation:
    - V-Other
- case: invalid
  - display:
    - target: E-First.error
    - message: V-Different.messages
  - stop
- case: valid
  - continue

#### P3: Process Confirm

- validations for field: E-Second
  - first violation:
    - V-Different
- validation: V-Required.result

`;

const validations = `## Field Validations

### V4:V-Required Required

- target: first
- run: client
- check: Required

### V1:V-Other Other

- target: E-Second
- check: Required

## Cross-field Validations

### V2:V-Different Different

- target: E-First
- inputs:
  - E-First
  - E-Second
- run: server
- check: Values differ
- messages:
  - Enter different values.
  - Keep the supplied value if possible.

## Validations

### V3:V-General General

- target: E-First
- check: Is valid
`;

const source = preamble + actions + validations;
const lineOf = (text: string, snippet: string) => {
  const index = text.split("\n").indexOf(snippet);
  assert.notEqual(index, -1, snippet);
  return index + 1;
};

function requireStrictPass(spec: ReturnType<typeof parseMarkVSpec>) {
  assert.deepEqual(spec.diagnostics, []);
  assert.ok(evaluateMarkVSpecDiagnostics(spec.diagnostics, { failOnWarnings: true }).passed);
}

for (const section of ["Field Validations", "Cross-field Validations", "Validations"]) {
  for (const run of ["client", "server", undefined] as const) {
    test(`${section}: ${run ?? "omitted"} run survives parser, API and scenario explanation without defaults`, () => {
      const runLine = run ? `\n- run: ${run}` : "";
      const input = preamble.replace("- action: A-Submit\n", "") + `## ${section}

### V-Located Located

- target: E-First
- check: Is valid${runLine}
`;
      for (const parse of [parseMarkVSpec, parseBrowser, parseReaderDocument]) {
        const spec = parse(input);
        requireStrictPass(spec);
        const item = spec.validations[0]!;
        assert.equal(item.properties.run, run);
        assert.equal(Object.hasOwn(JSON.parse(JSON.stringify(item.properties)), "run"), run !== undefined);
        assert.deepEqual(item.propertyLocations.run, run ? [{ line: lineOf(input, `- run: ${run}`) }] : undefined);
        assert.equal(validationRun(item), run);
        assert.equal(browserValidationRun(item), run);
        assert.equal(new ValidationDomain(item).run(), run);
        const reference = parseDisplayMessageReference("V-Located.messages");
        const scope = section === "Cross-field Validations" ? "cross-field" : "field";
        assert.equal(displayMessageExplanationKind(reference, "E-First.error", item, undefined),
          (run ? run + " " : "") + scope + " validation error");
      }
    });
  }

  for (const [declarations, code, diagnosticLine] of [
    ["- run: edge", "validation.invalidRun", "- run: edge"],
    ["- run:", "validation.invalidRun", "- run:"],
    ["- run: client, server", "validation.invalidRun", "- run: client, server"],
    ["- run: server-response", "validation.invalidRun", "- run: server-response"],
    ["- run: client\n\n- run: client", "validation.duplicateRun", "- run: client"],
    ["- run: client\n- run: server", "validation.duplicateRun", "- run: server"],
    ["- run: client\n- Run: server", "validation.duplicateRun", "- Run: server"]
  ] as const) {
    test(`${section}: invalid run ${JSON.stringify(declarations)} is diagnosed on its own line`, () => {
      const input = preamble.replace("- action: A-Submit\n", "") + `## ${section}

### V-Located Located

- target: E-First
- check: Is valid
${declarations}
`;
      const spec = parseMarkVSpec(input);
      const expectedLine = input.split("\n").lastIndexOf(diagnosticLine) + 1;
      assert.ok(spec.diagnostics.some(diagnostic => diagnostic.code === code && diagnostic.line === expectedLine &&
        diagnostic.severity === "error"), JSON.stringify(spec.diagnostics));
      assert.equal(evaluateMarkVSpecDiagnostics(spec.diagnostics, { failOnWarnings: true }).passed, false);
      assert.equal(validationRun(spec.validations[0]!), undefined);
    });
  }
}

test("field validation sequences preserve the authored order and trace distinct reverse links", () => {
  for (const parse of [parseMarkVSpec, parseReaderDocument, parseBrowser]) {
    const spec = parse(source);
    requireStrictPass(spec);
    const [request, process, confirm] = spec.actions[0]!.processSteps;
    assert.ok(request && process && confirm);
    assert.deepEqual(request.validationsForFields, undefined);
    assert.deepEqual(request.details.filter(detail => detail.key.startsWith("request.params.")).map(({ key, value }) => [key, value]), [
      ["request.params.validations for field", "E-First.value"],
      ["request.params.first violation", "E-Second.value"]
    ]);
    assert.deepEqual(process.details.map(({ key, value }) => [key, value]), [
      ["server.validations for field", "Log the field value"],
      ["server.first violation", "Record the result"]
    ]);
    const sequences = process.validationsForFields;
    assert.ok(sequences);
    assert.deepEqual(sequences[0], {
      fieldId: "E-First",
      location: { line: lineOf(source, "- validations for field: E-First") },
      firstViolationLocation: { line: lineOf(source, "  - first violation:") },
      firstViolation: ["V-Required", "V-Different", "V-General"].map(id => ({
        id,
        line: lineOf(source, `    - ${id}`)
      }))
    });
    assert.deepEqual(process.outcomes.map(({ result, flow }) => [result, flow]), [["invalid", "stop"], ["valid", "continue"]]);
    assert.equal(process.outcomes[0]?.display?.message, "V-Different.messages");
    assert.equal(buildMarkVSpecProcessStepReadModel(process).kind, "ServerCall");
    assert.equal(buildMarkVSpecProcessStepReadModel(process).execution.validationsForFields, sequences);
    assert.equal(buildMarkVSpecProcessStepReadModel(confirm).kind, "Validate");
    assert.equal(buildMarkVSpecProcessStepReadModel(confirm).execution.validations[0]?.value, "V-Required.result");
    const trace = buildBrowserTrace(spec);
    const [first, second] = trace.byStep.get(process) ?? [];
    assert.equal(first?.field?.id, "E-First");
    assert.deepEqual(first?.candidates.map(candidate => [candidate.validation?.id, candidate.ordinal]), [
      ["V-Required", 1], ["V-Different", 2], ["V-General", 3]
    ]);
    assert.equal(second?.field?.type, "Select");
    assert.equal(second?.candidates[0]?.validation?.id, "V-Other");
    const different = spec.validations.find(validation => validation.id === "V-Different");
    assert.ok(different);
    assert.deepEqual(trace.byValidation.get(different)?.map(({ action, step, field, ordinal }) =>
      [action.id, step.marker, field?.id, ordinal]), [
      ["A-Submit", "P2", "E-First", 2],
      ["A-Submit", "P3", "E-Second", 1]
    ]);
  }
});

test("reordering the source references changes only the authored order and backlinks", () => {
  const sourceOriginal = "    - V-Different\n    - V-General";
  const withReordered = source.replace(sourceOriginal, "    - V-General\n    - V-Different");
  const spec = parseMarkVSpec(withReordered);
  requireStrictPass(spec);
  const step = spec.actions[0]?.processSteps[1];
  const different = spec.validations.find(validation => validation.id === "V-Different");
  assert.ok(step && different);
  const trace = buildFieldValidationTrace(spec);
  assert.deepEqual(trace.byStep.get(step)?.[0]?.candidates.map(candidate => candidate.reference.id), [
    "V-Required", "V-General", "V-Different"
  ]);
  assert.deepEqual(trace.byValidation.get(different)?.map(application => application.ordinal), [3, 1]);
});

test("a Form Group validation target may differ from the assigned field", () => {
  const group = `## Form Groups

### F-Form Fields

- fields:
  - E-First
  - E-Second

`;
  const input = preamble + group + actions + validations.replace("- target: E-First\n- inputs:", "- target: F-Form\n- inputs:");
  const spec = parseMarkVSpec(input);
  requireStrictPass(spec);
  const different = spec.validations.find(validation => validation.id === "V-Different");
  assert.ok(different);
  assert.equal(buildFieldValidationTrace(spec).byValidation.get(different)?.[0]?.field?.id, "E-First");
});

test("a composed screen sequence cannot resolve a Validation from its template", () => {
  const templateText = source.replaceAll("SCR-FIELD-VALIDATION", "TPL-FIELD-VALIDATION").replace("type: screen", "type: template");
  const template = parseMarkVSpec(templateText);
  const screen = parseMarkVSpec(source.replaceAll("V-Different", "V-Local").replace(
    /### V2:V-Local Different[^]*?(?=## Validations)/u, ""
  ).replace("message: V-Local.messages", "element: E-Message").replace("target: E-First.error", "target: L-Form")
    .replaceAll("    - V-Local", "    - V-Different"));
  const combined = composeMarkVSpecTemplate(template, screen);
  const trace = buildFieldValidationTrace(combined);
  const [templateAction, screenAction] = combined.actions;
  const templateValidation = combined.validations.find(validation => validation.id === "V-Different");
  assert.ok(templateValidation);
  assert.equal(trace.byStep.get(templateAction!.processSteps[1]!)?.[0]?.candidates[1]?.validation, templateValidation);
  assert.equal(trace.byStep.get(screenAction!.processSteps[1]!)?.[0]?.candidates[1]?.validation, undefined);
  assert.equal(trace.byValidation.get(templateValidation)?.length, 2);
});

const sequence = `- validations for field: E-First
  - first violation:
    - V-Required
    - V-Different
    - V-General`;

const invalidSequences = [
  ["- validations for field: E-Missing", "fieldValidation.undefinedField", "- validations for field: E-Missing"],
  ["- validations for field: first", "fieldValidation.fieldId", "- validations for field: first"],
  ["- validations for field: F-Form", "fieldValidation.fieldId", "- validations for field: F-Form"],
  ["- validations for field: L-Form", "fieldValidation.fieldId", "- validations for field: L-Form"],
  ["- validations for field: E-Message", "fieldValidation.nonInputField", "- validations for field: E-Message"],
  ["- validations for field: E-First\n  - V-Required", "fieldValidation.firstViolationPlacement", "  - V-Required"],
  ["- validations for field: E-First", "fieldValidation.missingFirstViolation", "- validations for field: E-First"],
  ["- validations for field: E-First\n  - first violation:", "fieldValidation.emptyFirstViolation", "  - first violation:"],
  ["- validations for field: E-First\n  - first violation: V-Required", "fieldValidation.firstViolationValue", "  - first violation: V-Required"],
  [sequence + "\n  - first violation:\n    - V-General", "fieldValidation.duplicateFirstViolation", "  - first violation:"],
  [sequence.replace("V-General", "V-Undefined"), "fieldValidation.undefinedValidation", "    - V-Undefined"],
  [sequence.replace("V-General", "V5"), "fieldValidation.validationId", "    - V5"],
  [sequence.replace("V-General", "R-Rule"), "fieldValidation.validationId", "    - R-Rule"],
  [sequence.replace("V-General", "V-Required"), "fieldValidation.duplicateValidation", "    - V-Required"],
  [sequence.replace("    - V-General", "      - V-General"), "fieldValidation.validationId", "      - V-General"],
  ["- case: misplaced\n" + sequence.replace(/^/gm, "  "), "fieldValidation.placement", "  - validations for field: E-First"],
  ["- first violation:\n  - V-Required", "fieldValidation.firstViolationPlacement", "- first violation:"],
  [sequence.replace(/^/gm, "  "), "fieldValidation.placement", "  - validations for field: E-First"]
] as const;

for (const [replacement, code, snippet] of invalidSequences) {
  test(`${code}: ${JSON.stringify(replacement)} diagnoses the authored item`, () => {
    const input = source.replace(sequence, replacement);
    const spec = parseMarkVSpec(input);
    const lastLineInReplacement = replacement.split("\n").lastIndexOf(snippet);
    const expectedLine = lineOf(source, "- validations for field: E-First") + lastLineInReplacement;
    assert.ok(spec.diagnostics.some(diagnostic => diagnostic.code === code && diagnostic.line === expectedLine &&
      diagnostic.severity === "error"), JSON.stringify(spec.diagnostics));
    assert.equal(evaluateMarkVSpecDiagnostics(spec.diagnostics, { failOnWarnings: true }).passed, false);
  });
}

test("duplicate field validation sequences are diagnosed at the second field declaration", () => {
  const input = source.replace(sequence, sequence + "\n" + sequence);
  const spec = parseMarkVSpec(input);
  const line = lineOf(source, "- validations for field: E-First") + sequence.split("\n").length;
  assert.ok(spec.diagnostics.some(diagnostic => diagnostic.code === "fieldValidation.duplicateField" && diagnostic.line === line),
    JSON.stringify(spec.diagnostics));
});


test("a field validation declaration in another section reports its own source line", () => {
  const misplaced = "- validations for field: E-First";
  const input = source.replace("## Elements\n\n", `## Elements\n\n${misplaced}\n\n`);
  const spec = parseMarkVSpec(input);
  assert.ok(spec.diagnostics.some(diagnostic => diagnostic.code === "fieldValidation.placement" &&
    diagnostic.line === lineOf(input, misplaced)), JSON.stringify(spec.diagnostics));
});


test("server prose can name a field and a first violation without declaring a sequence", () => {
  const input = source.replace(sequence, [
    "  - validations for field: E-First",
    "  - first violation:",
    "    - V-Required"
  ].join("\n"));
  for (const parse of [parseMarkVSpec, parseReaderDocument]) {
    const spec = parse(input);
    requireStrictPass(spec);
    const process = spec.actions[0]!.processSteps[1]!;
    assert.deepEqual(process.validationsForFields?.map(row => row.fieldId), ["E-Second"]);
    for (const [key, value] of [
      ["server.validations for field", "E-First"],
      ["server", "first violation:"],
      ["server", "V-Required"]
    ]) {
      assert.ok(process.details.some(detail => detail.key === key && detail.value === value),
        JSON.stringify(process.details));
    }
  }
});

test("process notes can quote a complete field sequence as prose", () => {
  const input = source.replace("## Field Validations", "##### Notes\n\n" + sequence + "\n\n## Field Validations");
  const spec = parseMarkVSpec(input);
  requireStrictPass(spec);
  const process = spec.actions[0]!.processSteps[2]!;
  assert.deepEqual(process.validationsForFields?.map(row => row.fieldId), ["E-Second"]);
  assert.ok(process.notes?.includes("- validations for field: E-First"));
});
