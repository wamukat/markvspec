import { receiptDom } from "./receipt-dom.js";

// Copy fidelity, not semantic equivalence. Any rewrite needs human or independent
// technical adjudication, including a possible harmless synonym.
export function changedDescriptions(source: string, html: string): string[] {
  const $ = receiptDom(html);
  const normalize = (s: string) => s.replace(/\s+/g, " ").trim();
  const changes: string[] = [];
  // Only the four English fixtures: paragraphs and case descriptions in Actions.
  const section = source.split(/^## Actions\s*$/m)[1]?.split(/^## /m)[0];
  if (!section) throw Error("Missing Actions section");
  for (const block of section.split(/^### /m).slice(1)) {
    const [heading, ...lines] = block.split(/\r?\n/);
    const action = heading.split(" ")[0];
    const expected = lines.map(line => {
      const description = line.match(/^\s*- description: (.*)$/);
      return description ? description[1] : /^[^\s#-]/.test(line) ? line : "";
    });
    const observed = $("main > h3").filter((_, h) => $(h).text().startsWith(action + " "))
      .nextUntil("h2,h3").filter("table").find("tbody tr").toArray()
      .filter(row => $(row).children().first().text() === "Description")
      .map(row => $(row).children().eq(1).text());
    if (normalize(expected.join(" ")) !== normalize(observed.join(" "))) changes.push(action);
  }
  return changes;
}
