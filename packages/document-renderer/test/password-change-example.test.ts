import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { buildReaderModel } from "@markvspec/core";
import { renderHandoffHtml } from "../src/design/handoff.js";

for (const { suffix, empty, message } of [
  { suffix: "", empty: "Empty string", message: "Choose a different password for the new password field." },
  { suffix: "-ja", empty: "空文字", message: "新しいパスワードには現在と異なる値を入力してください。" }
]) {
  test(`password change retains both empty inputs when only V5 fails (${suffix === "" ? "en" : "ja"})`, () => {
    const entry = `password-change-checks${suffix}.vspec.md`;
    const source = readFileSync(`../../examples/08-contracts/${entry}`, "utf8");
    const reader = buildReaderModel({ entry, sources: new Map([[entry, source]]) });
    assert.ok(reader.ok, JSON.stringify(reader.diagnostics));

    const figure = renderHandoffHtml(reader).match(
      /<figure\b[^>]*>\s*<figcaption\b[^>]*>(?:(?!<\/figcaption>)[\s\S])*?same-password[\s\S]*?<\/figure>/u
    )?.[0];
    assert.ok(figure, "The same-password example has a figure");
    const ids = [...figure.matchAll(/data-mm-id="(E-[^"]+)"/gu)].map(match => match[1]);
    assert.deepEqual(ids.filter(id => /Password/u.test(id)), [
      "E-CurrentPassword", "E-NewPassword", "E-NewPasswordError"
    ]);
    const emptyInputs = [
      ...figure.matchAll(/data-mm-id="(E-[^"]+)" data-mm-field="\d+">[^]*?<span class="field-value"><bdi>([^<]*)<\/bdi>/gu)
    ].map(match => [match[1], match[2]]);
    assert.deepEqual(emptyInputs, [["E-CurrentPassword", empty], ["E-NewPassword", empty]]);
    assert.equal(figure.split(message).length - 1, 1);
    assert.match(figure, /data-mm-id="E-NewPassword"[^]*?<\/div><\/div><section\b[^>]*data-mm-id="L-NewPasswordError"[^>]*data-mm-display-replaced="true"/u);
  });
}
