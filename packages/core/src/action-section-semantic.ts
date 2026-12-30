import { referenceDependency, renderDependency } from "./semantic-dependency.js";
import type {
  MarkVSpecAction,
  MarkVSpecDiagnostic,
  MarkVSpecProcessStep,
  MarkVSpecSectionProse,
  SourceLocation
} from "./types.js";
import {
  applyActionBulletToContext,
  createActionParseContext,
  createProcessStep,
  isCustomProcessDetailBlockStart,
  isKnownProcessDetailBlock,
  parseDirectCaseName,
  type ActionBulletInput
} from "./action-parser.js";
import { collectFieldValidationDeclarations } from "./action-field-validation-parser.js";
import { createMarkVSpecDiagnostic } from "./diagnostic-messages.js";
import { normalizeGrammarKey } from "./grammar-runtime.js";
import { actionIdPattern, elementIdPattern, layoutIdPattern } from "./ids.js";
import type { MarkdownDocument } from "./markdown-document.js";
import {
  collectSectionAst,
  type BlockAst,
  type SectionAst
} from "./markdown-section-ast.js";
import { processParamDetails } from "./action-process-read-model.js";
import type { SemanticDependency } from "./markdown-section-semantic.js";
import { createUnsupportedStructuredItemDiagnostic } from "./source-text-diagnostics.js";

export const supersedeRequestsKey = "supersede requests in";
const rowFromKey = "row from";
const elementIdRegex = new RegExp(`^${elementIdPattern}$`, "u");
const layoutIdRegex = new RegExp(`^${layoutIdPattern}$`, "u");

interface ListItemView {
  text: string;
  sourceLines?: string[];
  hasNestedRuleId: boolean;
  hasNestedValidationId: boolean;
  depth: number;
  range?: { start: { line: number } };
}

interface ParsedBullet {
  text: string;
  indent: number;
  location: SourceLocation;
}

interface RequestBlock {
  location: SourceLocation;
  declarations: number;
}

export interface ActionSectionSemanticResult {
  sectionId: string;
  actions: MarkVSpecAction[];
  sectionProse: MarkVSpecSectionProse[];
  diagnostics: MarkVSpecDiagnostic[];
  dependencies: SemanticDependency[];
  renderKeys: string[];
}

export interface ActionSemanticResult {
  actions: MarkVSpecAction[];
  sectionProse: MarkVSpecSectionProse[];
  diagnostics: MarkVSpecDiagnostic[];
  sectionResults: ActionSectionSemanticResult[];
}

export interface ActionSectionSemanticSupport {
  preserveCases?: boolean;
  isSectionNotesHeading(block: BlockAst): boolean;
  isEntityNoteBlock(block: BlockAst): boolean;
  appendEntityProseLines(entity: { overview?: string[]; notes?: string[] }, block: BlockAst, hasStructuredContent: boolean): void;
  appendListProseBeforeLine(entity: { overview?: string[]; notes?: string[] }, block: BlockAst, line: number, hasStructuredContent: boolean): void;
  listItems(blocks: BlockAst[], depth?: number): ListItemView[];
  parsedBulletFromListItem(item: ListItemView): ParsedBullet;
  locationFromBlock(block: Pick<BlockAst, "range"> | ListItemView): SourceLocation;
  looksLikeStructuredProperty(text: string): boolean;
  proseForSection(section: SectionAst, overviewBlocks: BlockAst[], noteBlocks: BlockAst[], renderKeys: string[]): MarkVSpecSectionProse[];
  structuredSectionOwnershipDiagnostics(section: SectionAst, options?: { emitMalformedHeading?: boolean }): MarkVSpecDiagnostic[];
  dedupeDependencies(dependencies: SemanticDependency[]): SemanticDependency[];
}

export function parseActionSectionSemantics(
  document: MarkdownDocument,
  support: ActionSectionSemanticSupport
): ActionSemanticResult {
  const sections = collectSectionAst(document);
  const sectionResults = sections
    .filter((section) => section.kind === "Actions")
    .map((section) => parseActionsSection(section, support));

  return {
    actions: sectionResults.flatMap((result) => result.actions),
    sectionProse: sectionResults.flatMap((result) => result.sectionProse),
    diagnostics: sectionResults.flatMap((result) => result.diagnostics),
    sectionResults
  };
}

