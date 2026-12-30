import type {
  MarkVSpecAction,
  MarkVSpecActionOutcome,
  MarkVSpecProcessStep,
  MarkVSpecProcessStepDetail,
  MarkVSpecProcessStepKind,
  MarkVSpecProcessStepReadModel
} from "./types.js";

export function classifyMarkVSpecProcessStep(step: MarkVSpecProcessStep): MarkVSpecProcessStepKind {
  if (processStepRootDetail(step, "request")) {
    return "HttpRequest";
  }
  if (processStepRootDetail(step, "server")) {
    return "ServerCall";
  }
  if (processStepRootDetail(step, "validation") || processStepDetail(step, "validate") || step.validationsForFields?.length) {
    return "Validate";
  }
  if (step.resolveGroup) {
    return "Resolve";
  }
  if (step.to || step.target || step.mode || step.fragment || step.content || step.display) {
    return "Immediate";
  }
  return "Generic";
}

export function isMarkVSpecProcessStepKind(
  step: MarkVSpecProcessStep,
  kind: MarkVSpecProcessStepKind
): boolean {
  return classifyMarkVSpecProcessStep(step) === kind;
}

export function buildMarkVSpecProcessStepReadModel(step: MarkVSpecProcessStep): MarkVSpecProcessStepReadModel {
  const kind = classifyMarkVSpecProcessStep(step);
  const params = processParamDetails(step, kind);
  return {
    step,
    kind,
    execution: {
      kind,
      ...(step.rowFrom ? { rowFrom: step.rowFrom } : {}),
      request: processRequestDetail(step, kind),
      call: processCallDetail(step, kind),
      params,
      validations: processValidationDetails(step),
      ...(step.validationsForFields ? { validationsForFields: step.validationsForFields } : {}),
      errorCodes: processErrorCodeDetails(step),
      resolveGroup: step.resolveGroup,
      customDetails: processCustomDetails(step, kind, params)
    },
    effects: {
      state: step.propertyLocations["state"]?.length ? step.to : undefined,
      navigate: step.propertyLocations["navigate"]?.length ? step.to : undefined,
      update: processUpdate(step),
      display: step.display,
      responses: step.outcomes.flatMap((outcome) => outcome.response
        ? [{ result: outcome.result, definition: outcome.response.definition, location: outcome.response.location }]
        : []),
      outcomes: step.outcomes.map((outcome) => ({
        result: outcome.result,
        state: outcome.propertyLocations["state"]?.length ? outcome.to : undefined,
        navigate: outcome.propertyLocations["navigate"]?.length ? outcome.to : undefined,
        update: processUpdate(outcome),
        display: outcome.display,
        response: outcome.response
          ? {
              definition: outcome.response.definition,
              location: outcome.response.location
            }
          : undefined
      }))
    }
  };
}

function processUpdate({ target, mode, fragment, content }: MarkVSpecProcessStep | MarkVSpecActionOutcome) {
  return target || mode || fragment || content ? { target, mode, fragment, content } : undefined;
}

export function processStepDetail(step: MarkVSpecProcessStep, key: string): MarkVSpecProcessStepDetail | undefined {
  return step.details.find((detail) => detail.key === key);
}

export function processStepRootDetail(step: MarkVSpecProcessStep, root: string): MarkVSpecProcessStepDetail | undefined {
  return step.details.find((detail) => processExecutionDetailRoot(detail.key) === root || detail.key === root);
}

export function processStepDataReferenceDetails(step: MarkVSpecProcessStep): MarkVSpecProcessStepDetail[] {
  return [...step.inputs, ...step.receives];
}

export function isCanonicalProcessParamDetail(step: MarkVSpecProcessStep, detail: MarkVSpecProcessStepDetail): boolean {
  const kind = classifyMarkVSpecProcessStep(step);
  return kind === "HttpRequest" ? isRequestParamDetail(detail) : isExplicitParamDetail(detail);
}

