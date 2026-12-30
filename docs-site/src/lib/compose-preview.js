import {
  appendScenarioDiagnostics,
  composeMarkVSpecTemplate,
  evaluateMarkVSpecDiagnostics,
  scenarioCompositionDiagnostics
} from '@markvspec/core/browser';

export function composePreview(result, dependencies) {
  const renderResult = dependencies.template
    ? composeMarkVSpecTemplate(dependencies.template.result, result)
    : result;
  const partials = new Map(dependencies.partials.map(({ id, result }) => [id, result]));
  const diagnostics = [...renderResult.diagnostics];
  appendScenarioDiagnostics(diagnostics, scenarioCompositionDiagnostics(renderResult, partials));
  for (const partial of dependencies.partials) {
    diagnostics.push(...partial.result.diagnostics);
  }
  return {
    renderResult,
    options: { documentResult: result, partials },
    validation: evaluateMarkVSpecDiagnostics(diagnostics)
  };
}