function parseActionsSection(section: SectionAst, support: ActionSectionSemanticSupport): ActionSectionSemanticResult {
  const actions: MarkVSpecAction[] = [];
  const diagnostics: MarkVSpecDiagnostic[] = [];
  const deferredDisplayChecks: Array<() => void> = [];
  const requestsByStep = new Map<MarkVSpecProcessStep, RequestBlock[]>();
  const dependencies: SemanticDependency[] = [renderDependency(section.id, "actions:list")];
  const actionHeadingRegex = new RegExp(String.raw`^(?:(\S+?):)?(${actionIdPattern})\s+(.+?)\s*$`, "u");
  let currentAction: MarkVSpecAction | undefined;
  let currentActionContext = createActionParseContext();
  let currentActionHasStructuredContent = false;
  let currentProcessStep: MarkVSpecProcessStep | undefined;
  let currentProcessHasStructuredContent = false;
  let hasSeenFromSubsection = false;
  let hasSeenEntity = false;
  let inSectionNotes = false;
  const sectionOverviewBlocks: BlockAst[] = [];
  const sectionNoteBlocks: BlockAst[] = [];

  let inData = false;
  for (const block of section.blocks) {
    if (block.type === "heading") {
      inData = !inSectionNotes && block.depth === 4 && block.text === "Data";
      if (inData) currentProcessStep = undefined;
    }
    if (inData) {
      if (block.type === "list") {
        collectProcessDeclarations(supersedeRequestsKey, support.listItems([block]), undefined, undefined, false, diagnostics, support);
      }
      continue;
    }
    if (support.isSectionNotesHeading(block)) {
      currentAction = undefined;
      currentActionContext = createActionParseContext();
      currentActionHasStructuredContent = false;
      currentProcessStep = undefined;
      currentProcessHasStructuredContent = false;
      hasSeenFromSubsection = false;
      inSectionNotes = true;
      hasSeenEntity = true;
      continue;
    }
    if (inSectionNotes) {
      if (support.isEntityNoteBlock(block)) {
        sectionNoteBlocks.push(block);
      }
      continue;
    }
    if (currentAction && block.type === "heading" && block.depth === 4) {
      const processSection = parseActionProcessSectionHeading(block.text);
      if (normalizeActionSubsectionHeading(block.text) === "from") {
        if (hasSeenFromSubsection) {
          diagnostics.push({
            severity: "warning",
            message: `Action ${currentAction.id} has duplicate From subsection. Keep a single #### From subsection.`,
            line: support.locationFromBlock(block).line
          });
        }
        hasSeenFromSubsection = true;
        currentActionContext = { block: "from" };
        currentActionHasStructuredContent = true;
        currentProcessStep = undefined;
        currentProcessHasStructuredContent = false;
        continue;
      }
      if (normalizeActionSubsectionHeading(block.text) === "otherwise") {
        currentActionContext = { block: "otherwise", outcome: "otherwise" };
        currentActionHasStructuredContent = true;
        currentProcessStep = undefined;
        currentProcessHasStructuredContent = false;
        continue;
      }
      if (processSection) {
        currentProcessStep = createProcessStep(`${processSection.marker}: ${processSection.name}`, -1, support.locationFromBlock(block));
        currentAction.processSteps.push(currentProcessStep);
        requestsByStep.set(currentProcessStep, []);
        currentActionContext = { block: "process", processStep: currentProcessStep };
        currentActionHasStructuredContent = true;
        currentProcessHasStructuredContent = false;
        continue;
      }
      if (looksLikeUnsupportedActionProcessSectionHeading(block.text)) {
        diagnostics.push({
          severity: "warning",
          message: `Unsupported Action process heading in Action ${currentAction.id}: ${block.text}. Use #### P1: Process <name>.`,
          line: support.locationFromBlock(block).line
        });
      }
      currentProcessStep = undefined;
      currentProcessHasStructuredContent = false;
      currentActionContext = createActionParseContext();
    }
    if (currentAction && block.type === "heading" && block.depth > 3) {
      if (currentProcessStep) {
        support.appendEntityProseLines(currentProcessStep, block, currentProcessHasStructuredContent);
        if (currentProcessHasStructuredContent) {
          currentActionContext = createActionParseContext();
        }
      } else {
        support.appendEntityProseLines(currentAction, block, currentActionHasStructuredContent);
        currentActionContext = createActionParseContext();
      }
      continue;
    }
    if (block.type === "heading" && block.depth === 3) {
      hasSeenEntity = true;
      const heading = actionHeadingRegex.exec(block.text);
      if (!heading) {
        diagnostics.push({
          severity: "warning",
          message: "Malformed Action heading. Expected ### [<marker>:]A-* <name>.",
          line: support.locationFromBlock(block).line
        });
        currentAction = undefined;
        currentActionContext = createActionParseContext();
        currentActionHasStructuredContent = false;
        continue;
      }

      const headingLocation = support.locationFromBlock(block);
      currentActionContext = createActionParseContext();
      currentActionHasStructuredContent = false;
      currentProcessStep = undefined;
      currentProcessHasStructuredContent = false;
      hasSeenFromSubsection = false;
      currentAction = {
        id: heading[2],
        name: heading[3],
        fromStates: [],
        transitions: [],
        sideEffects: [],
        outcomes: [],
        processSteps: [],
        routeParams: [],
        responses: [],
        properties: heading[1] ? { marker: heading[1] } : {},
        propertyLocations: heading[1] ? { marker: [headingLocation] } : {},
        notes: [],
        location: headingLocation
      };
      actions.push(currentAction);
      dependencies.push(...actionRenderDependencies(section, currentAction));
      continue;
    }

    if (block.type === "list") {
      const process = currentActionContext.block === "process" ? currentProcessStep : undefined;
      const inOtherwise = currentActionContext.block === "otherwise";
      const list = support.listItems([block]);
      const rowItems = collectProcessDeclarations(rowFromKey, list, process, undefined, inOtherwise, diagnostics, support);
      if (process && list.length !== rowItems.length) currentProcessHasStructuredContent = true;
      if (rowItems.length === 0) continue;
      if (currentAction && currentProcessStep && !process) {
        support.appendEntityProseLines(currentProcessStep, block, currentProcessHasStructuredContent);
        continue;
      }
      const fields = collectFieldValidationDeclarations(
        rowItems, process, (parents, depth) => isProcessParameterMap(parents, depth, process !== undefined, inOtherwise),
        support.locationFromBlock, diagnostics
      );
      const items = collectProcessDeclarations(
        supersedeRequestsKey, fields, process, process && requestsByStep.get(process), inOtherwise, diagnostics, support
      );
      if (process && rowItems.length !== fields.length) currentProcessHasStructuredContent = true;
      if (items.length === 0) {
        continue;
      }
      if (!currentAction) {
        if (!hasSeenEntity && support.isEntityNoteBlock(block)) {
          sectionOverviewBlocks.push(block);
        }
        continue;
      }
      if (process) {
        currentProcessHasStructuredContent = true;
        for (const item of items) {
          const bullet = support.parsedBulletFromListItem(item);
          currentActionContext = applyActionBulletToContext(
            currentAction, {
              ...sectionNestedBullet(bullet), sourceLines: item.sourceLines,
              hasNestedRuleId: item.hasNestedRuleId, hasNestedValidationId: item.hasNestedValidationId
            },
            currentActionContext, diagnostics, support.preserveCases, deferredDisplayChecks
          );
        }
        continue;
      }
      if (currentActionContext.block === "from" || currentActionContext.block === "otherwise") {
        currentActionHasStructuredContent = true;
        for (const item of items) {
          const bullet = support.parsedBulletFromListItem(item);
          currentActionContext = applyActionBulletToContext(currentAction, sectionNestedBullet(bullet), currentActionContext, diagnostics);
        }
        continue;
      }
      let emittedUnsupportedStructuredItem = false;
      for (const item of items) {
        if (item.depth !== 0 || !isActionStructuredListItemText(item.text, support)) {
          continue;
        }
        const bullet = support.parsedBulletFromListItem(item);
        emittedUnsupportedStructuredItem = true;
        diagnostics.push(actionListSyntaxMigrationDiagnostic(currentAction.id, bullet));
      }
      if (emittedUnsupportedStructuredItem) {
        continue;
      }
      support.appendEntityProseLines(currentAction, block, currentActionHasStructuredContent);
      continue;
    }

    if (currentProcessStep && support.isEntityNoteBlock(block)) {
      support.appendEntityProseLines(currentProcessStep, block, currentProcessHasStructuredContent);
      if (currentProcessHasStructuredContent) {
        currentActionContext = createActionParseContext();
      }
    } else if (currentAction && support.isEntityNoteBlock(block)) {
      support.appendEntityProseLines(currentAction, block, currentActionHasStructuredContent);
      currentActionContext = createActionParseContext();
    } else if (!currentAction && !hasSeenEntity && support.isEntityNoteBlock(block)) {
      sectionOverviewBlocks.push(block);
    }
  }

  for (const [step, requests] of requestsByStep) {
    if (requests.length < 2 || !step.propertyLocations[supersedeRequestsKey]?.length) continue;
    // A response reference identifies the Process, so it cannot select one of these requests.
    delete step.supersedeRequestsIn;
    for (const request of requests.slice(1)) {
      diagnostics.push(createMarkVSpecDiagnostic("error", "action.request.supersedeMultipleRequests", {}, request.location.line));
    }
  }
  for (const check of deferredDisplayChecks) check();
  for (const action of actions) {
    dependencies.push(...actionSemanticDependencies(action));
  }

  const renderKeys = ["actions:list", ...actions.map((action) => actionRenderKey(action.id))];

  return {
    sectionId: section.id,
    actions,
    sectionProse: support.proseForSection(section, sectionOverviewBlocks, sectionNoteBlocks, renderKeys),
    diagnostics: [...diagnostics, ...support.structuredSectionOwnershipDiagnostics(section, { emitMalformedHeading: false })],
    dependencies: support.dedupeDependencies(dependencies),
    renderKeys
  };
}

