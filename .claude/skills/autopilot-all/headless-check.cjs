#!/usr/bin/env node
// headless-check.cjs <planning-note.md>
// Fails each task whose Verify line names something a headless run can't do.
// Exits 0 with "headless-check ok", or 1 with one line per task.
const fs = require("fs");

const TERMS = [
  ["computer use", /computer use/i],
  ["Device Hub", /device hub/i],
  ["a real device", /real (?:iphone|phone|device)|device pass/i],
  ["a screen reader", /voiceover|talkback|screen reader/i],
  ["Plannotator", /plannotator/i],
];

/** [{ task, text }] for each `- **Verify:**` line, with the number of the `**T{n} — …**` bullet above it. */
function verifyLines(markdown) {
  const out = [];
  let task = null;
  for (const line of markdown.split("\n")) {
    const head = line.match(/^\s*- \[[ x]\] \*\*T(\d+)\b/);
    if (head) task = Number(head[1]);
    const verify = line.match(/^\s*- \*\*Verify:\*\*\s*(.*)$/);
    if (verify && task !== null) out.push({ task, text: verify[1] });
  }
  return out;
}

/** The things in `text` that a headless run can't do, each once. */
const headlessBlocks = (text) =>
  TERMS.filter(([, re]) => re.test(text)).map(([t]) => t);

module.exports = { verifyLines, headlessBlocks };

if (require.main === module) {
  const note = process.argv[2];
  if (!note) {
    console.error("usage: headless-check.cjs <planning-note.md>");
    process.exit(2);
  }
  const lines = verifyLines(fs.readFileSync(note, "utf8")).flatMap((v) =>
    headlessBlocks(v.text).map(
      (t) => `T${v.task}: Verify needs ${t}, which a headless run can't do`,
    ),
  );
  console.log(lines.length ? lines.join("\n") : "headless-check ok");
  process.exit(lines.length ? 1 : 0);
}
