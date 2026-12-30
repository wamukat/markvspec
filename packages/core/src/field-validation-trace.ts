import { createMarkVSpecDiagnostic } from "./diagnostic-messages.js";
import { isFormControlElement } from "./element-domain.js";
import type {
  MarkVSpecAction,
  MarkVSpecDiagnostic,
  MarkVSpecElement,
  MarkVSpecFieldValidationSequence,
  MarkVSpecParseResult,
  MarkVSpecProcessStep,
  MarkVSpecValidationRule
} from "./types.js";

type TraceDocument = Pick<MarkVSpecParseResult, "actions" | "elements" | "validations">;
type ValidationReference = MarkVSpecFieldValidationSequence["firstViolation"][number];

export interface FieldValidationCandidate {
  reference: ValidationReference;
  ordinal: number;
  validation?: MarkVSpecValidationRule;
}

export interface FieldValidationSequenceTrace {
  sequence: MarkVSpecFieldValidationSequence;
  field?: MarkVSpecElement;
  candidates: FieldValidationCandidate[];
}

export interface FieldValidationApplication {
  action: MarkVSpecAction;
  step: MarkVSpecProcessStep;
  sequence: MarkVSpecFieldValidationSequence;
  field?: MarkVSpecElement;
  reference: ValidationReference;
  ordinal: number;
}

export interface FieldValidationTrace {
  byStep: Map<MarkVSpecProcessStep, FieldValidationSequenceTrace[]>;
  byValidation: Map<MarkVSpecValidationRule, FieldValidationApplication[]>;
}

/** Resolve declared order and backlinks without evaluating conditions or branch effects. */
export function buildFieldValidationTrace(spec: TraceDocument): FieldValidationTrace {
  const trace: FieldValidationTrace = { byStep: new Map(), byValidation: new Map() };
  collectFieldValidations(spec, undefined, (action, step, sequence, field, candidates, duplicate) => {
    const sequences = trace.byStep.get(step) ?? [];
    sequences.push({ sequence, field, candidates });
    trace.byStep.set(step, sequences);
    if (!field || duplicate) return;
    for (const { reference, ordinal, validation } of candidates) {
      if (!validation) continue;
      const applications = trace.byValidation.get(validation) ?? [];
      applications.push({ action, step, sequence, field, reference, ordinal });
      trace.byValidation.set(validation, applications);
    }
  });
  return trace;
}

export function validateFieldValidationTrace(spec: TraceDocument, diagnostics: MarkVSpecDiagnostic[]): void {
  collectFieldValidations(spec, diagnostics);
}

function collectFieldValidations(
  spec: TraceDocument,
  diagnostics?: MarkVSpecDiagnostic[],
  collect?: (action: MarkVSpecAction, step: MarkVSpecProcessStep, sequence: MarkVSpecFieldValidationSequence,
    field: MarkVSpecElement | undefined, candidates: FieldValidationCandidate[], duplicate: boolean) => void
): void {
  for (const role of ["template", undefined] as const) {
    const elements = localDefinitions(spec.elements, role);
    const validations = localDefinitions(spec.validations, role);
    for (const action of spec.actions) {
      if (action.documentRole !== role) continue;
      for (const step of action.processSteps) {
        if (!step.validationsForFields?.length) continue;
        const fields = new Set<string>();
        for (const sequence of step.validationsForFields) {
          const { fieldId, location, firstViolation } = sequence;
          const field = elements.get(fieldId);
          const input = field && isFormControlElement(field) ? field : undefined;
          const duplicate = fields.has(fieldId);
          if (duplicate) {
            diagnostics?.push(createMarkVSpecDiagnostic("error", "fieldValidation.duplicateField", { fieldId }, location.line));
          } else if (field === undefined) {
            diagnostics?.push(createMarkVSpecDiagnostic("error", "fieldValidation.undefinedField", { fieldId }, location.line));
          } else if (field && !input) {
            diagnostics?.push(createMarkVSpecDiagnostic("error", "fieldValidation.nonInputField", { fieldId }, location.line));
          }
          fields.add(fieldId);
          const used = new Set<string>();
          const candidates = firstViolation.map((reference, index): FieldValidationCandidate => {
            const { id, line } = reference;
            const ordinal = index + 1;
            const repeated = used.has(id);
            used.add(id);
            const validation = validations.get(id);
            const params = { fieldId, validationId: id };
            if (repeated) {
              diagnostics?.push(createMarkVSpecDiagnostic("error", "fieldValidation.duplicateValidation", params, line));
            } else if (validation === undefined) {
              diagnostics?.push(createMarkVSpecDiagnostic("error", "fieldValidation.undefinedValidation", params, line));
            }
            return { reference, ordinal, validation: repeated ? undefined : validation ?? undefined };
          });
          collect?.(action, step, sequence, input, candidates, duplicate);
        }
      }
    }
  }
}

/** A null definition means the duplicate's source is diagnosed by the core validator. */
function localDefinitions<Item extends { id: string; documentRole?: "template" }>(
  items: Item[], role: Item["documentRole"]
): Map<string, Item | null> {
  const byId = new Map<string, Item | null>();
  for (const item of items) {
    if (item.documentRole === role) byId.set(item.id, byId.has(item.id) ? null : item);
  }
  return byId;
}