// Keep the two passes on either side of field validations. A declaration
// owns its subtree, and nested diagnostics must stay in their original order.
function collectProcessDeclarations(
  property: typeof rowFromKey | typeof supersedeRequestsKey,
  items: ListItemView[],
  step: MarkVSpecProcessStep | undefined,
  requests: RequestBlock[] | undefined,
  inOtherwise: boolean,
  diagnostics: MarkVSpecDiagnostic[],
  support: ActionSectionSemanticSupport
): ListItemView[] {
  const misplaced = (line: number) => diagnostics.push(property === rowFromKey
    ? createMarkVSpecDiagnostic("error", "action.rowFrom.placement", {}, line)
    : createMarkVSpecDiagnostic("error", "action.request.supersedePlacement", {}, line));
  const parents: ListItemView[] = [];
  let declarationDepth: number | undefined;
  let request: RequestBlock | undefined;
  return items.filter(item => {
    const { depth, text } = item;
    if (requests && depth === 0) {
      request = undefined;
      if (normalizeGrammarKey(text) === "request") {
        request = { location: support.locationFromBlock(item), declarations: 0 };
        requests.push(request);
      }
    }
    parents.length = depth;
    const inParameterMap = isProcessParameterMap(parents, depth, step !== undefined, inOtherwise);
    parents.push(item);
    if (declarationDepth !== undefined && depth > declarationDepth) {
      misplaced(support.locationFromBlock(item).line);
      return false;
    }
    declarationDepth = undefined;
    const colon = text.indexOf(":");
    const key = normalizeGrammarKey(colon < 0 ? text : text.slice(0, colon));
    const inResult = step !== undefined && depth > 0 && normalizeGrammarKey(parents[0]?.text ?? "") === "result";
    if (key !== property || inParameterMap || inResult) return true;

    declarationDepth = depth;
    const location = support.locationFromBlock(item);
    const value = colon < 0 ? "" : text.slice(colon + 1).trim();
    if (property === rowFromKey) {
      if (!step || depth !== 0) {
        misplaced(location.line);
      } else if ((step.propertyLocations[property] ??= []).push(location) > 1) {
        delete step.rowFrom;
        diagnostics.push(createMarkVSpecDiagnostic("error", "action.rowFrom.duplicate", {}, location.line));
      } else if (!elementIdRegex.test(value)) {
        diagnostics.push(createMarkVSpecDiagnostic("error", "action.rowFrom.elementId", {}, location.line));
      } else {
        step.rowFrom = { elementId: value, location };
      }
      return false;
    }
    if (!step || !request || depth !== 1) {
      misplaced(location.line);
      return false;
    }

    const occurrences = (step.propertyLocations[supersedeRequestsKey] ??= []);
    occurrences.push(location);
    request.declarations += 1;
    if (request.declarations > 1) {
      diagnostics.push(createMarkVSpecDiagnostic("error", "action.request.supersedeDuplicate", {}, location.line));
    }
    if (!layoutIdRegex.test(value)) {
      diagnostics.push(createMarkVSpecDiagnostic("error", "action.request.supersedeLayoutId", {}, location.line));
    } else if (occurrences.length === 1) {
      step.supersedeRequestsIn = { layoutId: value, location };
    }
    return false;
  });
}

