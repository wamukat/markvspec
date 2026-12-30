import type { RendererMessages } from "./renderer-messages.js";

export type MarkVSpecDiagnosticSeverity = "error" | "warning" | "info";

export interface SourceLocation {
  line: number;
}

export interface MarkVSpecDiagnostic {
  /** Definition file when a diagnostic is inherited from another document. */
  sourcePath?: string;
  severity: MarkVSpecDiagnosticSeverity;
  message: string;
  code?: string;
  params?: Record<string, string | number | boolean>;
  line?: number;
}

export interface MarkVSpecValidationGateOptions {
  failOnWarnings?: boolean;
}

export interface MarkVSpecValidationGateResult {
  diagnostics: MarkVSpecDiagnostic[];
  errorCount: number;
  warningCount: number;
  passed: boolean;
  exitCode: 0 | 1;
}

export interface MarkVSpecScreenSummary {
  id?: string;
  type?: "screen" | "template" | "partial";
  title?: string;
  description?: string;
  route?: string;
  template?: string;
  templateSrc?: string;
  locale?: string;
  defaultState?: string;
  frontMatter: Record<string, string>;
  references: MarkVSpecDocumentReferences;
  heading?: string;
  location?: SourceLocation;
}

export interface MarkVSpecDocumentReferences {
  partials: Record<string, string>;
}

export interface MarkVSpecProjectSummary {
  id?: string;
  title?: string;
  description?: string;
  frontMatter: Record<string, string>;
  heading?: string;
  location?: SourceLocation;
}

export interface MarkVSpecProjectScreen {
  id?: string;
  path?: string;
  title?: string;
  template?: string;
  location: SourceLocation;
  propertyLocations: Record<string, SourceLocation[]>;
}

export interface MarkVSpecState {
  name: string;
  initial: boolean;
  preInitial?: boolean;
  requires?: Record<string, string>;
  requireLocations?: Record<string, SourceLocation[]>;
  message?: string;
  location: SourceLocation;
  raw: string;
}

export type MarkVSpecLayoutItem =
  | {
      type: "contains";
      targetId: string;
      location: SourceLocation;
      raw: string;
    }
  | {
      type: "field";
      label: string;
      elementId: string;
      location: SourceLocation;
      raw: string;
    }
  | {
      type: "slot";
      name: string;
      location: SourceLocation;
      raw: string;
    }
  | {
      type: "property";
      key: string;
      value: string;
      scope?: "metadata" | "items";
      location: SourceLocation;
      raw: string;
    }
  | {
      type: "flag";
      value: string;
      scope?: "metadata" | "items";
      location: SourceLocation;
      raw: string;
    };

export interface MarkVSpecLayoutGroup {
  id: string;
  name: string;
  viewport: string;
  documentRole?: "template";
  kind?: string;
  partial?: MarkVSpecPartialReference;
  repeat?: MarkVSpecRepeat;
  overview?: string[];
  notes?: string[];
  items: MarkVSpecLayoutItem[];
  properties: Record<string, string>;
  propertyLocations: Record<string, SourceLocation[]>;
  location: SourceLocation;
}

export interface MarkVSpecRepeat {
  src?: string;
  propertyLocations: Record<string, SourceLocation[]>;
  location: SourceLocation;
}

export interface MarkVSpecPartialReference {
  id?: string;
  states: Record<string, string>;
  propertyLocations: Record<string, SourceLocation[]>;
  location: SourceLocation;
}

export interface MarkVSpecSlotDefinition {
  name: string;
  title?: string;
  overview?: string[];
  notes?: string[];
  properties: Record<string, string | true>;
  propertyLocations: Record<string, SourceLocation[]>;
  location: SourceLocation;
}

export interface MarkVSpecSlotContent {
  name: string;
  viewport?: string;
  layoutGroups: MarkVSpecLayoutGroup[];
  location: SourceLocation;
}

export interface MarkVSpecElement {
  id: string;
  type: string;
  documentRole?: "template";
  properties: Record<string, string | true>;
  propertyMetadata: Record<string, MarkVSpecDisplayValueMetadata>;
  propertyLocations: Record<string, SourceLocation[]>;
  routeParams: MarkVSpecRouteParam[];
  selectOptions: MarkVSpecSelectOption[];
  choiceOptions?: MarkVSpecChoiceOptions;
  tabs: MarkVSpecTabItem[];
  accordionItems: MarkVSpecAccordionItem[];
  actionMenuItems: MarkVSpecActionMenuItem[];
  tableColumns: MarkVSpecTableColumn[];
  tableRows: MarkVSpecTableRow[];
  sampleRows?: MarkVSpecSampleRows;
  visibleWhen: string[];
  hiddenWhen: string[];
  disabledWhen: string[];
  openWhen: string[];
  validations: string[];
  inputRules: MarkVSpecInputRule[];
  overview?: string[];
  notes?: string[];
  location: SourceLocation;
}