export function processExecutionDetailRoots(step: MarkVSpecProcessStep): { name: string; location: MarkVSpecProcessStepDetail["location"] }[] {
  const details = new Map<string, MarkVSpecProcessStepDetail["location"]>();
  const kind = classifyMarkVSpecProcessStep(step);
  const request = processRequestDetail(step, kind);
  const call = processCallDetail(step, kind);

  if (request) {
    details.set("request", request.location);
  }

  if (call || (kind === "ServerCall" && step.details.length > 0)) {
    details.set("server", call?.location ?? step.details[0]?.location ?? step.location);
  }

  for (const detail of step.details) {
    const root = processExecutionDetailRoot(detail.key);
    if (!root || root === "params") {
      continue;
    }

    details.set(root, details.get(root) ?? detail.location);
  }

  for (const [key, locations] of Object.entries(step.propertyLocations)) {
    if (!key.startsWith("detail ")) {
      continue;
    }

    const name = key.slice("detail ".length).trim();
    const location = locations[0];
    if (name && location) {
      details.set(name, details.get(name) ?? location);
    }
  }

  return [...details.entries()].map(([name, location]) => ({ name, location }));
}

export function processRequestDetail(step: MarkVSpecProcessStep, kind: MarkVSpecProcessStepKind): MarkVSpecProcessStepDetail | undefined {
  if (kind !== "HttpRequest") {
    return undefined;
  }
  return processStepDetail(step, "request")
    ?? processStepDetail(step, "request.method")
    ?? processStepDetail(step, "request.path");
}

function processCallDetail(step: MarkVSpecProcessStep, kind: MarkVSpecProcessStepKind): MarkVSpecProcessStepDetail | undefined {
  if (kind !== "ServerCall") {
    return undefined;
  }
  return processStepDetail(step, "call") ?? processStepDetail(step, "server");
}

export function processParamDetails(step: MarkVSpecProcessStep, kind = classifyMarkVSpecProcessStep(step)): MarkVSpecProcessStepDetail[] {
  return kind === "HttpRequest" ? step.details.filter(isRequestParamDetail)
    : step.details.filter((detail) => !isEmptyParamsBlock(detail) && isExplicitParamDetail(detail));
}

function isEmptyParamsBlock(detail: MarkVSpecProcessStepDetail): boolean {
  return detail.key === "params" && detail.value === "";
}

function isExplicitParamDetail(detail: MarkVSpecProcessStepDetail): boolean {
  return detail.scope === "params" || detail.key.includes(".params.");
}

function isProcessValidationDetail(detail: MarkVSpecProcessStepDetail): boolean {
  return detail.key === "validation" || detail.key === "validate";
}

function isProcessErrorCodeDetail(detail: MarkVSpecProcessStepDetail): boolean {
  return detail.key === "error code" || detail.key === "error codes";
}

export function processValidationDetails(step: MarkVSpecProcessStep): MarkVSpecProcessStepDetail[] {
  return step.details.filter(isProcessValidationDetail);
}

export function processErrorCodeDetails(step: MarkVSpecProcessStep): MarkVSpecProcessStepDetail[] {
  return step.details.filter(isProcessErrorCodeDetail);
}

function processCustomDetails(
  step: MarkVSpecProcessStep, kind: MarkVSpecProcessStepKind, params: MarkVSpecProcessStepDetail[]
): MarkVSpecProcessStepDetail[] {
  if (kind === "HttpRequest") return [];
  const paramDetails = new Set(params);
  return step.details.filter((detail) =>
    !paramDetails.has(detail) && !isEmptyParamsBlock(detail) && !isProcessValidationDetail(detail)
    && !isProcessErrorCodeDetail(detail) && !(kind === "ServerCall" && processExecutionDetailRoot(detail.key) === "server"));
}

function isRequestParamDetail(detail: MarkVSpecProcessStepDetail): boolean {
  if (isExplicitParamDetail(detail)) {
    return true;
  }
  const root = processExecutionDetailRoot(detail.key);
  return root !== "request" && root !== "server" && root !== "sync" && root !== "response";
}

function processExecutionDetailRoot(key: string): string | undefined {
  const root = key.split(".")[0]?.trim();
  if (!root) {
    return undefined;
  }

  if (["request", "server", "sync", "call"].includes(root)) {
    return root === "call" ? "server" : root;
  }

  if (key.includes(".")) {
    return root;
  }

  return undefined;
}

/** Authored effect order used for scenario references and row matching. */
export function actionEffectOwners(action: MarkVSpecAction) {
  return [...action.outcomes, ...action.processSteps.flatMap(step => [step, ...step.outcomes])];
}
