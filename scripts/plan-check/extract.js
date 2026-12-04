// Pulls the facts a planning note's code blocks rely on: class names and imports.
// Pure functions, so Jest can test them without a vault note.

/** Every fenced block's body, fences indented under a task bullet included. */
function codeBlocks(markdown) {
  const blocks = [];
  const fence = /^([ \t]*)(```+)[^\n]*\n([\s\S]*?)^\1\2[ \t]*$/gm;
  for (const m of markdown.matchAll(fence)) blocks.push(m[3]);
  return blocks;
}

const CLASS =
  /^!?-?[a-z][a-z0-9-]*(?:-\[[^\]\s]+\])?(?:\/\d+)?$|^[a-z-]+:[a-z0-9[\]#%./-]+$/;

/** Class names from className="…" and from string literals inside className={…} or cn(…). */
function classNames(code) {
  const found = new Set();
  const sources = [
    ...[...code.matchAll(/className="([^"]*)"/g)].map((m) => m[1]),
    ...[...code.matchAll(/(?:className=\{|\bcn\()([^\n]*)/g)].flatMap((m) =>
      [...m[1].matchAll(/["'`]([^"'`]*)["'`]/g)].map((s) => s[1]),
    ),
  ];
  for (const text of sources) {
    for (const word of text.split(/\s+/)) {
      if (CLASS.test(word) && !word.includes("${")) found.add(word);
    }
  }
  return [...found];
}

// Utility prefixes, so prose names like `paid-by-split` or a token name like `ink-100` aren't read as classes.
const UTILITY =
  /^!?-?(?:bg|text|p[xytrbl]?|m[xytrbl]?|gap(?:-[xy])?|space-[xy]|rounded(?:-[trbl]{1,2})?|h|w|size|min-[hw]|max-[hw]|border(?:-[trblxy])?|flex|items|justify|self|content|shadow|top|left|right|bottom|inset(?:-[xy])?|opacity|font|leading|tracking|overflow|aspect|basis|grow|shrink|order)-[a-z0-9[]|^!?-?z-[0-9[]/;

/** Class names a plan writes in prose: an inline `code span` whose every word is a utility class. */
function inlineClassNames(markdown) {
  const prose = markdown.replace(
    /^([ \t]*)(```+)[^\n]*\n[\s\S]*?^\1\2[ \t]*$/gm,
    "",
  );
  const found = new Set();
  for (const [, span] of prose.matchAll(/`([^`\n]+)`/g)) {
    const words = span.trim().split(/\s+/);
    const isClassList = words.every(
      (w) => CLASS.test(w) && UTILITY.test(w.replace(/^[a-z-]+:/, "")),
    );
    if (isClassList) words.forEach((w) => found.add(w));
  }
  return [...found];
}

/** [{ from, names }] for each import; names are the named imports ("default" for a default one). */
function imports(code) {
  const out = [];
  const re = /import\s+(?:type\s+)?([\s\S]*?)\s+from\s+["']([^"']+)["']/g;
  for (const [, what, from] of code.matchAll(re)) {
    const names = [];
    const named = what.match(/\{([\s\S]*)\}/);
    if (named) {
      for (const part of named[1].split(",")) {
        const name = part
          .trim()
          .replace(/^type\s+/, "")
          .split(/\s+as\s+/)[0];
        if (name) names.push(name);
      }
    }
    if (
      /^[A-Za-z_$][\w$]*/.test(what.trim()) &&
      !what.trim().startsWith("{") &&
      !what.includes("*")
    ) {
      names.push("default");
    }
    out.push({ from, names });
  }
  return out;
}

/** "react-native-reanimated/lib/x" → "react-native-reanimated"; "@scope/pkg/x" → "@scope/pkg" */
function packageName(from) {
  const parts = from.split("/");
  return from.startsWith("@") ? parts.slice(0, 2).join("/") : parts[0];
}

/** [{ task, text }] for each `- **Verify:**` line, with the number of the `**T{n} — …**` bullet above it. */
function verifyLines(markdown) {
  const out = [];
  let task = null;
  for (const line of markdown.split("\n")) {
    const head = line.match(/^- \[[ x]\] \*\*T(\d+)\b/);
    if (head) task = Number(head[1]);
    const verify = line.match(/^\s*- \*\*Verify:\*\*\s*(.*)$/);
    if (verify && task !== null) out.push({ task, text: verify[1] });
  }
  return out;
}

// What a headless run can't do. "device pass" counts as the real iPhone.
const AUTOPILOT_TERMS = [
  ["computer use", /computer use/i],
  ["Device Hub", /device hub/i],
  ["real iPhone", /real iphone|device pass/i],
  ["VoiceOver", /voiceover/i],
  ["Plannotator", /plannotator/i],
];

/** The terms in `text` that a headless run can't do, each once. */
function autopilotBlocks(text) {
  return AUTOPILOT_TERMS.filter(([, re]) => re.test(text)).map(([t]) => t);
}

/** src/ paths a task deletes or moves: "Delete `src/…`", "git rm src/…", "git mv src/…". */
function deletedPaths(text) {
  const re = /(?:\b[Dd]elete|\bgit (?:rm|mv))\s+`?(src\/[\w./-]+)/g;
  return [...text.matchAll(re)].map((m) => m[1]);
}

module.exports = {
  codeBlocks,
  classNames,
  inlineClassNames,
  imports,
  packageName,
  verifyLines,
  autopilotBlocks,
  deletedPaths,
};