export interface MarkVSpecChoiceOptions {
  src?: string;
  label?: string;
  value?: string;
  selected?: string;
  propertyLocations: Record<string, SourceLocation[]>;
  location: SourceLocation;
}

export interface MarkVSpecFormGroup {
  id: string;
  name?: string;
  documentRole?: "template";
  overview?: string[];
  notes?: string[];
  fields: Array<{
    elementId: string;
    location: SourceLocation;
    raw: string;
  }>;
  submit?: {
    actionId: string;
    location: SourceLocation;
    raw: string;
  };
  properties: Record<string, string | string[]>;
  propertyLocations: Record<string, SourceLocation[]>;
  bullets: Array<{
    text: string;
    location: SourceLocation;
  }>;
  location: SourceLocation;
}

export interface MarkVSpecInputRule {
  key: string;
  value: string;
  location: SourceLocation;
  raw: string;
}

export interface MarkVSpecSelectOption {
  label: string;
  source?: string;
  metadata?: MarkVSpecDisplayValueMetadata;
  location: SourceLocation;
  raw: string;
}

export interface MarkVSpecTabItem {
  label: string;
  panel?: string;
  action?: string;
  activeWhen: string[];
  openWhen: string[];
  propertyLocations: Record<"panel" | "action" | "active when" | "open when", SourceLocation[]>;
  location: SourceLocation;
  raw: string;
}

export interface MarkVSpecAccordionItem {
  label: string;
  panel?: string;
  action?: string;
  activeWhen: string[];
  openWhen: string[];
  propertyLocations: Record<"panel" | "action" | "active when" | "open when", SourceLocation[]>;
  location: SourceLocation;
  raw: string;
}

export interface MarkVSpecActionMenuItem {
  label: string;
  action?: string;
  tone?: string;
  disabledWhen: string[];
  propertyLocations: Record<"action" | "tone" | "disabled when", SourceLocation[]>;
  location: SourceLocation;
  raw: string;
}

export interface MarkVSpecDisplayValueMetadata {
  kind?: string;
  source?: string;
  format?: string;
  locations: Partial<Record<"kind" | "source" | "format", SourceLocation>>;
}

export interface MarkVSpecTableColumn {
  key?: string;
  label: string;
  source?: string;
  sortable?: boolean;
  sort?: "asc" | "desc";
  metadata?: MarkVSpecTableColumnMetadata[];
  location: SourceLocation;
  raw: string;
}

export interface MarkVSpecTableColumnMetadata {
  key: string;
  value: string;
  location: SourceLocation;
  raw: string;
}

export interface MarkVSpecTableRow {
  cells: MarkVSpecTableCell[];
  location: SourceLocation;
  raw: string;
}

export interface MarkVSpecTableCell {
  column: string;
  value: string;
  location: SourceLocation;
  raw: string;
}

export interface MarkVSpecSampleRows {
  rows: MarkVSpecSampleRow[];
  explicitEmpty: boolean;
  location: SourceLocation;
}

export type MarkVSpecRepeatSampleValue = string | number | boolean | MarkVSpecSampleRows;

export interface MarkVSpecSampleRow {
  fields: Record<string, string>;
  values?: Record<string, MarkVSpecRepeatSampleValue>;
  fieldLocations: Record<string, SourceLocation[]>;
  location: SourceLocation;
  raw: string;
}

export type MarkVSpecViewContextType = "boolean" | "enum";

export interface MarkVSpecViewContextValue {
  value: string;
  isDefault: boolean;
  location: SourceLocation;
  raw: string;
}

export interface MarkVSpecViewContextDefinition {
  name: string;
  type?: MarkVSpecViewContextType;
  scope?: "shared";
  values: MarkVSpecViewContextValue[];
  defaultValue?: string;
  properties: Record<string, string | true>;
  propertyLocations: Record<string, SourceLocation[]>;
  overview?: string[];
  notes?: string[];
  location: SourceLocation;
}

