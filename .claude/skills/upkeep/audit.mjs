#!/usr/bin/env node
// Measures the isotes harness by when it loads, and checks it against budget.json.
// Run from the repo root: node .claude/skills/upkeep/audit.mjs [--tighten] [--app-lines]
// Exit 1 when a tier is over budget, a harness file names a repo path that doesn't exist,
// the rules folder and CLAUDE.md's table differ, or isotes-core.md names code src no longer has.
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
    path.join(root, "CLAUDE.md"),
    path.join(root, ".claude/harness.md"),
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
// --- lines in shared files that name this app or its stack. own.json lists the files that belong
// to this repo; every other file under .claude is shared with other repos
const claudeDir = path.join(root, ".claude");
const own = JSON.parse(read(path.join(claudeDir, "own.json")));
const appWord = new RegExp(`(?<!\\w)(${own.words.map((w) => (/\w$/.test(w) ? `${w}s?(?!\\w)` : w)).join("|")})`, "i");
const isOwn = (f) => own.files.some((o) => (o.endsWith("/") ? f.startsWith(o) : f === o));
const appLines = fs
  .readdirSync(claudeDir, { recursive: true, withFileTypes: true })
  .filter((d) => d.isFile() && !/\.DS_Store$|\.pyc$/.test(d.name))
  .map((d) => path.relative(claudeDir, path.join(d.parentPath, d.name)))
  .filter((f) => !isOwn(f))
  .map((f) => [f, read(path.join(claudeDir, f)).split("\n").filter((l) => appWord.test(l)).length])
  .filter(([, n]) => n > 0);
size.appLines = appLines.reduce((sum, [, n]) => sum + n, 0);
if (process.argv.includes("--app-lines")) {
  for (const [f, n] of appLines.sort((a, b) => b[1] - a[1])) console.log(`app  ${n} line(s) in .claude/${f}`);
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

// --- long skills (about 100 lines; the word limit catches lines that are whole paragraphs)
for (const f of filesIn(path.join(root, ".claude/skills"), ["SKILL.md"])) {
  const lines = read(f).split("\n").length;
  const words = countWords(read(f));
  if (lines > 120 || words > 1500) console.log(`long ${rel(f)} ${lines} lines, ${words} words`);
}

// --- the rules folder holds exactly the files in CLAUDE.md's "Rules folder" table
const section = read(path.join(root, "CLAUDE.md")).split(/^## /m).find((s) => s.startsWith("Rules folder"));
const listed = [...(section ?? "").matchAll(/^\| `([\w-]+)` \|/gm)].map(([, n]) => `isotes-${n}.md`);
const present = rules.map((f) => path.basename(f));
for (const f of present.filter((f) => !listed.includes(f))) {
  failed = true;
  console.log(`rule .claude/rules/${f} has no row in CLAUDE.md "Rules folder"`);
}
for (const f of listed.filter((f) => !present.includes(f))) {
  failed = true;
  console.log(`rule CLAUDE.md "Rules folder" lists ${f}, which doesn't exist`);
}

// --- the folder map lists every folder in src, and no folder that's gone
const mapFile = path.join(root, "documentation/structure.md");
const SHARED = /^(components|hooks|helpers|screens|validation)$/;
const srcFolders = (dir) =>
  fs
    .readdirSync(path.join(root, dir), { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .flatMap((d) => {
      const p = `${dir}/${d.name}`;
      // a route folder and sheet-keyboard are each one entry
      if (p === "src/app" || p.endsWith("/sheet-keyboard")) return [p];
      const own = d.name === "__tests__" || (SHARED.test(d.name) && dir !== "src") ? [] : [p];
      return own.length ? [...own, ...srcFolders(p)] : [];
    });
if (exists(mapFile)) {
  const mapped = [...read(mapFile).matchAll(/^\s*- `(src\/[^`]+?)\/?`/gm)].map(([, p]) => p);
  const actual = srcFolders("src").filter((p) => p !== "src/features");
  for (const p of actual.filter((p) => !mapped.includes(p))) {
    failed = true;
    console.log(`map  documentation/structure.md is missing ${p}/`);
  }
  for (const p of mapped.filter((p) => !actual.includes(p))) {
    failed = true;
    console.log(`map  documentation/structure.md lists ${p}/, which doesn't exist`);
  }
}

// --- names in isotes-core.md's "Use" column still exist in src, tests aside
const coreFile = path.join(root, ".claude/rules/isotes-core.md");
const code = filesIn(path.join(root, "src"), [".ts", ".tsx", ".js"])
  .filter((f) => !f.includes("__tests__"))
  .map(read)
  .join("\n");
for (const row of exists(coreFile) ? read(coreFile).split("\n").filter((l) => l.startsWith("|")) : []) {
  for (const [, name] of (row.split("|")[2] ?? "").matchAll(/`(\w*[a-z][A-Z]\w*)`/g)) {
    if (!new RegExp(`\\b${name}\\b`).test(code)) {
      failed = true;
      console.log(`stale isotes-core.md names ${name}, which src no longer has`);
    }
  }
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
