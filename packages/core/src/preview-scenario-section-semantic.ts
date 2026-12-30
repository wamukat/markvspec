import { reportWarning } from "./report.js";
import { createMarkVSpecDiagnostic } from "./diagnostic-messages.js";
import { parseRepeatSampleScalar } from "./repeat-domain.js";
import { elementIdPattern, layoutIdPattern, validationIdRegex } from "./ids.js";
import { grammarAllowedStructuredItemKeys, grammarItemForContext } from "./grammar-runtime.js";
import type { BlockAst, SectionAst } from "./markdown-section-ast.js";
import { addPropertyLocation } from "./section-property-accumulator.js";
import { createUnrepresentedSourceTextDiagnostic, createUnsupportedStructuredItemDiagnostic } from "./source-text-diagnostics.js";
import type {
  MarkVSpecDiagnostic,
  MarkVSpecPreviewScenario,
  MarkVSpecPreviewScenarioSelection,
  MarkVSpecRepeatSampleValue,
  MarkVSpecSampleRow,
  MarkVSpecSampleRows,
  MarkVSpecSectionProse,
  SourceLocation
} from "./types.js";

export interface PreviewScenarioListItem {
  text: string;
  depth: number;
  range?: { start: { line: number } };
}

export interface PreviewScenarioParsedBullet {
  text: string;
  indent: number;
  location: SourceLocation;
}

export interface PreviewScenarioSectionSemanticSupport {
  appendEntityProseLines(entity: { overview?: string[]; notes?: string[] }, block: BlockAst, hasStructuredContent: boolean): void;
  isEntityNoteBlock(block: BlockAst): boolean;
  isSectionNotesHeading(block: BlockAst): boolean;
  listItems(blocks: BlockAst[]): PreviewScenarioListItem[];
  parsedBulletFromListItem(item: PreviewScenarioListItem): PreviewScenarioParsedBullet;
  proseForSection(section: SectionAst, overviewBlocks: BlockAst[], noteBlocks: BlockAst[], renderKeys: string[]): MarkVSpecSectionProse[];
  splitKeyValue(text: string): [string, string | undefined];
}

export interface PreviewScenarioSectionSemanticResult {
  previewScenarios: MarkVSpecPreviewScenario[];
  sectionProse: MarkVSpecSectionProse[];
  diagnostics: MarkVSpecDiagnostic[];
}

const previewScenarioPropertyKeys = grammarAllowedStructuredItemKeys("preview-scenario.property");

const partialHostIdRegex = new RegExp(String.raw`^${layoutIdPattern}$`, "u");
const elementIdRegexForSamples = new RegExp(String.raw`^${elementIdPattern}$`, "u");