export interface MarkVSpecViewContextSample {
  name: string;
  values: Record<string, string>;
  valueLocations: Record<string, SourceLocation[]>;
  overview?: string[];
  notes?: string[];
  location: SourceLocation;
}

export interface MarkVSpecPreviewScenarioSelection {
  scenario: string;
  location: SourceLocation;
}

export interface MarkVSpecPreviewScenario {
  name: string;
  state?: string;
  model?: string;
  view?: string;
  before?: string;
  template?: MarkVSpecPreviewScenarioSelection;
  partials?: Record<string, MarkVSpecPreviewScenarioSelection>;
  route: MarkVSpecPreviewScenarioRouteSample[];
  samples: MarkVSpecPreviewScenarioSample[];
  cases: MarkVSpecPreviewScenarioCase[];
  properties: Record<string, string>;
  propertyLocations: Record<string, SourceLocation[]>;
  overview?: string[];
  notes?: string[];
  location: SourceLocation;
}

export interface MarkVSpecPreviewScenarioRouteSample {
  key: string;
  value: string;
  location: SourceLocation;
}

export interface MarkVSpecPreviewScenarioSample {
  /** Element ID, repeated Layout ID, or Validation ID used by match by. */
  elementId: string;
  value?: string;
  rows?: MarkVSpecSampleRows;
  location: SourceLocation;
}

export interface MarkVSpecPreviewScenarioCase {
  actionId: string;
  processMarker: string;
  caseName: string;
  raw: string;
  location: SourceLocation;
}

export interface MarkVSpecTransition {
  from: string;
  to: string;
  result?: string;
  location: SourceLocation;
  raw: string;
}

export interface MarkVSpecRuleSourceReference {
  id: string;
  line: number;
}

export interface MarkVSpecRuleCheck extends MarkVSpecRuleSourceReference {
  when?: string;
  passed?: string;
  violation?: string;
  detailLocations?: Partial<Record<"when" | "passed" | "violation", SourceLocation>>;
}

export interface MarkVSpecActionOutcome {
  /** Additional declarations merged into this outcome by the legacy parser. */
  additionalCaseLocations?: SourceLocation[];
  checks?: MarkVSpecRuleCheck[];
  includesViolations?: MarkVSpecRuleSourceReference[];
  transfers?: MarkVSpecProcessStepDetail[];
  afterInitialDisplay?: string;
  result: string;
  location?: SourceLocation;
  flow?: "stop" | "continue";
  flowDirectives: MarkVSpecFlowDirective[];
  from?: string;
  to?: string;
  description?: string;
  response?: MarkVSpecResponse;
  request?: {
    method: string;
    path: string;
  };
  target?: string;
  mode?: string;
  fragment?: string;
  content?: string;
  display?: MarkVSpecDisplayEffect;
  sideEffects: string[];
  errorCodes: string[];
  businessRules: string[];
  routeParams: MarkVSpecRouteParam[];
  propertyLocations: Record<string, SourceLocation[]>;
}

export interface MarkVSpecFlowDirective {
  value: "stop" | "continue";
  location: SourceLocation;
  underEffects: boolean;
}

export interface MarkVSpecRouteParam {
  name: string;
  source: string;
  location: SourceLocation;
}

export interface MarkVSpecResponse {
  result: string;
  definition: string;
  location: SourceLocation;
}

export interface MarkVSpecFieldValidationSequence {
  fieldId: string;
  location: SourceLocation;
  firstViolationLocation?: SourceLocation;
  firstViolation: { id: string; line: number }[];
}

export interface MarkVSpecProcessStep {
  validationsForFields?: MarkVSpecFieldValidationSequence[];
  checks?: MarkVSpecRuleCheck[];
  name: string;
  marker?: string;
  indent: number;
  overview?: string[];
  notes?: string[];
  parallelGroup?: string;
  resolveGroup?: string;
  when: string[];
  skipWhen: string[];
  inputs: MarkVSpecProcessStepDetail[];
  receives: MarkVSpecProcessStepDetail[];
  results: MarkVSpecProcessStepDetail[];
  details: MarkVSpecProcessStepDetail[];
  supersedeRequestsIn?: { layoutId: string; location: SourceLocation };
  rowFrom?: MarkVSpecRowFrom;
  outcomes: MarkVSpecActionOutcome[];
  to?: string;
  target?: string;
  mode?: string;
  fragment?: string;
  content?: string;
  display?: MarkVSpecDisplayEffect;
  sideEffects: string[];
  propertyLocations: Record<string, SourceLocation[]>;
  location: SourceLocation;
}

