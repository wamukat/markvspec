import {
  renderFieldValidationReferences,
  validationAnchorLink,
  validationCandidateAnchor,
  validationDefinitionAnchor,
  validationRunBadge,
  type FieldValidationTrace
} from "../field-validation-trace.js";
import { renderDocumentBusinessRuleTraces, ruleTraceAnchor } from "../business-rule-trace.js";
import { escapeHtml } from "../index.js";
import {
  businessRuleMessages,
  validationDomainFor,
  validationErrorCodes,
  validationHasRuleProperty,
  validationMessages,
  validationRuleChildProperty,
  validationRulePropertyValues as validationDomainRulePropertyValues,
  validationRuleTargets as validationDomainRuleTargets,
  validationTargets as validationDomainTargets
} from "@markvspec/core";
import type { MarkVSpecParseResult, MessageKey } from "@markvspec/core";
import { mixedValidationDetails, renderRuleResults } from "../index.js";
import { rawStringProperty, rowspanPrefixCells, text } from "./design-document-renderer.js";
import type { TableCell } from "./design-document-renderer.js";
import { trimNoteLines } from "./markdown-renderer.js";

type ParsedMarkVSpec = MarkVSpecParseResult;
type ParsedValidation = ParsedMarkVSpec["validations"][number];
type ParsedValidationRule = ParsedValidation["rules"][number];
type ParsedBusinessRule = ParsedMarkVSpec["rules"][number];
type ParsedErrorCode = ParsedMarkVSpec["errorCodes"][number];

export interface ValidationRuleSpecRenderingSupport {
  businessRulesAnchor(): string;
  errorCodesAnchor(): string;
  label(result: ParsedMarkVSpec, key: MessageKey): string;
  markerIdHeader(result: ParsedMarkVSpec): string;
  referenceForDetailId(result: ParsedMarkVSpec, id: string): string;
  referenceForId(result: ParsedMarkVSpec, id: string, role?: string): string;
  renderDetailParamSource(result: ParsedMarkVSpec, source: string): string;
  renderEntityNotes(result: ParsedMarkVSpec, lines: string[] | undefined): string;
  renderEntityOverview(result: ParsedMarkVSpec, lines: string[] | undefined): string;
  renderLocalizedTable(result: ParsedMarkVSpec, headers: string[], rows: Array<Array<string | undefined>>): string;
  renderLocalizedTableWithCells(result: ParsedMarkVSpec, headers: string[], rows: TableCell[][]): string;
  renderMarkdownSectionContent(result: ParsedMarkVSpec, lines: string[]): string;
  renderParamSource(result: ParsedMarkVSpec, source: string): string;
  renderSectionNotes(result: ParsedMarkVSpec, sectionProse: ParsedMarkVSpec["sectionProse"]): string;
  renderSectionOverview(result: ParsedMarkVSpec, sectionProse: ParsedMarkVSpec["sectionProse"]): string;
  sectionProseForKind(result: ParsedMarkVSpec, kind: string): ParsedMarkVSpec["sectionProse"];
  validationRulesAnchor(): string;
}

