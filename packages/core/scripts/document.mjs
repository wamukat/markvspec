// Resolved relative to yaml/browser/dist by build-front-matter.mjs.
// Composer creates empty documents, then populates their contents. Keep
// yaml's schemas, conversion and alias limit, with no custom tags or reviver.
import { SCALAR } from "./nodes/identity.js";
import { toJS } from "./nodes/toJS.js";
import { schema as core } from "./schema/core/schema.js";
import { schema as legacy } from "./schema/yaml-1.1/schema.js";
import { coreKnownTags } from "./schema/tags.js";
import { string } from "./schema/common/string.js";

export class Document {
  errors = [];
  warnings = [];
  contents = null;
  comment = null;
  commentBefore = null;

  constructor(_, options) {
    this.directives = options._directives.atDocument();
    this.options = { strict: true, logLevel: "warn", version: "1.2", ...options };
    const yaml11 = this.directives.yaml.explicit && this.directives.yaml.version === "1.1";
    // Tag resolution may append known tags. Never share this array across parses.
    this.schema = {
      tags: (yaml11 ? legacy : core).slice(),
      knownTags: yaml11 ? {} : coreKnownTags,
      [SCALAR]: string
    };
  }

  toJS() {
    return toJS(this.contents, "", { anchors: new Map(), doc: this, keep: true, maxAliasCount: 100 });
  }
}
