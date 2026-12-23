#!/usr/bin/env node
// Keeps the vault's Flow_ notes in step with the code. Run from the repo root.
//   flow-check.mjs          exit 1 when a note names a file that no longer exists
//   flow-check.mjs <base>   also list the notes that name a file changed since <base>
// A file that exists only on another local branch is reported, but doesn't fail.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).split("\n").filter(Boolean);
// the vault folder is the obsidian server's last argument in .mcp.json
const vault = JSON.parse(fs.readFileSync(".mcp.json", "utf8")).mcpServers.obsidian.args.at(-1);
const branches = git("branch", "--format=%(refname:short)");
const branchWith = (file) =>
  branches.find((b) => git("ls-tree", "--name-only", b, "--", file.replace(/\/$/, "")).length > 0);

const base = process.argv[2];
const changed = base
  ? [...git("diff", "--name-only", base), ...git("ls-files", "--others", "--exclude-standard")]
  : [];
let failed = false;
for (const note of fs.readdirSync(vault).filter((f) => /^Flow_.*\.md$/.test(f))) {
  const text = fs.readFileSync(path.join(vault, note), "utf8");
  const named = [...text.matchAll(/`(src\/[^`\s*{}<>]+)`/g)].map(([, p]) => p.replace(/:[\d,-]+$/, ""));
  const files = [...new Set(named)];
  for (const f of files.filter((f) => !fs.existsSync(f))) {
    const branch = branchWith(f);
    if (!branch) failed = true;
    console.log(branch ? `later ${note} ${f} is only on ${branch}` : `gone  ${note} ${f}`);
  }
  // a folder matches every file inside it
  const touched = changed.filter((c) => files.some((f) => c === f || (f.endsWith("/") && c.startsWith(f))));
  if (touched.length) console.log(`reread ${note}: ${touched.join(", ")}`);
}
console.log(failed ? "flow-check: fail" : "flow-check ok");
process.exit(failed ? 1 : 0);
