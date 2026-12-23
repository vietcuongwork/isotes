// node --test .claude/skills/autopilot-all/headless-check.test.cjs
const test = require("node:test");
const assert = require("node:assert");
const { verifyLines, headlessBlocks } = require("./headless-check.cjs");

test("returns each Verify line with the task it sits under", () => {
  const md = [
    "- **Verify:** stray, before any task.",
    "- [ ] **T1 — first. [Live]**",
    "  - **Verify:** run the flow.",
    "- [x] **T2 — second.**",
    "  - **Verify:** the tests are green.",
  ].join("\n");
  assert.deepStrictEqual(verifyLines(md), [
    { task: 1, text: "run the flow." },
    { task: 2, text: "the tests are green." },
  ]);
});

for (const [line, term] of [
  ["use computer use to drag the card", "computer use"],
  ["open Device Hub and look", "Device Hub"],
  ["check it on a real iPhone", "a real device"],
  ["verified by: real-device pass", "a real device"],
  ["turn on VoiceOver and swipe", "a screen reader"],
  ["review the note in Plannotator", "Plannotator"],
]) {
  test(`finds the term in: ${line}`, () =>
    assert.deepStrictEqual(headlessBlocks(line), [term]));
}

test("returns nothing for a line that names none", () =>
  assert.deepStrictEqual(headlessBlocks("run the golden path"), []));
