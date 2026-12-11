#!/usr/bin/env node
// Measures the isotes harness by when it loads, and checks it against budget.json.
// Run from the repo root: node .claude/skills/harness-audit/audit.mjs [--tighten]
// Exit 1 when a tier is over budget or a harness file names a repo path that doesn't exist.
// --tighten lowers each budget to its measured size, so the budget only goes down.
// Why the tiers: a rule without `paths:` frontmatter loads at launch, a scoped one when a
// matching file is read or edited, and memory loads only MEMORY.md's first 200 lines
// (https://code.claude.com/docs/en/memory).
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const root = process.cwd();
const home = os.homedir();
const here = path.dirname(new URL(import.meta.url).pathname);
const budgetFile = path.join(here, "budget.json");
const memoryDir = path.join(home, ".claude/projects", root.replaceAll("/", "-"), "memory");
const tighten = process.argv.includes("--tighten");

const read = (f) => fs.readFileSync(f, "utf8");
const countWords = (text) => text.split(/\s+/).filter(Boolean).length;
const exists = (f) => fs.existsSync(f);
const filesIn = (dir, exts) =>
  !exists(dir)
    ? []
    : fs
        .readdirSync(dir, { recursive: true })
        .filter((f) => exts.some((e) => f.endsWith(e)))
        .map((f) => path.join(dir, f));
const frontmatter = (text) => text.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? "";
const isScoped = (f) => /^paths:/m.test(frontmatter(read(f)));
const rel = (f) => (f.startsWith(root) ? path.relative(root, f) : f.replace(home, "~"));

// --- tiers
const rules = filesIn(path.join(root, ".claude/rules"), [".md"]);
const memoryIndex = path.join(memoryDir, "MEMORY.md");
const tiers = {
  always: [
    path.join(root, "AGENTS.md"),
    path.join(root, "CLAUDE.md"),
    path.join(home, ".claude/CLAUDE.md"),
    ...rules.filter((f) => !isScoped(f)),
  ].filter(exists),
  scoped: rules.filter(isScoped),
  onDemand: [
    ...filesIn(path.join(root, ".claude/skills"), [".md"]),
    ...filesIn(path.join(root, ".claude/principles"), [".md"]),
    ...filesIn(path.join(root, ".claude/agents"), [".md"]),
    ...filesIn(memoryDir, [".md"]).filter((f) => f !== memoryIndex),
  ],
};
const size = {};
for (const [tier, files] of Object.entries(tiers)) {
  size[tier] = files.reduce((n, f) => n + countWords(read(f)), 0);
}
// Only the first 200 lines of the memory index load at launch
if (exists(memoryIndex)) {
  size.always += countWords(read(memoryIndex).split("\n").slice(0, 200).join("\n"));
}
const scripts = [
  ...filesIn(path.join(root, ".claude/skills"), [".sh", ".mjs", ".js"]),
  ...filesIn(path.join(root, ".claude/hooks"), [".sh", ".mjs", ".js"]),
  ...filesIn(path.join(root, "scripts"), [".sh", ".mjs", ".js"]).filter(
    (f) => !f.includes("node_modules") && !f.includes("__tests__"),
  ),
];

let failed = false;
const budget = exists(budgetFile) ? JSON.parse(read(budgetFile)) : null;
console.log("tier       words   budget");
for (const tier of Object.keys(size)) {
  const limit = budget?.[tier];
  const over = limit !== undefined && size[tier] > limit;
  if (over) failed = true;
  console.log(
    `${tier.padEnd(10)} ${String(size[tier]).padStart(6)}   ${limit ?? "none"}${over ? "  OVER" : ""}`,
  );
}
console.log(`scripts    ${String(scripts.length).padStart(6)} files (no context cost)`);

// --- long skills (a skill around 100 lines; split past that)
for (const f of filesIn(path.join(root, ".claude/skills"), ["SKILL.md"])) {
  const lines = read(f).split("\n").length;
  if (lines > 120) console.log(`long ${rel(f)} ${lines} lines`);
}

// --- dead paths: a backticked repo path that doesn't exist
const harness = [...tiers.always, ...tiers.scoped, ...tiers.onDemand].filter(
  (f) => !f.startsWith(memoryDir),
);
const pathPattern = /`((?:src|scripts|drizzle|documentation|\.claude)\/[^`\s]+)`/g;
const skillDirs = fs
  .readdirSync(path.join(root, ".claude/skills"), { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => path.join(root, ".claude/skills", d.name));
// A skill writes its own files as `scripts/x.sh`, so a path may be relative to a skill folder
const found = (p, f) =>
  [root, path.dirname(f), ...skillDirs].some((dir) => exists(path.join(dir, p)));
// UPSTREAM.md is a changelog, so its old paths are history
for (const f of harness.filter((f) => path.basename(f) !== "UPSTREAM.md")) {
  read(f)
    .split("\n")
    .forEach((line, i) => {
      for (const [, raw] of line.matchAll(pathPattern)) {
        if (/[*{}<>$]|\.\.\.|\/[A-Z]\.md$/.test(raw)) continue; // globs and placeholders
        const p = raw.replace(/:\d+(-\d+)?$/, "").replace(/[.,;)]+$/, "");
        if (!found(p, f)) {
          failed = true;
          console.log(`dead ${rel(f)}:${i + 1} ${p}`);
        }
      }
    });
}

// --- the same sentence in two files (12 words or more, outside code blocks)
const seen = new Map();
for (const f of harness) {
  const prose = read(f).replace(/```[\s\S]*?```/g, "");
  for (const s of prose.split(/(?<=[.!?])\s+/)) {
    const key = s.replace(/[\s*_`>|-]+/g, " ").trim().toLowerCase();
    if (countWords(key) < 12) continue;
    if (!seen.has(key)) seen.set(key, new Set());
    seen.get(key).add(rel(f));
  }
}
const pairs = new Map();
for (const files of seen.values()) {
  if (files.size > 1) {
    const key = [...files].sort().join(", ");
    pairs.set(key, (pairs.get(key) ?? 0) + 1);
  }
}
for (const [files, n] of pairs) console.log(`twice ${n} sentence(s) in ${files}`);

// --- budget upkeep
if (!budget || tighten) {
  const next = Object.fromEntries(
    Object.keys(size).map((t) => [t, Math.min(size[t], budget?.[t] ?? Infinity)]),
  );
  fs.writeFileSync(budgetFile, JSON.stringify(next, null, 2) + "\n");
  console.log(budget ? "budget tightened" : "budget written from today's sizes");
}
console.log(failed ? "audit: fail" : "audit ok");
process.exit(failed ? 1 : 0);
