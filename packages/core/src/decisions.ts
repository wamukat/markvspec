import { readScreenData } from "./screen-data.js";
import type { MarkVSpecParseResult as Spec, MarkVSpecRule } from "./types.js";

type ControlReader = (key: string) => unknown;

export interface RequestEngine {
  condition(text: string, control?: ControlReader): Decision;
  value(text: string): Decision;
}

export interface DecisionContext {
  model?: Record<string, unknown>;
  state?: string;
  entry?: Record<string, unknown>;
  phase?: "initial" | "display" | "confirm";
  rule?: Record<string, unknown>;
}

export type Decision = { status: "known"; value: unknown } | { status: "unknown"; reason: string };

function requireBoolean(value: unknown): boolean {
  if (typeof value !== "boolean") throw new Error("Expected boolean");
  return value;
}

// Parse both sides before evaluating. Boolean short circuiting never skips syntax checks.
function expression(text: string, read: (ref: string) => unknown, states: Set<string>, domain: (name: string) => string[] | undefined, bare?: (name: string) => void, control?: (key: string) => () => unknown): () => unknown {
  const token = /\s*(\$\{(?:input|model|entry|rule)\.[\p{L}\p{N}_.-]+\}|"(?:\\.|[^"\\])*"|E-[\p{L}\p{N}_-]+\.(?:checked|value)|!=|=|\(|\)|[\p{L}\p{N}_-]+)/uy;
  const tokens: string[] = [];
  let offset = 0;
  while (offset < text.length) {
    token.lastIndex = offset;
    const part = token.exec(text);
    if (!part) throw new Error("Unstructured condition");
    offset = token.lastIndex;
    tokens.push(part[1]);
  }
  const enums = new Map<() => unknown, string[]>();
  let i = 0;
  function take(expected: string) {
    if (tokens[i] !== expected) return false;
    i++;
    return true;
  }
  function atom(choices?: readonly string[]): () => unknown {
    if (take("(")) {
      const term = or();
      if (!take(")")) throw new Error("Missing closing parenthesis");
      return term;
    }
    const arg = tokens[i++];
    if (!arg || ["AND", "OR", "=", "!=", ")"].includes(arg)) throw new Error("Missing operand");
    if (arg.startsWith("E-") && arg.includes(".")) {
      if (!control) throw new Error("Control outside send condition");
      return control(arg);
    }
    if (arg.startsWith("${")) {
      const term = () => read(arg.slice(2, -1));
      const choices = arg.startsWith("${rule.") ? domain(arg.slice(7, -1)) : undefined;
      if (choices) enums.set(term, choices);
      return term;
    }
    if (/^(?:true|false|null|-?\d+|".*")$/u.test(arg)) {
      const value = JSON.parse(arg);
      return () => value;
    }
    if (choices?.includes(arg)) return () => arg;
    if (choices && !bare) throw new Error("Expected a quoted string or declared enum member: " + arg);
    bare?.(arg);
    if (states.has(arg) || bare) return () => read("state." + arg);
    throw new Error("Unstructured condition: " + arg);
  }
  function comparison(): () => unknown {
    if (take("NOT") || take("not")) {
      const operand = comparison();
      return () => !requireBoolean(operand());
    }
    const left = atom();
    const op = tokens[i];
    if (!take("=") && !take("!=")) return left;
    const right = atom(enums.get(left) ?? []);
    return () => {
      const a = left(), b = right();
      const choices = enums.get(left);
      if (choices && b !== null && !choices.includes(String(b))) throw new Error("Unknown enum comparison: " + b);
      if (a !== null && b !== null && typeof a !== typeof b) throw new Error("Comparison type mismatch");
      return op === "=" ? a === b : a !== b;
    };
  }
  function and() {
    let current = comparison();
    while (take("AND")) {
      const left = current, right = comparison();
      current = () => requireBoolean(left()) && requireBoolean(right());
    }
    return current;
  }
  function or() {
    let current = and();
    while (take("OR")) {
      const left = current, right = and();
      current = () => requireBoolean(left()) || requireBoolean(right());
    }
    return current;
  }
  const result = or();
  if (i !== tokens.length) throw new Error("Unstructured condition");
  return result;
}

function attempt(evaluate: () => unknown): Decision {
  try { return { status: "known", value: evaluate() }; }
  catch (e) { return { status: "unknown", reason: e instanceof Error ? e.message : "Unknown" }; }
}

