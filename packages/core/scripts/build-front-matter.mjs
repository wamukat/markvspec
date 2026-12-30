// yaml's ESM entry exports mutable Document and Node classes. Tree shaking
// alone cannot drop their editing APIs. Build a private, read-only adapter for
// the one browser consumer. Never modify node_modules or the Node entry.
import { build } from "esbuild";
import { readFileSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { toMatters } from "micromark-extension-frontmatter";

const root = dirname(fileURLToPath(import.meta.resolve("yaml/package.json")));
const dist = join(root, "browser/dist");
if (JSON.parse(readFileSync(join(root, "package.json"), "utf8")).version !== "2.8.4") {
  throw new Error("Review the read-only browser adapter before upgrading yaml.");
}

// The adapter is private to parseYamlFrontMatter, whose only options are
// uniqueKeys: false and a LineCounter. No CST, compatibility or custom schema.
const fixed = new Map([
  ["ctx.options.keepSourceTokens", "false"],
  ["ctx.options.stringKeys", "false"],
  ["ctx.options.strict", "true"],
  ["ctx.schema.compat", "null"]
]);

// The read-only adapter only stringifies YAML collections used as mapping keys.
// These use yaml's default stringify options with flow collections forced on.
const flowKeyOptions = new Map([
  ["ctx.inFlow", "true"],
  ["ctx.doc.directives", "true"],
  ["ctx.options.doubleQuotedAsJSON", "false"],
  ["ctx.options.doubleQuotedMinMultiLineLength", "40"],
  ["ctx.options.singleQuote", "null"],
  ["ctx.options.trailingComma", "false"],
  ["ctx.options.lineWidth", "80"],
  ["ctx.options.minContentWidth", "20"]
]);

const flowKeyBindings = new Map([
  ["inFlow", "true"],
  ["simpleKeys", "false"],
  ["indentSeq", "true"],
  ["singleQuote", "null"],
  ["defaultKeyType", "null"],
  ["defaultStringType", '"PLAIN"'],
  ["compat", "null"]
]);

const omit = {
  "nodes/Node.js": ["clone", "toJS"],
  "nodes/Collection.js": ["clone", "addIn", "deleteIn", "getIn", "hasIn", "setIn"],
  "nodes/Pair.js": ["clone"],
  "nodes/YAMLMap.js": ["from", "add", "delete", "get", "has", "set"],
  "nodes/YAMLSeq.js": ["from", "add", "delete", "get", "has", "set"],
  "schema/yaml-1.1/set.js": ["from", "add", "get", "set"],
  "schema/yaml-1.1/omap.js": ["from"],
  "doc/directives.js": ["clone", "toString"],
  "compose/composer.js": ["streamInfo"],
  "parse/lexer.js": ["setNext"]
};

// Remove declarations structurally. In particular, retain node.toString:
// toJS uses it to turn collection-valued mapping keys into JS property names.
function readOnlySource(file, source) {
  const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
  const edits = [];
  const remove = node => { edits.push([node.getStart(), node.end]); };
  function walk(node) {
    if (ts.isMethodDeclaration(node) && omit[file]?.includes(node.name.getText())) return remove(node);
    if (ts.isPropertyAssignment(node) && node.name.getText() === "createNode") {
      edits.push([node.getStart(), source[node.end] === "," ? node.end + 1 : node.end]);
      return;
    }
    // Ordered maps bind the mutable YAMLMap methods in their constructor.
    if (file.endsWith("/omap.js") && ts.isExpressionStatement(node) &&
        node.parent.parent && ts.isConstructorDeclaration(node.parent.parent) && node.getText().includes("YAMLMap.prototype.")) return remove(node);
    // Allow esbuild to discard the schema registry (the adapter selects
    // core or 1.1 directly). Keep the known-tag registry unchanged.
    if ((file === "schema/tags.js" && ts.isNewExpression(node) && node.expression.getText() === "Map") ||
        (file === "schema/json/schema.js" && ts.isCallExpression(node) && node.expression.getText() === "[map, seq].concat")) {
      edits.push([node.getStart(), node.getStart(), "/* @__PURE__ */ "]);
      return;
    }
    if (file === "parse/cst.js" && ts.isExportDeclaration(node) && node.moduleSpecifier) return remove(node);
    if (file.startsWith("compose/") && ts.isPropertyAccessExpression(node) && fixed.has(node.getText())) {
      edits.push([node.getStart(), node.end, fixed.get(node.getText())]);
      return;
    }
    if (file === "stringify/stringify.js" && ts.isFunctionDeclaration(node) && node.name?.text === "createStringifyContext") {
      // stringifyKey passes no option overrides; the adapter schema has no stringify defaults.
      edits.push([node.getStart(), node.end, `function createStringifyContext(doc) {
        return {
          doc,
          indent: "",
          indentStep: "  ",
          flowCollectionPadding: " ",
          options: {
            commentString: stringifyComment,
            defaultKeyType: null,
            defaultStringType: "PLAIN",
            falseStr: "false",
            indentSeq: true,
            lineWidth: 80,
            minContentWidth: 20,
            nullStr: "null",
            simpleKeys: false,
            singleQuote: null,
            trueStr: "true",
            verifyAliasOrder: true
          }
        };
      }`]);
      return;
    }
    if (file.startsWith("stringify/") && ts.isPropertyAccessExpression(node) && flowKeyOptions.has(node.getText())) {
      edits.push([node.getStart(), node.end, flowKeyOptions.get(node.getText())]);
      return;
    }
    if (file.startsWith("stringify/") && ts.isVariableDeclaration(node) && ts.isObjectBindingPattern(node.name)) {
      // Keep the other bindings from upstream's context destructuring.
      const constants = [];
      function keepBinding(binding) {
        const name = binding.name.getText();
        if (flowKeyBindings.has(name)) {
          constants.push(`${name} = ${flowKeyBindings.get(name)}`);
          return [];
        }
        if (ts.isObjectBindingPattern(binding.name)) {
          const fields = binding.name.elements.flatMap(keepBinding);
          return [`${binding.propertyName.getText()}: { ${fields.join(", ")} }`];
        }
        return [binding.getText()];
      }
      const bindings = node.name.elements.flatMap(keepBinding);
      if (constants.length) {
        if (bindings.length) constants.unshift(`{ ${bindings.join(", ")} } = ${node.initializer.getText()}`);
        edits.push([node.name.getStart(), node.end, constants.join(", ")]);
        return;
      }
    }
    if (file === "parse/lexer.js") {
      // parseDocument creates a new lexer for the complete Front Matter string.
      // There is no next chunk to buffer and resume.
      if (ts.isMethodDeclaration(node) && node.name.getText() === "lex") {
        edits.push([node.getStart(), node.end, `*lex(source) {
          if (source && typeof source !== "string") throw TypeError("source is not a string");
          this.buffer = source || "";
          let next = "stream";
          while (next && this.hasChars(1)) next = yield* this.parseNext(next);
        }`]);
        return;
      }
      if (ts.isExpressionStatement(node) && ts.isBinaryExpression(node.expression) &&
          ["this.atEnd", "this.next"].includes(node.expression.left.getText())) return remove(node);
      if (ts.isPropertyAccessExpression(node) && node.getText() === "this.atEnd") {
        edits.push([node.getStart(), node.end, "true"]);
        return;
      }
      if (ts.isIfStatement(node) && node.expression.getText() === "line === null") return remove(node);
      if (ts.isCallExpression(node) && node.expression.getText() === "this.setNext") {
        edits.push([node.getStart(), node.end, "null"]);
        return;
      }
    }
    if (file === "stringify/foldFlowLines.js" && ts.isBinaryExpression(node) && node.getText() === "mode === FOLD_BLOCK") {
      edits.push([node.getStart(), node.end, "false"]);
      return;
    }
    if (file === "stringify/stringifyString.js" && ts.isTryStatement(node) &&
        node.tryBlock.statements[0]?.getText().startsWith("blockEndNewlines = ")) return remove(node);
    // A block scalar inside a flow key is always quoted. The root key
    // itself is a collection; its children always have non-empty indent.
    if (file === "stringify/stringifyString.js" && ts.isFunctionDeclaration(node) &&
        node.name.text === "blockString") {
      edits.push([node.body.getStart(), node.body.end, "{ return quotedString(value, ctx); }"]);
      return;
    }
    ts.forEachChild(node, walk);
  }
  walk(tree);
  for (const [start, end, replacement = ""] of edits.reverse()) source = source.slice(0, start) + replacement + source.slice(end);
  return source;
}

const license = readFileSync(join(root, "LICENSE"), "utf8");
const markdownLicense = readFileSync(new URL("./license", import.meta.resolve("mdast-util-frontmatter")), "utf8");
await build({
  entryPoints: ["src/front-matter.ts"],
  external: ["micromark-util-character"],
  bundle: true,
  minifySyntax: true,
  // Only private scanner state. These names never cross the adapter boundary.
  mangleProps: /^(?:atIndentedComment|atLineEnd|atNewLine|atScalar|blockMap|blockScalar(?:Indent|Keep)?|blockSequence|continueScalar|documentEnd|flowCollection|flowKey|flowLevel|flowScalar|getLine|hasChars|indentNext|indentValue|lineEndPos|onKeyLine|onNewLine|parse(?:BlockScalar|BlockScalarHeader|BlockStart|Document|FlowCollection|LineStart|Next|PlainScalar|QuotedScalar|Stream)|push(?:Count|Indicators|Newline|Spaces|Tag|ToIndex|Until)|setNext|sourceToken|startBlockValue)$/,
  platform: "browser",
  format: "esm",
  outfile: "dist/front-matter.browser.js",
  banner: { js: `/*! yaml 2.8.4\n${license}
mdast-util-frontmatter, micromark-extension-frontmatter
${markdownLicense} */` },
  plugins: [{
    name: "front-matter",
    setup(b) {
      b.onLoad({ filter: /yaml[\\/]browser[\\/]index\.js$/ }, () => ({
        resolveDir: dist,
        contents: `export { parseDocument } from "./public-api.js";
          export { LineCounter } from "./parse/line-counter.js";
          export { isMap, isScalar } from "./nodes/identity.js";`
      }));
      // Only the normalized YAML preset is used. Keep the actual tokenizer
      // and AST extension, including their fallback for unclosed fences.
      b.onLoad({ filter: /micromark-extension-frontmatter[\\/]lib[\\/]to-matters\.js$/ }, () => ({
        contents: `export const toMatters = () => ${JSON.stringify(toMatters("yaml"))};`
      }));
      b.onLoad({ filter: /\.js$/ }, ({ path }) => {
        const file = relative(dist, path).split(sep).join("/");
        if (file === "compose/util-map-includes.js") {
          // uniqueKeys: false, including when parsing nested flow mappings.
          return { contents: "export function mapIncludes() { return false; }" };
        }
        if (file === "doc/Document.js" || file === "visit.js") {
          return { contents: readFileSync(new URL(file === "visit.js" ? "visit.mjs" : "document.mjs", import.meta.url), "utf8"), resolveDir: dist };
        }
        if (file in omit || file.startsWith("compose/") || file.startsWith("stringify/") || file.startsWith("schema/") || file === "parse/cst.js") {
          return { contents: readOnlySource(file, readFileSync(path, "utf8")) };
        }
      });
    }
  }]
});