export interface MarkVSpecRowFrom {
  elementId: string;
  location: SourceLocation;
}

export interface MarkVSpecDisplayEffect {
  target?: string;
  element?: string;
  message?: string;
  matchBy?: string;
  partial?: string;
  content?: string;
  contentSource: MarkVSpecProcessStepDetail[];
  location: SourceLocation;
  propertyLocations: Record<string, SourceLocation[]>;
}

export interface MarkVSpecProcessStepDetail {
  sendWhen?: string;
  sendWhenLocation?: SourceLocation;
  key: string;
  value: string;
  scope?: string;
  location: SourceLocation;
}

export type MarkVSpecProcessStepKind = "HttpRequest" | "ServerCall" | "Validate" | "Resolve" | "Immediate" | "Generic";

export interface MarkVSpecProcessStepExecutionReadModel {
  kind: MarkVSpecProcessStepKind;
  rowFrom?: MarkVSpecRowFrom;
  request?: MarkVSpecProcessStepDetail;
  call?: MarkVSpecProcessStepDetail;
  params: MarkVSpecProcessStepDetail[];
  validations: MarkVSpecProcessStepDetail[];
  validationsForFields?: MarkVSpecFieldValidationSequence[];
  errorCodes: MarkVSpecProcessStepDetail[];
  resolveGroup?: string;
  customDetails: MarkVSpecProcessStepDetail[];
}

export interface MarkVSpecProcessStepEffectsReadModel {
  state?: string;
  navigate?: string;
  update?: {
    target?: string;
    mode?: string;
    fragment?: string;
    content?: string;
  };
  display?: MarkVSpecDisplayEffect;
  responses: Array<{
    result: string;
    definition: string;
    location: SourceLocation;
  }>;
  outcomes: Array<{
    result: string;
    state?: string;
    navigate?: string;
    update?: {
      target?: string;
      mode?: string;
      fragment?: string;
      content?: string;
    };
    display?: MarkVSpecDisplayEffect;
    response?: {
      definition: string;
      location: SourceLocation;
    };
  }>;
}

export interface MarkVSpecProcessStepReadModel {
  step: MarkVSpecProcessStep;
  kind: MarkVSpecProcessStepKind;
  execution: MarkVSpecProcessStepExecutionReadModel;
  effects: MarkVSpecProcessStepEffectsReadModel;
}

export interface MarkVSpecAction {
  id: string;
  name: string;
  documentRole?: "template";
  fromStates: string[];
  triggeredBy?: string;
  triggeredByLocation?: SourceLocation;
  /** All distinct element triggers for shared actions. Singular fields remain for legacy consumers. */
  sharedTriggers?: Array<{ elementId: string; event: string }>;
  trigger?: {
    elementId: string;
    event: string;
  };
  transitions: MarkVSpecTransition[];
  target?: string;
  mode?: string;
  fragment?: string;
  sideEffects: string[];
  outcomes: MarkVSpecActionOutcome[];
  processSteps: MarkVSpecProcessStep[];
  routeParams: MarkVSpecRouteParam[];
  responses: MarkVSpecResponse[];
  properties: Record<string, string>;
  propertyLocations: Record<string, SourceLocation[]>;
  overview?: string[];
  notes?: string[];
  location: SourceLocation;
}

export interface MarkVSpecEventDispatch {
  event: string;
  actionId: string;
  location: SourceLocation;
  raw: string;
}

export interface MarkVSpecRule {
  firstViolation?: MarkVSpecRuleSourceReference[];
  documentRole?: "template";
  inputs?: { name: string; path: string; line: number }[];
  results?: import("./rule-results.js").RuleResult[];
  documentId?: string;
  id: string;
  name?: string;
  overview?: string[];
  notes?: string[];
  bodyLines?: string[];
  bullets: Array<{
    text: string;
    location: SourceLocation;
  }>;
  properties: Record<string, string | string[]>;
  propertyLocations: Record<string, SourceLocation[]>;
  location: SourceLocation;
}

export interface MarkVSpecValidationRule {
  documentRole?: "template";
  id: string;
  name?: string;
  overview?: string[];
  notes?: string[];
  bullets: Array<{
    text: string;
    location: SourceLocation;
  }>;
  rules: MarkVSpecValidationRuleEntry[];
  properties: Record<string, string | string[]>;
  propertyLocations: Record<string, SourceLocation[]>;
  location: SourceLocation;
}