function isProcessParameterMap(
  parents: readonly ListItemView[], depth: number, inProcess: boolean, inOtherwise: boolean
): boolean {
  const parent = parents[depth - 1];
  const parameterOwner = parents[depth - 2];
  return normalizeGrammarKey(parent?.text ?? "") === "params" && (
    (inOtherwise && depth === 1) ||
    (inProcess && depth === 2 && parameterOwner !== undefined && ownsProcessParameters(parameterOwner.text))
  );
}

function ownsProcessParameters(text: string): boolean {
  return isKnownProcessDetailBlock(normalizeGrammarKey(text))
    || Boolean(parseDirectCaseName(text))
    || isCustomProcessDetailBlockStart(text);
}

function parseActionProcessSectionHeading(text: string): { marker: string; name: string } | undefined {
  const match = /^(P(?:0|[1-9][0-9]*|[A-Za-z_][A-Za-z0-9_-]*)):\s+Process\s+(.+?)\s*$/u.exec(text.trim());
  if (!match) {
    return undefined;
  }
  return {
    marker: match[1],
    name: match[2].trim()
  };
}

function looksLikeUnsupportedActionProcessSectionHeading(text: string): boolean {
  return /^P\S*/u.test(text.trim()) && (/process/iu.test(text) || /^P\S*:\s+\S+/u.test(text.trim()));
}