export function decisions(spec: Spec, context: DecisionContext = {}) {
  const states = new Set(spec.states.map(s => s.name));
  const active = new Set<string>();
  const definitions = spec.rules.filter(r => r.documentId === spec.screen.id)
    .flatMap(owner => (owner.results ?? []).map(item => ({ owner, item })));
  const cache = new Map<string, Decision>();
  function evaluate(text: string, owner?: MarkVSpecRule, control?: ControlReader) {
    return expression(text.trim(), key => read(key, owner), states, name => definitions.find(d => d.item.name === name)?.item.values,
      undefined, control && (key => () => control(key)))();
  }
  function read(key: string, owner?: MarkVSpecRule): unknown {
    const [ns, name, ...rest] = key.split(".");
    if (ns === "state") {
      if (!context.state || !states.has(context.state)) throw new Error("Unknown state");
      return context.state === name;
    }
    if (ns === "input") {
      const alias = owner?.inputs?.find(a => a.name === name);
      if (!alias) throw new Error("Unknown " + key);
      return read([alias.path, ...rest].join("."));
    }
    if (ns === "rule") {
      const result = resolve(name);
      if (result.status === "unknown") throw new Error(result.reason);
      return result.value;
    }
    if (ns === "entry" && context.phase !== "initial") throw new Error("Expired " + key);
    const path = [name, ...rest].join(".");
    const value = readScreenData(path, ns === "entry" ? context.entry : context.model);
    if (value.status !== "supplied") throw new Error(value.status + ": " + key);
    const data = spec.screenData?.find(d => d.documentId === spec.screen.id && d.name === name);
    const type = ns === "entry" ? spec.entryPoints?.flatMap(e => e.params).find(p => p.name === name && !p.target)?.type
      : rest.length ? data?.fields.find(f => f.name === rest[0])?.type : data?.type;
    if (!type || rest.length > 1) throw new Error("Undeclared " + key);
    if (value.value !== null && !(type === "integer" ? Number.isSafeInteger(value.value) : typeof value.value === type)) {
      throw new Error("Type mismatch: " + key);
    }
    return value.value;
  }
  function resolve(name: string): Decision {
    if (cache.has(name)) return cache.get(name)!;
    if (active.has(name)) return { status: "unknown", reason: "Cycle: " + name };
    active.add(name);
    const result = attempt(() => {
      const matches = definitions.filter(d => d.item.name === name);
      if (matches.length !== 1) throw new Error("Ambiguous or missing result: " + name);
      const { owner, item } = matches[0];
      const supplied = context.rule && Object.hasOwn(context.rule, name);
      let value = supplied ? context.rule![name] : evaluate(item.from, owner);
      if (!supplied && item.mapping) {
        const rows = item.mapping.filter(row => row.key === value);
        if (rows.length !== 1) throw new Error("Unmapped or conflicting input: " + name);
        value = item.type === "boolean" ? rows[0].value === "true" : rows[0].value;
      }
      if (item.type === "boolean") return requireBoolean(value);
      if (typeof value !== "string" || !item.values?.includes(value)) throw new Error("Unknown enum value: " + name);
      return value;
    });
    active.delete(name);
    cache.set(name, result);
    return result;
  }
  return {
    // A request is evaluated after the initial response. Never share its rule cache.
    forRequest: (state?: string): RequestEngine => decisions(spec, {
      model: context.model, rule: context.rule, state: state ?? context.state, phase: "display"
    }),
    resolve,
    value: (text: string) => attempt(() => evaluate(text)),
    condition: (text: string, control?: ControlReader) => attempt(() => requireBoolean(evaluate(text, undefined, control))),
    results: () => Object.fromEntries(definitions.map(d => [d.item.name, resolve(d.item.name)]))
  };
}

export function bareOperands(text: string, domains: ReadonlyMap<string, string[]>): string[] {
  const names: string[] = [];
  try {
    expression(text.trim(), () => undefined, new Set(), name => domains.get(name), name => names.push(name));
    return names;
  } catch {
    return []; // Prose is not a structured expression.
  }
}

// Walk both branches during parsing without reading any control values.
export function sendControls(text: string): string[] {
  const controls: string[] = [];
  if (/E-[\p{L}\p{N}_-]+\./u.test(text)) {
    expression(text.trim(), () => undefined, new Set(), () => undefined, () => {}, key => {
      controls.push(key);
      return () => undefined;
    });
  }
  return controls;
}