export interface MarkVSpecValidationRuleEntry {
  name: string;
  targets: string[];
  location: SourceLocation;
  raw: string;
}

export interface MarkVSpecErrorCode {
  id: string;
  name?: string;
  overview?: string[];
  notes?: string[];
  bullets: Array<{
    text: string;
    location: SourceLocation;
  }>;
  properties: Record<string, string | string[]>;
  propertyLocations: Record<string, SourceLocation[]>;
  location: SourceLocation;
}

export type MarkVSpecHistoryFieldType = "string" | "date";

export interface MarkVSpecHistoryFieldSchema {
  /** Reader-only source occurrences of recognized field properties. */
  propertyLines?: number[];
  key: string;
  label: string;
  required: boolean;
  type: MarkVSpecHistoryFieldType;
  rawType?: string;
  location: SourceLocation;
  raw: string;
}

export interface MarkVSpecHistoryEntry {
  version: string;
  fields: Record<string, string>;
  fieldLocations: Record<string, SourceLocation[]>;
  bodyLines: string[];
  location: SourceLocation;
  raw: string;
}

export interface MarkVSpecNoteSection {
  title: string;
  line: number;
  lines: string[];
}

export interface MarkVSpecSectionProse {
  sectionId: string;
  title: string;
  kind: string;
  viewport?: string;
  slotName?: string;
  overview: string[];
  notes: string[];
  location: SourceLocation;
  renderKeys: string[];
}

export interface MarkVSpecParseResult {
  transfers?: import("./handoffs.js").Transfer[];
  initialLinks?: import("./initial-display.js").InitialLink[];
  entryPoints?: import("./entry-points.js").EntryPoint[];
  screen: MarkVSpecScreenSummary;
  states: MarkVSpecState[];
  layoutGroups: MarkVSpecLayoutGroup[];
  slotDefinitions: MarkVSpecSlotDefinition[];
  slotContents: MarkVSpecSlotContent[];
  elements: MarkVSpecElement[];
  formGroups: MarkVSpecFormGroup[];
  events: MarkVSpecEventDispatch[];
  actions: MarkVSpecAction[];
  validations: MarkVSpecValidationRule[];
  rules: MarkVSpecRule[];
  errorCodes: MarkVSpecErrorCode[];
  historyFields: MarkVSpecHistoryFieldSchema[];
  historyEntries: MarkVSpecHistoryEntry[];
  screenData?: import("./screen-data.js").ScreenDataDeclaration[];
  ruleReferences?: import("./rule-results.js").RuleReference[];
  dataReferences?: import("./screen-data.js").DataReference[];
  viewContexts: MarkVSpecViewContextDefinition[];
  viewContextSamples: MarkVSpecViewContextSample[];
  previewScenarios: MarkVSpecPreviewScenario[];
  sectionProse: MarkVSpecSectionProse[];
  notes: MarkVSpecNoteSection[];
  diagnostics: MarkVSpecDiagnostic[];
}

export interface MarkVSpecProjectParseResult {
  project: MarkVSpecProjectSummary;
  templates: MarkVSpecProjectScreen[];
  screens: MarkVSpecProjectScreen[];
  notes: MarkVSpecNoteSection[];
  diagnostics: MarkVSpecDiagnostic[];
}

export interface MarkVSpecLoadedProjectScreen {
  loadDiagnostic?: MarkVSpecDiagnostic;
  index: MarkVSpecProjectScreen;
  resolvedPath?: string;
  result?: MarkVSpecParseResult;
  sourceResult?: MarkVSpecParseResult;
}

export interface MarkVSpecProjectLoadResult {
  project: MarkVSpecProjectParseResult;
  templates: MarkVSpecLoadedProjectScreen[];
  screens: MarkVSpecLoadedProjectScreen[];
  diagnostics: MarkVSpecDiagnostic[];
  documentGraph: MarkVSpecProjectDocumentGraph;
}

export type MarkVSpecProjectDocumentKind = "project" | "screen" | "template" | "partial";

export interface MarkVSpecProjectDocumentGraphNode {
  path: string;
  kind: MarkVSpecProjectDocumentKind;
  documentId?: string;
}

export type MarkVSpecProjectDocumentDependencyKind = "project-screen" | "project-template" | "screen-template" | "document-partial";