export function createValidationRuleSpecRenderer(support: ValidationRuleSpecRenderingSupport) {
  const renderValidationRulesSpec = (result: ParsedMarkVSpec, markdownResult: ParsedMarkVSpec, trace: FieldValidationTrace, pdf = false): string => {
    const sectionProse = support.sectionProseForKind(result, "Validations");
    const validationSectionProse = [
      ...sectionProse,
      ...support.sectionProseForKind(result, "FieldValidations"),
      ...support.sectionProseForKind(result, "CrossFieldValidations")
    ];
    const groups: Array<{
      key: "fieldValidations" | "crossFieldValidations";
      rules: ParsedMarkVSpec["validations"];
    }> = [
      { key: "fieldValidations", rules: [] },
      { key: "crossFieldValidations", rules: [] }
    ];

    for (const validation of result.validations) {
      const domain = validationDomainFor(validation);
      const groupIndex = domain.scope() === "cross-field" ? 1 : 0;
      groups[groupIndex]?.rules.push(validation);
    }
    const content = groups
      .map((group) => group.rules.length > 0
        ? renderValidationRuleGroup(result, support.label(result, group.key), group.key === "crossFieldValidations" ? "cross-field" : "field", group.rules, markdownResult, trace, pdf)
        : "")
      .filter(Boolean)
      .join("");

    return `<section class="doc-section">
    <h2 id="${support.validationRulesAnchor()}">${support.label(result, "validationRules")}</h2>
    ${support.renderSectionOverview(markdownResult, validationSectionProse)}
    ${content || `<p class="spec-empty">${support.label(result, "none")}</p>`}
    ${support.renderSectionNotes(markdownResult, validationSectionProse)}
  </section>`;
  };

  const renderValidationDefinition = (result: ParsedMarkVSpec, validation: ParsedValidation, trace: FieldValidationTrace): string => {
    const reference = support.referenceForDetailId(result, validation.id);
    if (!trace.byValidation.has(validation)) return reference;
    return `<span class="validation-definition" id="${escapeHtml(validationDefinitionAnchor(result, validation))}">${reference}</span>`;
  };

  const renderValidationTarget = (result: ParsedMarkVSpec, validation: ParsedValidation, trace: FieldValidationTrace): string =>
    renderValidationValues(result, validationDomainTargets(validation)) +
    renderFieldValidationReferences(trace.byValidation.get(validation), key => support.label(result, key), ({ action, step, reference }, name) =>
      validationAnchorLink(validationCandidateAnchor(result, action, step, reference.line), name));

  const renderValidationCheck = (result: ParsedMarkVSpec, validation: ParsedValidation, check: string): string =>
    validationRunBadge(validation, key => support.label(result, key)) + " " + check;

  const renderValidationRuleGroup = (
    result: ParsedMarkVSpec,
    heading: string,
    scope: "field" | "cross-field",
    validations: ParsedMarkVSpec["validations"],
    markdownResult: ParsedMarkVSpec,
    trace: FieldValidationTrace,
    pdf: boolean
  ): string => {
    const showOverview = validations.some((validation) => (validation.overview?.length ?? 0) > 0);
    const showNotes = validations.some((validation) => (validation.notes?.length ?? 0) > 0);
    const headers = scope === "field"
      ? [
        support.markerIdHeader(result),
        ...(showOverview ? [support.label(result, "overview")] : []),
        support.label(result, "target"),
        support.label(result, "rule"),
        support.label(result, "when"),
        support.label(result, "message"),
        support.label(result, "errorCode"),
        ...(showNotes ? [support.label(result, "notes")] : [])
      ]
      : [
        support.markerIdHeader(result),
        ...(showOverview ? [support.label(result, "overview")] : []),
        support.label(result, "target"),
        support.label(result, "inputs"),
        support.label(result, "check"),
        support.label(result, "when"),
        support.label(result, "message"),
        support.label(result, "errorCode"),
        ...(showNotes ? [support.label(result, "notes")] : [])
      ];
    const rows = validations.flatMap(validation => {
      const mixed = mixedValidationDetails(validation, pdf);
      if (!mixed) {
        const renderRows = scope === "field" ? renderFieldValidationRows : renderCrossFieldValidationRows;
        return renderRows(result, [validation], showOverview, showNotes, markdownResult, trace);
      }

      const common = [
        renderValidationProperty(result, validation, "check"),
        renderValidationProperty(result, validation, "when"),
        renderValidationValues(result, mixed.commonMessages),
        renderValidationValues(result, validationErrorCodes(validation))
      ];
      // A contract-level message belongs to the validation, not to its first rule.
      const entries = [
        ...(common.some(Boolean) ? [common] : []),
        ...validation.rules.map(rule => {
          const children = rule.targets.map(validationRuleChildProperty);
          const codes = children.flatMap(p => p?.key === "error code" ? [p.value] : []);
          return [
            renderValidationRuleEntry(result, validation, rule),
            renderValidationValues(result, children.flatMap(p => p?.key === "when" ? [p.value] : [])),
            renderValidationValues(result, mixed.ruleMessages.get(rule) ?? []),
            pdf ? codes.map(text).join("<br>") : renderValidationValues(result, codes)
          ];
        })
      ];
      return entries.map((entry, index) => [
        ...rowspanPrefixCells(index === 0 ? entries.length : 0, [
          renderValidationDefinition(result, validation, trace),
          ...(showOverview ? [support.renderEntityOverview(markdownResult, validation.overview)] : []),
          renderValidationTarget(result, validation, trace),
          ...(scope === "cross-field" ? [renderValidationProperty(result, validation, "input") || renderValidationProperty(result, validation, "inputs")] : [])
        ]),
        index === 0 ? renderValidationCheck(result, validation, entry[0]) : entry[0],
        ...entry.slice(1),
        ...rowspanPrefixCells(index === 0 ? entries.length : 0, [
          ...(showNotes ? [support.renderEntityNotes(markdownResult, validation.notes)] : [])
        ])
      ]);
    });
    return [
      `<h3>${heading}</h3>`,
      support.renderLocalizedTableWithCells(result, headers, rows)
    ].join("");
  };

  const renderFieldValidationRows = (
    result: ParsedMarkVSpec,
    validations: ParsedMarkVSpec["validations"],
    showOverview: boolean,
    showNotes: boolean,
    markdownResult: ParsedMarkVSpec,
    trace: FieldValidationTrace
  ): TableCell[][] => {
    return validations.flatMap((validation) => {
      const rules = validation.rules.length > 0 ? validation.rules : [undefined];
      const hasRuleMessages = validationHasRuleProperty(validation, "message");
      const hasRuleErrorCodes = validationHasRuleProperty(validation, "error code");
      const messageValues = hasRuleMessages ? undefined : validationMessages(validation);
      const errorCodeValues = hasRuleErrorCodes ? undefined : validationErrorCodes(validation);

      return rules.map((rule, index) => {
        const check = rule ? renderValidationRuleEntry(result, validation, rule) : renderValidationProperty(result, validation, "check") || text("-");
        return [
          ...rowspanPrefixCells(index === 0 ? rules.length : 0, [
            renderValidationDefinition(result, validation, trace),
            ...(showOverview ? [support.renderEntityOverview(markdownResult, validation.overview)] : []),
            renderValidationTarget(result, validation, trace)
          ]),
          index === 0 ? renderValidationCheck(result, validation, check) : check,
          renderValidationRuleProperty(result, rule, validation, "when", index),
          renderValidationRuleProperty(result, rule, validation, "message", index, messageValues, !hasRuleMessages),
          renderValidationRuleProperty(result, rule, validation, "error code", index, errorCodeValues, !hasRuleErrorCodes),
          ...rowspanPrefixCells(index === 0 ? rules.length : 0, [
            ...(showNotes ? [support.renderEntityNotes(markdownResult, validation.notes)] : [])
          ])
        ];
      });
    });
  };

  const renderCrossFieldValidationRows = (
    result: ParsedMarkVSpec,
    validations: ParsedMarkVSpec["validations"],
    showOverview: boolean,
    showNotes: boolean,
    markdownResult: ParsedMarkVSpec,
    trace: FieldValidationTrace
  ): TableCell[][] => {
    return validations.map((validation) => [
      renderValidationDefinition(result, validation, trace),
      ...(showOverview ? [support.renderEntityOverview(markdownResult, validation.overview)] : []),
      renderValidationTarget(result, validation, trace),
      renderValidationProperty(result, validation, "input") || renderValidationProperty(result, validation, "inputs"),
      renderValidationCheck(result, validation, renderValidationProperty(result, validation, "check") || renderValidationRules(result, validation)),
      renderValidationProperty(result, validation, "when"),
      renderValidationProperty(result, validation, "message"),
      renderValidationProperty(result, validation, "error code") || renderValidationProperty(result, validation, "error codes"),
      ...(showNotes ? [support.renderEntityNotes(markdownResult, validation.notes)] : [])
    ]);
  };

  const renderValidationRules = (result: ParsedMarkVSpec, validation: ParsedValidation): string => {
    if (validation.rules.length === 0) {
      return "";
    }
    return `<ul class="spec-list">${validation.rules.map((rule) => {
      const targets = validationDomainRuleTargets(rule).length > 0
        ? `: ${validationDomainRuleTargets(rule).map((target) => support.referenceForId(result, target, "target")).join(", ")}`
        : "";
      return `<li>${text(rule.name)}${targets}</li>`;
    }).join("")}</ul>`;
  };

  const renderValidationRuleEntry = (result: ParsedMarkVSpec, validation: ParsedValidation, rule: ParsedValidationRule): string => {
    const targets = validationDomainRuleTargets(rule);
    const ruleText = targets.length > 0
      ? `${text(rule.name)}: ${targets.map((target) => support.referenceForId(result, target, "target")).join(", ")}`
      : text(rule.name);
    const elementMetadata = renderValidationElementShortcutMetadata(result, validation, rule);
    return elementMetadata ? `${ruleText} <span class="mm-muted">(${elementMetadata})</span>` : ruleText;
  };

  const renderValidationRuleProperty = (
    result: ParsedMarkVSpec,
    rule: ParsedValidationRule | undefined,
    validation: ParsedValidation,
    key: "when" | "message" | "error code",
    index: number,
    fallbackValues?: string[],
    useValidationFallback = true
  ): string => {
    const ruleValues = rule ? validationDomainRulePropertyValues(validation, rule, key) : [];
    if (ruleValues.length > 0) {
      return renderValidationValues(result, ruleValues);
    }

    if (fallbackValues && fallbackValues.length > 0) {
      return renderValidationValues(result, fallbackValues.length === validation.rules.length ? [fallbackValues[index] ?? ""] : fallbackValues);
    }

    if (key === "error code" && useValidationFallback) {
      return renderValidationValues(result, validationErrorCodes(validation));
    }
    return useValidationFallback ? renderValidationProperty(result, validation, key) : "";
  };

  const renderValidationElementShortcutMetadata = (
    result: ParsedMarkVSpec,
    validation: ParsedValidation,
    rule: ParsedValidationRule
  ): string => {
    const normalizedName = rule.name.toLowerCase();
    const targets = validationDomainRuleTargets(rule).map((target) => target.toLowerCase());
    if ((normalizedName !== "length" && normalizedName !== "range") || !targets.includes("element")) {
      return "";
    }

    const targetElement = validationPropertyValues(validation, "target")
      .map((target) => result.elements.find((element) => element.id === target))
      .find((element): element is NonNullable<typeof element> => Boolean(element));
    if (!targetElement) {
      return "";
    }

    const metadataKeys = normalizedName === "length"
      ? [
        { label: "min length", keys: ["min length", "min-length", "minlength"] },
        { label: "max length", keys: ["max length", "max-length", "maxlength"] }
      ]
      : [
        { label: "min", keys: ["min"] },
        { label: "max", keys: ["max"] },
        { label: "step", keys: ["step"] }
      ];
    const rows = metadataKeys.flatMap(({ label: metadataLabel, keys }) => {
      const value = elementInputMetadataValue(targetElement, keys);
      return value ? [`${text(metadataLabel)}: ${support.renderParamSource(result, value)}`] : [];
    });
    return rows.join(", ");
  };

  const elementInputMetadataValue = (element: ParsedMarkVSpec["elements"][number], keys: string[]): string => {
    const normalizedKeys = new Set(keys.map((key) => key.toLowerCase()));
    for (const [propertyKey, property] of Object.entries(element.properties)) {
      if (!normalizedKeys.has(propertyKey.toLowerCase())) {
        continue;
      }
      const propertyValue = rawStringProperty(property);
      if (propertyValue) {
        return propertyValue;
      }
    }
    const inputRule = element.inputRules.find((rule) => normalizedKeys.has(rule.key.toLowerCase()));
    return inputRule?.value ?? "";
  };

  const validationPropertyValues = (validation: ParsedValidation, key: string): string[] => {
    const value = validation.properties[key];
    return Array.isArray(value) ? value : value ? [value] : [];
  };

  const renderValidationProperty = (result: ParsedMarkVSpec, validation: ParsedValidation, key: string): string => {
    const values = validationPropertyValues(validation, key);
    return renderValidationValues(result, values);
  };

  const renderValidationValues = (result: ParsedMarkVSpec, values: string[]): string => {
    const presentValues = values.filter(Boolean);
    if (presentValues.length === 0) {
      return "";
    }

    return presentValues.length === 1
      ? support.renderParamSource(result, presentValues[0] ?? "")
      : `<ul class="spec-list">${presentValues.map((item) => `<li>${support.renderParamSource(result, item)}</li>`).join("")}</ul>`;
  };

  const renderRulesSpec = (result: ParsedMarkVSpec, markdownResult: ParsedMarkVSpec = result, pdf = false): string => {
    const sectionProse = support.sectionProseForKind(result, "BusinessRules");
    const showOverview = result.rules.some((rule) => (rule.overview?.length ?? 0) > 0);
    const showNotes = result.rules.some((rule) => (rule.notes?.length ?? 0) > 0);
    const showMessages = result.rules.some((rule) => businessRuleMessages(rule).length > 0);
    return `<section class="doc-section">
    <h2 id="${support.businessRulesAnchor()}">${support.label(result, "businessRules")}</h2>
    ${support.renderSectionOverview(markdownResult, sectionProse)}
    ${support.renderLocalizedTable(result,
      [
        support.markerIdHeader(result),
        ...(showOverview ? [support.label(result, "overview")] : []),
        support.label(result, "ruleText"),
        ...(showMessages ? [support.label(result, "message")] : []),
        ...(showNotes ? [support.label(result, "notes")] : [])
      ],
      result.rules.map((rule) => [
        `<span id="${escapeHtml(ruleTraceAnchor(rule))}">${support.referenceForDetailId(result, rule.id)}</span>`,
        ...(showOverview ? [support.renderEntityOverview(markdownResult, rule.overview)] : []),
        renderRuleText(markdownResult, rule, pdf),
        ...(showMessages ? [renderBusinessRuleMessages(result, rule)] : []),
        ...(showNotes ? [support.renderEntityNotes(markdownResult, rule.notes)] : [])
      ])
    )}
    ${renderRuleResults(result, key => support.label(result, key))}
    ${renderDocumentBusinessRuleTraces(result, key => support.label(result, key))}
    ${support.renderSectionNotes(markdownResult, sectionProse)}
  </section>`;
  };

  const renderRuleText = (result: ParsedMarkVSpec, rule: ParsedBusinessRule, pdf: boolean): string => {
    // Keep the author's interleaved descriptions and prose together. Messages
    // in the Message column are the effective ones. Keep shadowed message: in the text.
    if (pdf && rule.bodyLines?.length) {
      const plural = businessRulePropertyValues(rule, "messages").some(Boolean);
      // A heading-less list has no message properties. Its keys are prose.
      if (!plural && rule.properties.message === undefined) {
        return support.renderMarkdownSectionContent(result, rule.bodyLines);
      }
      const parts: string[] = [];
      let prose: string[] = [];
      const flush = () => {
        if (prose.length) parts.push(support.renderMarkdownSectionContent(result, prose));
        prose = [];
      };
      let messageKey: string | undefined;
      let contentColumn = Infinity;
      for (const line of rule.bodyLines) {
        // A sibling marker may be indented. Markers at or beyond the parent's
        // content column are children, even when their text starts with "message:".
        const item = line.match(/^( *)(?:[-*+]|\d+[.)])\s+(.+)$/u);
        const root = item && item[1].length < contentColumn;
        if (root) {
          contentColumn = line.length - item[2].length;
          messageKey = item[2].match(/^(messages?)\s*:/u)?.[1];
        }
        if (!messageKey) {
          prose.push(line);
        } else if (plural && messageKey === "message") {
          // Parsed properties have already lost Markdown syntax. Never interpret
          // a shadowed value as HTML, an image or a link.
          flush();
          parts.push(`<div>${text(root ? item[2] : line)}</div>`);
        }
      }
      flush();
      return parts.join("");
    }
    const descriptions = businessRulePropertyValues(rule, "description");
    if (descriptions.length > 0) {
      return support.renderMarkdownSectionContent(result, descriptions.length === 1 ? [descriptions[0] ?? ""] : descriptions.map((description) => `- ${description}`));
    }

    const bodyLines = trimNoteLines(rule.bodyLines ?? []);
    if (bodyLines.length > 0) {
      return support.renderMarkdownSectionContent(result, bodyLines);
    }

    return rule.bullets.length > 0
      ? support.renderMarkdownSectionContent(result, rule.bullets.map((bullet) => `- ${bullet.text}`))
      : "";
  };

  const renderBusinessRuleMessages = (result: ParsedMarkVSpec, rule: ParsedBusinessRule): string => {
    const values = businessRuleMessages(rule);
    if (values.length === 0) {
      return "";
    }
    return values.length === 1
      ? support.renderParamSource(result, values[0] ?? "")
      : `<ul class="spec-list">${values.map((item) => `<li>${support.renderParamSource(result, item)}</li>`).join("")}</ul>`;
  };

  const businessRulePropertyValues = (rule: ParsedBusinessRule, key: string): string[] => {
    const value = rule.properties[key];
    return Array.isArray(value) ? value : value ? [value] : [];
  };

  const renderErrorCodesSpec = (result: ParsedMarkVSpec, markdownResult: ParsedMarkVSpec = result): string => {
    const sectionProse = support.sectionProseForKind(result, "ErrorCodes");
    const showOverview = result.errorCodes.some((errorCode) => (errorCode.overview?.length ?? 0) > 0);
    const showNotes = result.errorCodes.some((errorCode) => (errorCode.notes?.length ?? 0) > 0);
    return `<section class="doc-section">
    <h2 id="${support.errorCodesAnchor()}">${support.label(result, "errorCodes")}</h2>
    ${support.renderSectionOverview(markdownResult, sectionProse)}
    ${support.renderLocalizedTable(result,
      [
        support.markerIdHeader(result),
        support.label(result, "name"),
        ...(showOverview ? [support.label(result, "overview")] : []),
        support.label(result, "businessRule"),
        support.label(result, "target"),
        support.label(result, "message"),
        support.label(result, "display"),
        ...(showNotes ? [support.label(result, "notes")] : [])
      ],
      result.errorCodes.map((errorCode) => [
        support.referenceForDetailId(result, errorCode.id),
        text(errorCode.name),
        ...(showOverview ? [support.renderEntityOverview(markdownResult, errorCode.overview)] : []),
        renderErrorCodeProperty(result, errorCode, "business rule"),
        renderErrorCodeProperty(result, errorCode, "target"),
        renderErrorCodeProperty(result, errorCode, "message"),
        renderErrorCodeProperty(result, errorCode, "display"),
        ...(showNotes ? [support.renderEntityNotes(markdownResult, errorCode.notes)] : [])
      ])
    )}
    ${support.renderSectionNotes(markdownResult, sectionProse)}
  </section>`;
  };

  const renderErrorCodeProperty = (result: ParsedMarkVSpec, errorCode: ParsedErrorCode, key: string): string => {
    const value = errorCode.properties[key];
    const values = Array.isArray(value) ? value : value ? [value] : [];
    if (values.length === 0) {
      return "";
    }

    return values.length === 1
      ? support.renderDetailParamSource(result, values[0] ?? "")
      : `<ul class="spec-list">${values.map((item) => `<li>${support.renderDetailParamSource(result, item)}</li>`).join("")}</ul>`;
  };

  return {
    renderValidationRulesSpec,
    renderRulesSpec,
    renderErrorCodesSpec
  };
}
