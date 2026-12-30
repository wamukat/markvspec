import { validationErrorCodes, validationMarker, validationRun, validationRulePropertyValues, validationScope } from "@markvspec/core/browser";
import type { FieldValidationApplication, FieldValidationSequenceTrace, MarkVSpecParseResult, RendererMessages } from "@markvspec/core/browser";
export type { FieldValidationTrace } from "@markvspec/core/browser";
import { escapeHtml } from "./index.js";

type Validation = MarkVSpecParseResult["validations"][number];
type Action = FieldValidationApplication["action"];
type Step = FieldValidationApplication["step"];
type Label = (key: keyof RendererMessages) => string;

export function validationRunBadge(validation: Validation, label: Label): string {
  const run = validationRun(validation);
  const key = run === "client" ? "validationRunClient" : run === "server" ? "validationRunServer" : "validationRunUnspecified";
  return `<span class="validation-run" data-validation-run="${run ?? "unspecified"}">${escapeHtml(label(key))}</span>`;
}

export function validationDefinitionAnchor(result: MarkVSpecParseResult, validation: Validation): string {
  return ["validation-definition", result.screen.id, validation.id, validation.location.line].map(part =>
    encodeURIComponent(String(part ?? ""))).join("-");
}

export function validationCandidateAnchor(result: MarkVSpecParseResult, action: Action, step: Step, line: number): string {
  return ["validation-reference", result.screen.id, action.id, action.location.line, step.location.line, line].map(part =>
    encodeURIComponent(String(part ?? ""))).join("-");
}

export function validationAnchorLink(anchor: string, name: string): string {
  return `<a href="#${escapeHtml(anchor)}">${escapeHtml(name)}</a>`;
}

function fieldName({ sequence, field }: Pick<FieldValidationSequenceTrace, "sequence" | "field">): string {
  const label = field?.properties.label;
  return typeof label === "string" && label ? `${label} (${sequence.fieldId})` : sequence.fieldId;
}

interface SequenceLinks {
  validationLink(validation: Validation, name: string): string;
  candidateId?(line: number): string;
}

export function renderFieldValidationSequences(
  sequences: readonly FieldValidationSequenceTrace[] | undefined,
  label: Label,
  links: SequenceLinks
): string {
  if (!sequences?.length) return "";
  const fields = sequences.map(sequence => {
    const items = sequence.candidates.map(({ ordinal, reference, validation }) => {
      const name = validation ? [validationMarker(validation), validation.name].filter(Boolean).join(" ") : reference.id;
      const referenceText = validation ? links.validationLink(validation, name) : escapeHtml(name);
      const scope = validation && validationScope(validation) === "cross-field"
        ? ` <span class="validation-scope">[${escapeHtml(label("crossFieldValidations"))}]</span>` : "";
      const codes = [...new Set(validation ? [
        ...validationErrorCodes(validation),
        ...validation.rules.flatMap(rule => validationRulePropertyValues(validation, rule, "error code"))
      ] : [])];
      const codeText = codes.length
        ? ` <span class="validation-codes">${escapeHtml(label("fieldValidationCandidateCodes"))} ${codes.map(code => `<code>${escapeHtml(code)}</code>`).join(" / ")}</span>`
        : "";
      const id = links.candidateId?.(reference.line);
      return `<li value="${ordinal}"${id ? ` id="${escapeHtml(id)}"` : ""}>${referenceText}${scope}${codeText}</li>`;
    }).join("");
    return `<div class="field-validation-sequence"><strong>${escapeHtml(fieldName(sequence))}</strong><ol>${items}</ol></div>`;
  }).join("");
  return `<div class="process-field-validations"><strong>${escapeHtml(label("fieldValidationSequence"))}</strong>
    <p>${escapeHtml(label("fieldValidationSequenceNote"))}</p>${fields}</div>`;
}

export function renderFieldValidationReferences(
  applications: readonly FieldValidationApplication[] | undefined,
  label: Label,
  link: (application: FieldValidationApplication, name: string) => string
): string {
  if (!applications?.length) return "";
  const items = applications.map(application => {
    const { action, step, ordinal } = application;
    const stepId = [action.properties.marker || action.id, step.marker].filter(Boolean).join(".");
    const order = label("fieldValidationReferenceOrder").replace("{order}", () => String(ordinal));
    const description = [stepId, action.name, step.name, fieldName(application), order].filter(Boolean).join(" · ");
    return `<li>${link(application, description)}</li>`;
  }).join("");
  return `<div class="field-validation-references"><strong>${escapeHtml(label("fieldValidationReferences"))}</strong><ul>${items}</ul></div>`;
}

export const fieldValidationTraceCss = `
.validation-run{border:1px solid currentColor;border-radius:.35em;display:inline-block;font-size:.88em;line-height:1.35;margin-inline-end:.45em;max-width:100%;overflow-wrap:anywhere;padding:.05em .35em;white-space:normal}
.process-field-validations,.field-validation-references{margin-block:.55em;min-width:0;overflow-wrap:anywhere}
.process-field-validations>p{margin:0 0 .4em}
.field-validation-sequence{border-inline-start:2px solid #a3b7c8;margin:.45em 0;padding-inline-start:.65em}
.field-validation-sequence ol,.field-validation-references ul{margin:.2em 0 .35em;padding-inline-start:1.35em}
.field-validation-sequence li,.field-validation-references li{overflow-wrap:anywhere}
.validation-codes{display:block;font-size:.9em}
.process-field-validations .validation-codes code{background:#edf3f6;color:inherit;white-space:normal;overflow-wrap:anywhere}
.validation-definition,.field-validation-sequence li[id]{scroll-margin-block-start:var(--markvspec-sticky-offset,72px)}
`;

export const fieldValidationTracePrintCss = `
  .validation-run{overflow-wrap:normal;word-break:keep-all}
  .process-field-validations>strong,.field-validation-sequence>strong,.field-validation-references>strong{display:block;break-after:avoid}
  .field-validation-sequence li,.field-validation-references li{break-inside:avoid}
`;