export interface MarkVSpecProjectDocumentGraphEdge {
  fromPath: string;
  toPath: string;
  kind: MarkVSpecProjectDocumentDependencyKind;
  documentId?: string;
}

export interface MarkVSpecProjectDocumentGraph {
  projectPath?: string;
  nodes: MarkVSpecProjectDocumentGraphNode[];
  edges: MarkVSpecProjectDocumentGraphEdge[];
}

export interface MarkVSpecProjectTransitionNode {
  id: string;
  title?: string;
  route?: string;
  path?: string;
}

export interface MarkVSpecProjectTransitionEdge {
  sourceScreenId: string;
  sourceScreenTitle?: string;
  actionId: string;
  actionMarker?: string;
  actionName: string;
  fromState?: string;
  result?: string;
  target: string;
  /** Original navigation path when target was resolved to a screen ID. */
  originalTarget?: string;
  targetType: "screen" | "external" | "missing-screen";
  location: SourceLocation;
}

export interface MarkVSpecProjectTransitionGraph {
  nodes: MarkVSpecProjectTransitionNode[];
  edges: MarkVSpecProjectTransitionEdge[];
}

export interface MarkVSpecRenderOptions {
  /** @internal Scoped to one rendering pass. */
  ruleVisibility?: (condition: string) => boolean | undefined;
  snapshot?: import("./display-references.js").DisplayContext;
  /** Scenario display effects used solely for field-targeted message references. */
  fieldErrorDisplays?: readonly Pick<MarkVSpecDisplayEffect, "target" | "message" | "matchBy">[];
  /** Scenario replacements keyed by the target layout ID for this view only. */
  layoutDisplayElements?: ReadonlyMap<string, string>;
  /** Document-only replacements must be applied while the host context is available. */
  renderDisplay?: (
    target: string, parentDisabled: boolean, fieldError?: boolean, slotName?: string,
    repeatedField?: { layout: MarkVSpecLayoutGroup; row: MarkVSpecSampleRow }
  ) => string | undefined;
  /** Optional static representation of a form control in a document drawing. */
  renderControl?: (control: {
    element: MarkVSpecElement;
    classes: string;
    disabled: boolean;
    caption: string;
    value: string;
    unusedSample?: string;
    origin: "initial" | "sample" | "override" | "resolved" | "unknown" | "value" | "none";
    placeholder: string;
    hint: string;
    selected: ReadonlySet<string>;
    checked?: boolean;
    /** A row supplied the selection expression, even if its value is unknown. */
    rowChecked?: boolean;
    repeatChoice?: import("./repeat-domain.js").ResolvedRepeatChoice;
  }) => string;
  fragmentParentDisabled?: boolean;
  renderPartial?: (reference: MarkVSpecPartialReference, state?: string, viewport?: string, layoutId?: string) => string | undefined;
  /** Independently resolved conditions and data for the enclosing template. */
  templatePreview?: Pick<MarkVSpecRenderOptions, "state" | "modelValues" | "viewValues" | "routeValues" | "sampleOverrides" | "ruleVisibility"> & {
    stateNames: Set<string>;
  };
  state?: string;
  viewport?: string;
  modelValues?: Record<string, boolean | number | string>;
  viewValues?: Record<string, boolean | number | string>;
  routeValues?: Record<string, string>;
  sampleOverrides?: Record<string, MarkVSpecPreviewScenarioSample>;
  messages?: Partial<Pick<RendererMessages, "noVisibleElements" | "conditionNotEvaluated" | "repeatRowsUnevaluated" |
    "repeatValueUnevaluated" | "repeatChoiceModeUnevaluated" | "repeatOptionsUnevaluated" |
    "repeatSelectionUnevaluated" | "repeatChoiceSelected" | "repeatChoiceUnselected">>;
  showIds?: boolean;
  includeConditionalContent?: boolean;
  /** @internal Include template markers in the handoff drawing. */
  showTemplateMarkers?: boolean;
  /** Non-interactive captions for controls whose actions belong to the template. */
  showTemplateActionLabels?: boolean;
  markerFilter?: (id: string, category: "layout" | "element" | "action" | "form-group") => boolean;
  markerLink?: (id: string, category: "layout" | "element" | "action" | "form-group") => string | undefined;
  markerVisibility?: {
    layout?: boolean;
    element?: boolean;
    action?: boolean;
    formGroup?: boolean;
  };
  includeStyles?: boolean;
}