function actionListSyntaxMigrationDiagnostic(actionId: string, bullet: ActionBulletInput): MarkVSpecDiagnostic {
  const process = /^Process\s+(\S+):\s*(.+)$/u.exec(bullet.text.trim());
  if (process) {
    return {
      severity: "warning",
      message: `Action ${actionId} uses legacy list-based Process syntax: ${bullet.text}. Use #### ${process[1]}: Process ${process[2]}.`,
      line: bullet.location.line
    };
  }

  if (normalizeActionSubsectionHeading(bullet.text) === "from") {
    return {
      severity: "warning",
      message: `Action ${actionId} uses legacy list-based From syntax. Use #### From followed by state list items.`,
      line: bullet.location.line
    };
  }

  return createUnsupportedStructuredItemDiagnostic({
    context: `Action ${actionId}`,
    text: bullet.text,
    location: bullet.location,
    allowed: "#### From, #### P1: Process <name>, or #### Otherwise"
  });
}

function normalizeActionSubsectionHeading(text: string): string {
  return text.trim().replace(/:$/, "").trim().toLowerCase();
}

function sectionNestedBullet(bullet: ActionBulletInput): ActionBulletInput {
  return {
    ...bullet,
    indent: bullet.indent + 1
  };
}

function actionRenderDependencies(section: SectionAst, action: MarkVSpecAction): SemanticDependency[] {
  return [renderDependency(section.id, actionRenderKey(action.id))];
}

