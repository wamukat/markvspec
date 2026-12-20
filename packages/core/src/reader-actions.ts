import { buildMarkVSpecProcessStepReadModel } from "./action-process-read-model.js";
import { parseDisplayMessageReference, parseFieldErrorTarget } from "./display-effect.js";
import { allResolvedLayoutGroups } from "./layout-resolution.js";
import { decisions, type DecisionContext } from "./decisions.js";
import { requestGuard, requests, type RowContext } from "./sending.js";
import type {
  MarkVSpecAction, MarkVSpecActionOutcome, MarkVSpecElement, MarkVSpecParseResult, MarkVSpecProcessStep
} from "./types.js";

export interface ReaderActionContext extends DecisionContext, RowContext {}

function bindings(element: MarkVSpecElement, actionId: string) {
  const event = element.properties["action event"];
  const explicitEvent = typeof event === "string" ? event.trim() || undefined : undefined;
  const common = {
    element, explicitEvent, previewEvent: explicitEvent ?? (element.type === "custom:Form" ? "submit" : "click")
  };
  const items = [...element.tabs, ...element.accordionItems, ...element.actionMenuItems];
  return [
    ...(element.properties.action === actionId
      ? [{ ...common, item: undefined, location: element.propertyLocations.action?.[0] ?? element.location }]
      : []),
    ...items.filter(item => item.action === actionId).map(item => ({
      ...common, item, location: item.propertyLocations.action[0] ?? item.location
    }))
  ];
}

// Match the transition occurrence, never a result label shared by other steps.
function effects(spec: MarkVSpecParseResult, action: MarkVSpecAction, owner: MarkVSpecProcessStep | MarkVSpecActionOutcome) {
  const lines = [...(owner.propertyLocations.state ?? []), ...(owner.propertyLocations.navigate ?? [])];
  const display = owner.display;
  const target = display?.target && (parseFieldErrorTarget(display.target) ?? display.target);
  const messageOwner = display?.message && parseDisplayMessageReference(display.message)?.sourceId;
  return {
    transitions: action.transitions.filter(t => lines.some(loc => loc.line === t.location.line)),
    // No command is implied by state visibility. Return every candidate so the caller
    // can distinguish an unresolved reference from a unique or ambiguous definition.
    explicitDisplay: display && {
      command: display,
      targets: [
        ...spec.elements.filter(e => e.id === target),
        ...spec.formGroups.filter(g => g.id === target),
        ...allResolvedLayoutGroups(spec).filter(l => l.id === target)
      ],
      elements: spec.elements.filter(e => e.id === display.element),
      messageOwners: [
        ...spec.validations.filter(v => v.id === messageOwner),
        ...spec.rules.filter(r => r.id === messageOwner)
      ]
    }
  };
}

function branch(spec: MarkVSpecParseResult, action: MarkVSpecAction, outcome: MarkVSpecActionOutcome) {
  return { outcome, ...effects(spec, action, outcome) };
}

/**
 * Read one defining document. The placement model determines which bindings are
 * actually visible. Guards describe this context only, not reachability or order
 * of completion. Source records retain all original argument and effect locations.
 */
export function readerActions(spec: MarkVSpecParseResult, context: ReaderActionContext = {}) {
  const source = decisions(spec, context);
  // requests() emits only parameterized steps. Evaluate these in declaration order,
  // including repeated names, and handle parameterless calls independently below.
  const evaluated = requests(spec, source, context);
  let next = 0;
  return spec.actions.map(action => {
    const state = spec.initialLinks?.find(link => link.target === action.id)?.state ?? context.state;
    const engine = source.forRequest(state);
    return {
      id: action.id,
      location: action.location,
      name: action.name,
      overview: action.overview,
      notes: action.notes,
      starts: action.fromStates.map((name, index) => ({
        name, location: action.propertyLocations.from?.[index],
        definitions: spec.states.filter(s => s.name === name)
      })),
      // The parser's canonical trigger can refer to just the first of several buttons.
      bindings: spec.elements.flatMap(element => bindings(element, action.id)),
      // A form group's submit declaration does not imply a preview event.
      formSubmissions: spec.formGroups.flatMap(group =>
        group.submit?.actionId === action.id ? [{ group, submit: group.submit }] : []),
      events: spec.events.filter(event => event.actionId === action.id),
      steps: action.processSteps.map(step => {
        const { kind, execution } = buildMarkVSpecProcessStepReadModel(step);
        const guard = requestGuard(step, engine);
        const args = step.details.filter(detail => detail.key.startsWith("request.params."));
        const parameters = args.length ? evaluated[next++].params : [];
        return {
          step, kind, execution,
          guard: { state, decision: guard },
          request: kind === "HttpRequest" ? {
            details: step.details.filter(d => d.key === "request" || d.key.startsWith("request.")),
            arguments: args, parameters
          } : undefined,
          receives: step.receives.map(input => ({
            input,
            validations: input.key === "validation"
              ? spec.validations.filter(v => input.value === v.id + ".result") : [],
            sources: input.key === "response" ? spec.actions.flatMap(sender =>
              sender.processSteps.filter(p => p.marker && input.value === sender.id + "." + p.marker + ".response")
                .map(p => ({ action: sender.id, actionLocation: sender.location, marker: p.marker, location: p.location }))
            ) : []
          })),
          direct: effects(spec, action, step),
          branches: step.outcomes.map(outcome => branch(spec, action, outcome))
        };
      }),
      otherwise: action.outcomes.map(outcome => branch(spec, action, outcome))
    };
  });
}

export type ReaderAction = ReturnType<typeof readerActions>[number];
export type ReaderStep = ReaderAction["steps"][number];
export type ReaderBranch = ReaderStep["branches"][number];