export function parsePreviewScenariosSection(
  section: SectionAst,
  support: PreviewScenarioSectionSemanticSupport
): PreviewScenarioSectionSemanticResult {
  const scenarios: MarkVSpecPreviewScenario[] = [];
  const diagnostics: MarkVSpecDiagnostic[] = [];
  let current: MarkVSpecPreviewScenario | undefined;
  let currentHasStructuredContent = false;
  let hasSeenEntity = false;
  let inSectionNotes = false;
  const sectionOverviewBlocks: BlockAst[] = [];
  const sectionNoteBlocks: BlockAst[] = [];

  for (const block of section.blocks) {
    if (support.isSectionNotesHeading(block)) {
      current = undefined;
      currentHasStructuredContent = false;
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
    if (block.type === "heading" && block.depth === 3) {
      hasSeenEntity = true;
      current = {
        name: block.text.trim(),
        route: [],
        samples: [],
        cases: [],
        properties: {},
        propertyLocations: {},
        location: { line: block.range?.start.line ?? 1 }
      };
      scenarios.push(current);
      currentHasStructuredContent = false;
      continue;
    }
    if (!current) {
      if (!hasSeenEntity && support.isEntityNoteBlock(block)) {
        sectionOverviewBlocks.push(block);
      }
      continue;
    }
    if (support.isEntityNoteBlock(block)) {
      support.appendEntityProseLines(current, block, currentHasStructuredContent);
      continue;
    }
    if (block.type !== "list") {
      continue;
    }
    currentHasStructuredContent = true;
    let activeKey: string | undefined;
    let activeSample: MarkVSpecPreviewScenario["samples"][number] | undefined;
    let activeSampleRow: MarkVSpecSampleRow | undefined;
    const items = support.listItems([block]);
    for (let index = 0; index < items.length; index++) {
      const item = items[index];
      const bullet = support.parsedBulletFromListItem(item);
      const [keyPart, valuePart] = support.splitKeyValue(bullet.text);
      const key = keyPart.trim();
      const value = valuePart?.trim();
      if (bullet.indent === 0) {
        activeSample = undefined;
        activeSampleRow = undefined;
      }
      if (item.depth > 0) {
        if (activeKey === "cases") {
          const caseRef = parsePreviewScenarioCaseReference(bullet.text, bullet.location);
          if (caseRef) {
            current.cases.push(caseRef);
          } else {
            reportWarning(
              diagnostics,
              `Preview Scenario ${current.name} has malformed case reference: ${bullet.text}. Use A-ActionId.P-marker.case-name.`,
              bullet.location.line
            );
          }
          continue;
        }
        if (activeKey === "samples") {
          if (bullet.indent === 1 && (partialHostIdRegex.test(key) || validationIdRegex.test(key))) {
            let next = index + 1;
            while (next < items.length && items[next].depth > 1) next++;
            applyStructuredRowsSample(current, bullet, items.slice(index + 1, next), diagnostics, support);
            activeSample = undefined;
            activeSampleRow = undefined;
            index = next - 1;
            continue;
          }
          const sampleResult = applyPreviewScenarioSampleBullet(current, bullet, activeSample, activeSampleRow, diagnostics, support);
          if (sampleResult.sample) {
            activeSample = sampleResult.sample;
          }
          if (sampleResult.row) {
            activeSampleRow = sampleResult.row;
          }
          continue;
        }
        if (activeKey === "route") {
          applyPreviewScenarioRouteBullet(current, bullet, diagnostics, support);
          continue;
        }
        diagnostics.push(createUnrepresentedSourceTextDiagnostic({
          text: bullet.text,
          location: bullet.location
        }));
        continue;
      }

      activeKey = key;
      if (key === "template" || key === "partials") {
        let next = index + 1;
        while (next < items.length && items[next].depth > 0) next++;
        applyPreviewScenarioSelectionBlock(current, key, value, bullet.location, items.slice(index + 1, next), diagnostics, support);
        index = next - 1;
        continue;
      }
      if ((key === "cases" || key === "samples" || key === "route") && (value === undefined || value === "")) {
        continue;
      }
      if (value === undefined) {
        diagnostics.push(createUnsupportedStructuredItemDiagnostic({
          context: `Preview Scenario ${current.name}`,
          text: bullet.text,
          location: bullet.location,
          allowed: previewScenarioPropertyKeys.join(", ")
        }));
        continue;
      }
      if (key === "route") {
        reportWarning(
          diagnostics,
          `Preview Scenario ${current.name} route must be a block with key: value entries.`,
          bullet.location.line
        );
        continue;
      }
      if (!grammarItemForContext("preview-scenario.property", key)?.represented) {
        diagnostics.push(createUnsupportedStructuredItemDiagnostic({
          context: `Preview Scenario ${current.name}`,
          text: bullet.text,
          location: bullet.location,
          allowed: previewScenarioPropertyKeys.join(", ")
        }));
        continue;
      }
      current.properties[key] = value;
      addPropertyLocation(current.propertyLocations, key, bullet.location);
      if (key === "state") {
        current.state = value;
      } else if (key === "model") {
        current.model = value;
      } else if (key === "view") {
        current.view = value;
      } else if (key === "before") {
        current.before = value;
      }
    }
  }

  return {
    previewScenarios: scenarios,
    sectionProse: support.proseForSection(section, sectionOverviewBlocks, sectionNoteBlocks, ["preview-scenarios"]),
    diagnostics
  };
}

function applyPreviewScenarioSelectionBlock(
  scenario: MarkVSpecPreviewScenario,
  key: "template" | "partials",
  value: string | undefined,
  location: SourceLocation,
  entries: PreviewScenarioListItem[],
  diagnostics: MarkVSpecDiagnostic[],
  support: PreviewScenarioSectionSemanticSupport
): void {
  const error = (message: string, line = location.line): void => {
    diagnostics.push({ severity: "error", message: `Preview Scenario ${scenario.name} ${message}`, line });
  };
  if (Object.hasOwn(scenario.properties, key)) {
    error(`repeats ${key}.`);
    return;
  }
  scenario.properties[key] = value ?? "";
  addPropertyLocation(scenario.propertyLocations, key, location);
  if (value !== "" || entries.length === 0) {
    error(`${key} must be a nonempty nested block.`);
    return;
  }

  const selection = (entry: PreviewScenarioListItem): MarkVSpecPreviewScenarioSelection | undefined => {
    const [property, name] = support.splitKeyValue(entry.text);
    if (property.trim() === "scenario" && name?.trim()) {
      return { scenario: name.trim(), location: support.parsedBulletFromListItem(entry).location };
    }
    return undefined;
  };
  if (key === "template") {
    const entry = entries[0];
    const reference = entry.depth === 1 ? selection(entry) : undefined;
    if (entries.length === 1 && reference) {
      scenario.template = reference;
    } else {
      const invalid = reference ? entries[1] : entry;
      error("template must contain exactly one scenario: name entry.", invalid.range?.start.line);
    }
    return;
  }

  const partials: NonNullable<MarkVSpecPreviewScenario["partials"]> = {};
  let host: { id: string; line: number; hasSelection: boolean } | undefined;
  for (const entry of entries) {
    const line = support.parsedBulletFromListItem(entry).location.line;
    if (entry.depth === 1) {
      if (host && !host.hasSelection) {
        error(`partials host ${host.id} must contain one scenario: name entry.`, host.line);
      }
      const [idPart, hostValue] = support.splitKeyValue(entry.text);
      const id = idPart.trim();
      if (hostValue?.trim() !== "" || !partialHostIdRegex.test(id)) {
        error("partials must use a Layout ID followed by a nested scenario: name entry.", line);
        host = undefined;
      } else {
        host = { id, line, hasSelection: false };
      }
      continue;
    }
    const reference = entry.depth === 2 ? selection(entry) : undefined;
    if (!host || !reference || host.hasSelection) {
      error("partials must specify exactly one scenario: name per Layout ID.", line);
      continue;
    }
    host.hasSelection = true;
    if (Object.hasOwn(partials, host.id)) {
      error(`repeats partials host ${host.id}.`, host.line);
    } else {
      partials[host.id] = reference;
    }
  }
  if (host && !host.hasSelection) {
    error(`partials host ${host.id} must contain one scenario: name entry.`, host.line);
  }
  scenario.partials = partials;
}

function applyPreviewScenarioRouteBullet(
  scenario: MarkVSpecPreviewScenario,
  bullet: PreviewScenarioParsedBullet,
  diagnostics: MarkVSpecDiagnostic[],
  support: PreviewScenarioSectionSemanticSupport
): void {
  if (bullet.indent !== 1) {
    reportWarning(
      diagnostics,
      `Preview Scenario ${scenario.name} route entry must use key: value entries.`,
      bullet.location.line
    );
    return;
  }

  const [keyPart, valuePart] = support.splitKeyValue(bullet.text);
  const key = keyPart.trim();
  const value = valuePart?.trim();
  if (!key || value === undefined || value === "") {
    reportWarning(
      diagnostics,
      `Preview Scenario ${scenario.name} route entry must use key: value entries.`,
      bullet.location.line
    );
    return;
  }

  if (!grammarItemForContext("preview-scenario.route-property", "route parameter key")?.represented) {
    return;
  }
  scenario.route.push({
    key,
    value,
    location: bullet.location
  });
}

function parsePreviewScenarioCaseReference(text: string, location: SourceLocation): MarkVSpecPreviewScenario["cases"][number] | undefined {
  const match = /^(A-[\p{L}\p{N}-]+)\.(P[A-Za-z0-9_-]*)\.([A-Za-z][A-Za-z0-9_-]*)$/u.exec(text.trim());
  if (!match) {
    return undefined;
  }
  return {
    actionId: match[1],
    processMarker: match[2],
    caseName: match[3],
    raw: text,
    location
  };
}

function applyStructuredRowsSample(
  scenario: MarkVSpecPreviewScenario,
  target: PreviewScenarioParsedBullet,
  entries: PreviewScenarioListItem[],
  diagnostics: MarkVSpecDiagnostic[],
  support: PreviewScenarioSectionSemanticSupport
): void {
  const [rawId, value] = support.splitKeyValue(target.text);
  const id = rawId.trim();
  const isValidation = validationIdRegex.test(id);
  let malformed = false;
  function report(bullet: PreviewScenarioParsedBullet): void {
    malformed = true;
    diagnostics.push(isValidation ? {
      severity: "error",
      code: "previewScenario.invalidViolationRows",
      message: `Preview Scenario ${scenario.name} has malformed violation rows for ${id}: ${bullet.text}. Use rows with row entries and scalar keys, or rows: [].`,
      line: bullet.location.line
    } : createMarkVSpecDiagnostic(
      "error", "previewScenario.invalidRepeatRows", { scenario: scenario.name, layoutId: id, entry: bullet.text }, bullet.location.line
    ));
  }
  const sample: MarkVSpecPreviewScenario["samples"][number] = { elementId: id, location: target.location };
  scenario.samples.push(sample);
  if (value?.trim()) {
    report(target);
    return;
  }
  const bullets = entries.map(item => support.parsedBulletFromListItem(item));
  const rows = bullets[0];
  if (!rows) {
    report(target);
    return;
  }
  const [key, rawValue] = support.splitKeyValue(rows.text);
  const rowsValue = rawValue?.trim();
  if (rows.indent !== 2 || key.trim() !== "rows" || (rowsValue !== "" && rowsValue !== "[]")) {
    report(rows);
    return;
  }
  const children = bullets.slice(1);
  if (rowsValue === "[]") {
    if (children.length > 0) report(children[0]);
    if (!isValidation || !malformed) sample.rows = { rows: [], explicitEmpty: true, location: rows.location };
    return;
  }
  if (children.length === 0) {
    report(rows);
    return;
  }
  const parsed = parseRepeatRows(rows, children, support, report, !isValidation);
  if (!isValidation || !malformed) sample.rows = parsed;
}

function parseRepeatRows(
  collection: PreviewScenarioParsedBullet,
  entries: PreviewScenarioParsedBullet[],
  support: PreviewScenarioSectionSemanticSupport,
  report: (bullet: PreviewScenarioParsedBullet) => void,
  acceptsCandidateRows = true
): MarkVSpecSampleRows {
  const rows: MarkVSpecSampleRow[] = [];
  for (let index = 0; index < entries.length; index++) {
    const entry = entries[index];
    const [key, value] = support.splitKeyValue(entry.text);
    if (entry.indent !== collection.indent + 1 || key.trim() !== "row" || value?.trim() !== "") {
      report(entry);
      continue;
    }
    let next = index + 1;
    while (next < entries.length && entries[next].indent > entry.indent) next++;
    rows.push(parseRepeatRow(entry, entries.slice(index + 1, next), support, report, acceptsCandidateRows));
    index = next - 1;
  }
  return { rows, explicitEmpty: false, location: collection.location };
}

function parseRepeatRow(
  entry: PreviewScenarioParsedBullet,
  fields: PreviewScenarioParsedBullet[],
  support: PreviewScenarioSectionSemanticSupport,
  report: (bullet: PreviewScenarioParsedBullet) => void,
  acceptsCandidateRows: boolean
): MarkVSpecSampleRow {
  const rawFields = new Map<string, string>();
  const values = new Map<string, MarkVSpecRepeatSampleValue>();
  const fieldLocations = new Map<string, SourceLocation[]>();
  for (let index = 0; index < fields.length; index++) {
    const field = fields[index];
    let next = index + 1;
    while (next < fields.length && fields[next].indent > field.indent) next++;
    const nested = fields.slice(index + 1, next);
    const [rawKey, rawValue] = support.splitKeyValue(field.text);
    const key = rawKey.trim();
    const text = rawValue?.trim();
    if (field.indent !== entry.indent + 1 || !key || text === undefined || values.has(key)) {
      report(field);
    } else if (acceptsCandidateRows && (text === "[]" || (text === "" && nested.length > 0))) {
      if (text === "[]" && nested.length > 0) report(nested[0]);
      values.set(key, text === "[]"
        ? { rows: [], explicitEmpty: true, location: field.location }
        : parseRepeatRows(field, nested, support, report, false));
      fieldLocations.set(key, [field.location]);
    } else {
      if (nested.length > 0) report(nested[0]);
      rawFields.set(key, text);
      values.set(key, parseRepeatSampleScalar(text));
      fieldLocations.set(key, [field.location]);
    }
    index = next - 1;
  }
  return {
    fields: Object.fromEntries(rawFields),
    values: Object.fromEntries(values),
    fieldLocations: Object.fromEntries(fieldLocations),
    location: entry.location,
    raw: [entry, ...fields].map(field => field.text).join("\n")
  };
}

function applyPreviewScenarioSampleBullet(
  scenario: MarkVSpecPreviewScenario,
  bullet: PreviewScenarioParsedBullet,
  activeSample: MarkVSpecPreviewScenario["samples"][number] | undefined,
  activeRow: MarkVSpecSampleRow | undefined,
  diagnostics: MarkVSpecDiagnostic[],
  support: PreviewScenarioSectionSemanticSupport
): { sample?: MarkVSpecPreviewScenario["samples"][number]; row?: MarkVSpecSampleRow } {
  const [keyPart, valuePart] = support.splitKeyValue(bullet.text);
  const key = keyPart.trim();
  const value = valuePart?.trim();

  if (bullet.indent === 1) {
    const sampleTargetDefinition = grammarItemForContext("preview-scenario.sample-property", "element id");
    if (!elementIdRegexForSamples.test(key)) {
      reportWarning(
        diagnostics,
        `Preview Scenario ${scenario.name} has malformed sample target: ${bullet.text}. Use E-ElementId, E-ElementId: value, or a repeating L-LayoutId.`,
        bullet.location.line
      );
      return {};
    }
    if (!sampleTargetDefinition?.represented) {
      return {};
    }
    const sample: MarkVSpecPreviewScenario["samples"][number] = {
      elementId: key,
      ...(value !== undefined && value !== "" ? { value } : {}),
      location: bullet.location
    };
    scenario.samples.push(sample);
    return { sample };
  }

  if (bullet.indent === 2 && activeSample) {
    if (key === "rows" && value === "[]") {
      activeSample.rows = {
        rows: [],
        explicitEmpty: true,
        location: bullet.location
      };
      return { sample: activeSample };
    }
    if (key === "rows" && (value === undefined || value === "")) {
      activeSample.rows = {
        rows: [],
        explicitEmpty: false,
        location: bullet.location
      };
      return { sample: activeSample };
    }
  }

  if (bullet.indent === 3 && activeSample?.rows) {
    if (key === "row" && (value === undefined || value === "")) {
      const row: MarkVSpecSampleRow = {
        fields: {},
        fieldLocations: {},
        location: bullet.location,
        raw: bullet.text
      };
      activeSample.rows.rows.push(row);
      activeSample.rows.explicitEmpty = false;
      return { sample: activeSample, row };
    }
  }

  if (bullet.indent > 3 && activeSample && activeRow) {
    if (!grammarItemForContext("preview-scenario.sample-property", "source row key")?.represented) {
      return { sample: activeSample, row: activeRow };
    }
    activeRow.fields[key] = value ?? "";
    addPropertyLocation(activeRow.fieldLocations, key, bullet.location);
    activeRow.raw = `${activeRow.raw}\n${bullet.text}`;
    return { sample: activeSample, row: activeRow };
  }

  reportWarning(
    diagnostics,
    `Preview Scenario ${scenario.name} sample entry must use scalar E-* values or rows with row: field entries.`,
    bullet.location.line
  );
  return { sample: activeSample, row: activeRow };
}
