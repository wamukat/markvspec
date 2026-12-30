import { buildRequestSupersessionTrace } from "@markvspec/core/browser";
import type {
  MarkVSpecParseResult,
  RendererMessages,
  RequestSupersessionProcess,
  RequestSupersessionScope,
  RequestSupersessionTrace
} from "@markvspec/core/browser";
import { escapeHtml } from "./index.js";
import { processAnchor } from "./process-cases.js";

type TraceIndex = ReturnType<typeof buildRequestSupersessionTrace>;
type Action = MarkVSpecParseResult["actions"][number];
type Step = Action["processSteps"][number];

type SourceAttributes = (process: RequestSupersessionProcess) => string;

function layoutLabel({ id, name, properties }: RequestSupersessionScope["layout"]): string {
  return [properties.marker || id, name, properties.marker ? `(${id})` : ""].filter(Boolean).join(" ");
}

function scopeLabel({ layout, placement, documentId, documentRole }: RequestSupersessionScope): string {
  return [...placement.map(layoutLabel), documentRole ? documentId : undefined, layoutLabel(layout)]
    .filter(Boolean).join(" / ");
}

export function requestProcessLabel({ action, step, documentId, documentRole }: RequestSupersessionProcess): string {
  const reference = [action.properties.marker || action.id, step.marker].filter(Boolean).join(".");
  return [documentRole ? documentId : undefined, reference, action.name, step.name].filter(Boolean).join(" · ");
}

export function requestSupersessionRows(
  entry: RequestSupersessionTrace,
  messages: RendererMessages,
  processLink: (process: RequestSupersessionProcess) => string
): string[][] {
  const rows: string[][] = [];
  const processList = (processes: RequestSupersessionProcess[]) => [...new Map(
    processes.map(process => [process.step, process])
  ).values()].map(processLink).join("<br>");
  for (const scope of entry.scopes) {
    rows.push([messages.requestSupersessionScope, escapeHtml(scopeLabel(scope))]);
    rows.push([messages.requestSupersessionParticipants, processList(scope.participants)]);
  }
  if (entry.scopes.length) {
    rows.push([messages.requestSupersessionEarlier, escapeHtml(messages.requestSupersessionDispatch)]);
    if (entry.receivers.length) rows.push([messages.requestSupersessionReceivers, processList(entry.receivers)]);
  }
  if (entry.sources.length) {
    const byScope = new Map<RequestSupersessionScope | undefined, RequestSupersessionProcess[]>();
    for (const { process, scopes } of entry.sources) {
      for (const scope of scopes.length ? scopes : [undefined]) {
        const sources = byScope.get(scope) ?? [];
        sources.push(process);
        byScope.set(scope, sources);
      }
    }
    for (const [scope, processes] of byScope) {
      const name = scope ? scopeLabel(scope) : messages.requestSupersessionUnscoped;
      rows.push([messages.requestSupersessionSources, `<strong>${escapeHtml(name)}</strong><br>${processList(processes)}`]);
    }
    rows.push([messages.requestSupersessionResult, escapeHtml(messages.requestSupersessionApplied)]);
    rows.push([messages.requestSupersessionEarlier, escapeHtml(messages.requestSupersessionIgnored)]);
  }
  return rows;
}

export function createRequestSupersessionPresenter(
  trace: TraceIndex,
  actions: Action[],
  messages: RendererMessages,
  sourceAttributes?: SourceAttributes,
  processSourceLinks = false
) {
  const visibleSteps = new Set(actions.flatMap(action => action.processSteps));
  const linkedSteps = new Set<Step>();
  for (const [step, { sources, receivers, scopes }] of trace) {
    linkedSteps.add(step);
    for (const { process } of sources) linkedSteps.add(process.step);
    for (const receiver of receivers) linkedSteps.add(receiver.step);
    for (const scope of scopes) {
      for (const participant of scope.participants) linkedSteps.add(participant.step);
    }
  }

  function processLink(process: RequestSupersessionProcess): string {
    const { action, step } = process;
    const text = requestProcessLabel(process);
    const attributes = sourceAttributes?.(process) ?? "";
    const lineLabel = messages.requestSupersessionSourceLine.replace("{line}", String(step.location.line));
    const line = ` <span class="process-card-meta">${escapeHtml(lineLabel)}</span>`;
    // The VS Code webview handles fragment hrefs before the double-click can
    // reach the source target a second time.
    if (processSourceLinks && attributes) {
      return `<span role="link" tabindex="0"${attributes}>${escapeHtml(text)}${line}</span>`;
    }
    if (visibleSteps.has(step)) {
      const anchor = processAnchor(action.id, step.marker ?? `line-${step.location.line}`);
      return `<a href="#${escapeHtml(anchor)}"${attributes}>${escapeHtml(text)}${line}</a>`;
    }
    return `<span${attributes}>${escapeHtml(text)}${line}</span>`;
  }

  return {
    headingAttributes(action: Action, step: Step): string {
      if (!linkedSteps.has(step)) return "";
      const anchor = step.marker ? "" : ` id="${escapeHtml(processAnchor(action.id, `line-${step.location.line}`))}"`;
      return anchor + (sourceAttributes?.({ action, step }) ?? "");
    },
    render(step: Step): string {
      const entry = trace.get(step);
      if (!entry) return "";
      const rows = requestSupersessionRows(entry, messages, processLink).map(([heading, value]) =>
        `<tr><th scope="row">${escapeHtml(heading)}</th><td>${value}</td></tr>`);
      return `<table class="process-case request-supersession"><colgroup><col><col></colgroup><tbody>${rows.join("")}</tbody></table>`;
    }
  };
}

export type RequestSupersessionPresenter = ReturnType<typeof createRequestSupersessionPresenter>;
