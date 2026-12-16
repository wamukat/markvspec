// Run from the repository root. Refuse to overwrite an existing trial.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const target = process.argv[2];
if (!target) throw Error("Pass a new directory for this trial");
mkdirSync(target);
const read = name => readFileSync(`examples/05-reuse/${name}.vspec.md`, "utf8");
for (const version of ["before", "after"]) {
  const dir = join(target, version);
  mkdirSync(dir);
  const save = (name, source) => writeFileSync(join(dir, name + ".vspec.md"), source);
  const after = version === "after";
  const template = read("template-shell");
  const partial = read("profile-summary.partial");
  save("template-shell", after ? template.replace("label: Home", "label: Overview") : template);
  save("profile-summary.partial", after ? partial.replace("could not be loaded.", "is unavailable.") : partial);
  for (const name of ["ALPHA", "BETA"]) {
    const changed = after && name === "ALPHA";
    const ids = Array.from({length: 60}, (_, i) => "E-Field" + (i + 1))
      .filter(id => !changed || id !== "E-Field37");
    const fields = ids.map(id => {
      const label = changed && id === "E-Field18" ? "Revised" : "Value";
      return `### ${id} Text\n\n- text: ${label} ${id.slice(7)}\n`;
    });
    const source = read("profile-page-with-template")
      .replaceAll("SCR-PROFILE-HOME", "SCR-" + name)
      .replace("route: /members", "route: /" + name.toLowerCase() + "/members")
      .replace("- E-ProfileTitle", "- L-Details\n- E-ProfileTitle")
      .replace("## Elements", [
        "### L3:L-Details Details", "", "- stack",
        "- visible when: " + (changed ? "fetching" : "idle"),
        "", "#### Items", "", "- E-Indicator", "",
        "## Elements", "", "### E-Indicator Text", "", "- text: Detail flag", "",
        ...fields, ""
      ].join("\n"))
      .replace("- E-MemberIdText", ["- E-MemberIdText", ...ids.map(id => "- " + id)].join("\n"));
    save(name.toLowerCase(), source);
  }
}
