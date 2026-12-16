import assert from "node:assert/strict";
import test from "node:test";
import { diagnoseAiDesignInputDocument } from "../src/ai-input-diagnostics.js";

const signals = ["状態", "シナリオ", "API/DB", "権限と例外"];
const examples = [
  {
    language: "ja",
    supplied: ["初期は未取得、取得中は読み込み中", "更新ボタンを押す", "GET /notices", "失敗時は再試行できる"],
    negated: ["読み込み中の状態を設けない", "更新ボタンを押す操作は行わない", "API の GET /notices は呼ばない", "エラー時に再試行は許可しない"],
    undecided: ["状態は読み込み中にするか未定", "更新ボタンを押す操作は要確認", "API は GET /notices の予定だが未決", "エラー時の再試行は検討中"],
    incomplete: ["API: /notices", "API: GET"]
  },
  {
    language: "en",
    supplied: ["Initially idle, then loading", "Press the Refresh button", "GET /notices", "On failure, allow a retry"],
    negated: ["No loading state", "Do not press the Refresh button", "Never call the API GET /notices", "Do not retry on error"],
    undecided: ["Loading state TBD", "Clicking Refresh is undecided", "API GET /notices is pending approval", "Retry on error is not decided"],
    incomplete: ["API: /notices", "API: GET"]
  }
];

// Each input has four independently scored missing-information items. A method
// without a path (and vice versa) is one incomplete API/DB item, not two.
for (const example of examples) {
  for (const format of ["sentence", "bullets"]) {
    test(`recognizes concrete design evidence in ${example.language} ${format}`, () => {
      const check = (parts: string[], missingIndex = -1) => {
        const source = format === "bullets"
          ? parts.map((part) => `- ${part}`).join("\n")
          : parts.join(example.language === "ja" ? "。" : ". ");
        const report = diagnoseAiDesignInputDocument(source);
        const missing = report.axes.flatMap((axis) => axis.missing);
        for (const [index, label] of signals.entries()) {
          assert.equal(missing.includes(label), index === missingIndex, `${label}: ${source}`);
        }
      };
      check(example.supplied);
      for (const index of signals.keys()) {
        check(example.supplied.filter((_, i) => i !== index), index);
        for (const variant of [example.negated, example.undecided]) {
          check(example.supplied.map((value, i) => i === index ? variant[i] : value), index);
        }
      }
      for (const fragment of example.incomplete) {
        check(example.supplied.map((value, i) => i === 2 ? fragment : value), 2);
      }
    });
  }
}

test("finds the operations and results in a compact notice screen brief", () => {
  const report = diagnoseAiDesignInputDocument("匿名のお知らせ一覧画面を英語で設計。desktop、初期は未取得。RefreshボタンでGET /noticesを呼び、読み込み中、成功（お知らせ1件）、失敗のときの表示を独立した部分画面に切り替える。送信エラーと5xxは失敗、200は成功。通信中はボタンを無効にし失敗後は再試行可能。");
  const missing = report.axes.flatMap((axis) => axis.missing);
  for (const label of signals) assert.ok(!missing.includes(label), label);
  assert.ok(missing.includes("非機能要件"));
  assert.equal(report.readinessLevel, "high-risk");
});

test("does not count placeholders, undecided sections or HTTP path words as UI behavior", () => {
  const report = diagnoseAiDesignInputDocument(`## States
- TBD

## Open Questions
### Refresh
- Click Refresh to GET /notices
- On failure, retry

## 決定事項
- 操作：
- GET /status?limit=1
- 5xx は失敗`);
  const missing = report.axes.flatMap((axis) => axis.missing);
  assert.ok(missing.includes("状態"));
  assert.ok(missing.includes("シナリオ"));
  assert.ok(missing.includes("権限と例外"));
  assert.ok(report.axes.some((axis) => axis.evidence.includes("API/DB: GET /status?limit=1")));
});

test("keeps settled clauses and does not treat HTTP path segments as decisions", () => {
  for (const source of [
    "初期は未取得、更新ボタンで GET /notices を実行、失敗時の再試行は未定",
    "Initially idle, Press Refresh to GET /notices, retry on failure is TBD"
  ]) {
    const missing = diagnoseAiDesignInputDocument(source).axes.flatMap((axis) => axis.missing);
    assert.deepEqual(signals.filter((label) => missing.includes(label)), ["権限と例外"]);
  }
  for (const source of ["GET /no-items", "GET /errors/retry", "GET /loading/click"]) {
    const missing = diagnoseAiDesignInputDocument(source).axes.flatMap((axis) => axis.missing);
    assert.deepEqual(signals.filter((label) => missing.includes(label)), ["状態", "シナリオ", "権限と例外"]);
  }
});

test("preserves uncertainty and negation adjacent to an endpoint", () => {
  for (const source of ["GET /noticesは未定", "GET /noticesを呼ばない", "GET /notices?"]) {
    assert.ok(diagnoseAiDesignInputDocument(source).axes.some((axis) => axis.missing.includes("API/DB")), source);
  }
});
