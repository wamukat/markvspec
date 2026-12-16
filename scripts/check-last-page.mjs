import { execFileSync } from "node:child_process";

// Inspect the rendered page, including diagrams and tables with no extractable text.
// Ignore the near-white screen background. Poppler emits binary PGM in gray mode.
const [file, page] = process.argv.slice(2);
const image = execFileSync("pdftoppm", [
  "-f", page, "-l", page, "-singlefile", "-scale-to", "900", "-gray", file
], { timeout: 30000, maxBuffer: 2000000 });
const header = /^P5\s+(\d+)\s+(\d+)\s+255\s/u.exec(image.subarray(0, 64).toString("latin1"));
if (!header || image.length !== header[0].length + Number(header[1]) * Number(header[2])) {
  throw new Error("Cannot inspect final page of " + file);
}
if (!image.subarray(header[0].length).some(pixel => pixel < 180)) {
  throw new Error("Blank final page " + page + " in " + file);
}