function actionRenderKey(actionId: string): string {
  return `action:${actionId}`;
}

function actionSemanticDependencies(action: MarkVSpecAction): SemanticDependency[] {
  const dependencies: SemanticDependency[] = [];
  if (action.trigger?.elementId) {
    dependencies.push(referenceDependency(action.id, action.trigger.elementId));
  }
  if (action.triggeredBy?.startsWith("A-")) {
    dependencies.push(referenceDependency(action.id, action.triggeredBy.split(".")[0] ?? action.triggeredBy));
  }
  for (const state of action.fromStates) {
    dependencies.push(referenceDependency(action.id, `state:${state}`));
  }
  for (const transition of action.transitions) {
    dependencies.push(referenceDependency(action.id, `state:${transition.to}`, "derives"));
    dependencies.push(referenceDependency(action.id, `state:${transition.from}`));
  }
  for (const target of actionUpdateTargets(action)) {
    dependencies.push(referenceDependency(action.id, target));
  }
  for (const param of action.routeParams) {
    dependencies.push(referenceDependency(action.id, param.source));
  }
  for (const step of action.processSteps) {
    if (step.supersedeRequestsIn) {
      dependencies.push(referenceDependency(action.id, step.supersedeRequestsIn.layoutId));
    }
    for (const sequence of step.validationsForFields ?? []) {
      dependencies.push(referenceDependency(action.id, sequence.fieldId));
      for (const reference of sequence.firstViolation) {
        dependencies.push(referenceDependency(action.id, reference.id));
      }
    }
    for (const detail of processParamDetails(step)) {
      dependencies.push(referenceDependency(action.id, detail.value));
    }
    for (const outcome of step.outcomes) {
      for (const param of outcome.routeParams) {
        dependencies.push(referenceDependency(action.id, param.source));
      }
      if (outcome.target) {
        dependencies.push(referenceDependency(action.id, outcome.target));
      }
      if (outcome.content) {
        dependencies.push(referenceDependency(action.id, outcome.content));
      }
    }
  }
  for (const outcome of action.outcomes) {
    for (const param of outcome.routeParams) {
      dependencies.push(referenceDependency(action.id, param.source));
    }
  }
  return dependencies;
}

function actionUpdateTargets(action: MarkVSpecAction): string[] {
  return [
    action.target,
    ...action.processSteps.flatMap((step) => [step.target, step.content]),
    ...action.processSteps.flatMap((step) => step.outcomes.flatMap((outcome) => [outcome.target, outcome.content])),
    ...action.outcomes.flatMap((outcome) => [outcome.target, outcome.content])
  ].filter((value): value is string => Boolean(value));
}

function firstActionStructuredListItemLine(block: BlockAst, support: ActionSectionSemanticSupport): number | undefined {
  const item = support.listItems([block]).find((candidate) =>
    candidate.depth === 0 && isActionStructuredListItemText(candidate.text, support)
  );
  return item?.range?.start.line;
}

function isActionMalformedStructuredListBlock(block: BlockAst, support: ActionSectionSemanticSupport): boolean {
  return support.listItems([block]).some((item) => item.depth === 0 && isActionStructuredListItemText(item.text, support));
}

function isActionStructuredListItemText(text: string, support: ActionSectionSemanticSupport): boolean {
  const trimmed = text.trim();
  return /^(?:From|Process(?:\s+[A-Za-z][A-Za-z0-9_-]*)?\s*:.*|Process(?:\s*:.*)?|Otherwise)\s*$/iu.test(trimmed)
    || support.looksLikeStructuredProperty(trimmed)
    || /^[A-Z][A-Za-z0-9_-]*$/u.test(trimmed);
}

function isActionProseListPrefix(block: BlockAst, line: number, support: ActionSectionSemanticSupport): boolean {
  return support.listItems([block])
    .filter((item) => item.depth === 0 && (item.range?.start.line ?? 1) < line)
    .every((item) => !support.looksLikeStructuredProperty(item.text));
}
