// pnpm plan:check [--autopilot] <planning-note.md>
// Checks the facts a planning note's code blocks rely on before the plan is approved:
//   - every class name Tailwind (with this repo's config and theme) can't build, and every
//     rem-based size (NativeWind's rem is 14 px, so `h-11` is not 44 pt; write `h-[44px]`)
//   - every `@/` import whose file is missing and not named in the plan as a new file,
//     and every named import the file doesn't export
//   - every package import, with its installed version for the "Facts used" list
// With --autopilot, also fails each task whose Verify line names something a headless run
// can't do (computer use, Device Hub, a real iPhone, VoiceOver, Plannotator), and each task
// whose code imports a package that isn't installed.
// Exits 1 when a class, file or export is missing. Why: most review "context" deviations were
// facts a plan's snippet assumed that the installed code would have shown.
const fs = require("fs");
const path = require("path");
const {
  codeBlocks,
  classNames,
  inlineClassNames,
  imports,
  packageName,
  verifyLines,
  autopilotBlocks,
  deletedPaths,
} = require("./extract");

const root = process.cwd(); // pnpm runs scripts from the repo root
const args = process.argv.slice(2);
const autopilot = args.includes("--autopilot");
const note = args.find((a) => a !== "--autopilot");
if (!note) {
  console.error("usage: pnpm plan:check [--autopilot] <planning-note.md>");
  process.exit(2);
}
const markdown = fs.readFileSync(note, "utf8");
const code = codeBlocks(markdown).join("\n");
let failed = false;
const fail = (line) => {
  failed = true;
  console.log(line);
};

async function checkClasses(names) {
  if (!names.length) return;
  const twDir = path.dirname(require.resolve("tailwindcss/package.json"));
  const postcss = require(require.resolve("postcss", { paths: [twDir] }));
  const tailwind = require("tailwindcss");
  const config = require(path.join(root, "tailwind.config.js"));
  const { css } = await postcss([
    tailwind({
      ...config,
      content: [{ raw: names.join(" ") }],
      corePlugins: { preflight: false },
    }),
  ]).process("@tailwind utilities;", { from: undefined });
  for (const name of names) {
    const selector = "." + name.replace(/[[\]().:/%#!,]/g, (c) => "\\" + c);
    const at = css.indexOf(selector + " ");
    if (at === -1)
      fail(
        `class   unknown: ${name} (Tailwind builds nothing for it with this config)`,
      );
    else if (/\d+(\.\d+)?rem/.test(css.slice(at, css.indexOf("}", at)))) {
      fail(
        `class   rem-based: ${name} (NativeWind's rem is 14 px; write the size as [Npx])`,
      );
    }
  }
}

function resolveAlias(from) {
  const base = path.join(root, "src", from.slice(2));
  const tries = [
    "",
    ".ts",
    ".tsx",
    ".js",
    ".jsx",
    "/index.ts",
    "/index.tsx",
    "/index.js",
  ];
  return tries
    .map((ext) => base + ext)
    .find((f) => fs.existsSync(f) && fs.statSync(f).isFile());
}

function checkImports(list) {
  const pkg = require(path.join(root, "package.json"));
  const deps = { ...pkg.dependencies, ...pkg.devDependencies };
  const seen = new Set();
  for (const { from, names } of list) {
    if (from.startsWith("@/")) {
      const file = resolveAlias(from);
      if (!file) {
        const planned =
          markdown.includes(from.slice(2)) &&
          markdown.includes("src/" + from.slice(2));
        if (!planned)
          fail(
            `import  missing: ${from} (no file in src/, and the plan doesn't name it as new)`,
          );
        continue;
      }
      const source = fs.readFileSync(file, "utf8");
      for (const name of names) {
        const exported =
          name === "default"
            ? /export\s+default\b/.test(source)
            : new RegExp(
                `export\\s+(?:declare\\s+)?(?:async\\s+)?(?:function\\*?|const|let|class|type|interface|enum)\\s+${name}\\b` +
                  `|export\\s*\\{[^}]*\\b${name}\\b|module\\.exports\\s*=\\s*\\{[^}]*\\b${name}\\b|exports\\.${name}\\b`,
              ).test(source);
        if (!exported)
          fail(
            `import  not exported: ${name} from ${from} (${path.relative(root, file)})`,
          );
      }
    } else if (!from.startsWith(".") && !from.startsWith("node:")) {
      const name = packageName(from);
      if (seen.has(name)) continue;
      seen.add(name);
      let version = "not installed";
      const manifest = path.join(root, "node_modules", name, "package.json");
      if (fs.existsSync(manifest))
        version = JSON.parse(fs.readFileSync(manifest, "utf8")).version;
      if (!deps[name] && version === "not installed")
        fail(`package missing: ${name}`);
      else
        console.log(
          `package ${name}@${version}: check every API the plan calls against this version's docs`,
        );
    }
  }
}

/** Fails what a headless run can't do, by task number. */
function checkAutopilot() {
  for (const { task, text } of verifyLines(markdown)) {
    for (const term of autopilotBlocks(text))
      fail(`T${task}: Verify needs ${term}, which a headless run can't do`);
  }
  const chunks = markdown.split(/^(?=- \[[ x]\] \*\*T\d+\b)/m);
  for (const chunk of chunks) {
    const task = chunk.match(/^- \[[ x]\] \*\*T(\d+)\b/)?.[1];
    if (!task) continue;
    const names = new Set();
    for (const { from } of imports(codeBlocks(chunk).join("\n"))) {
      if (from.startsWith("@/") || from.startsWith(".")) continue;
      if (from.startsWith("node:")) continue;
      const name = packageName(from);
      if (names.has(name)) continue;
      names.add(name);
      try {
        require.resolve(name, { paths: [root] });
      } catch {
        if (!fs.existsSync(path.join(root, "node_modules", name)))
          fail(
            `T${task}: package ${name} isn't installed (install it at plan approval)`,
          );
      }
    }
  }
}

/** Fails each task that deletes a path eslint.config.js still names, unless the task names the config. */
function checkDeletedPaths() {
  const config = fs
    .readFileSync(path.join(root, "eslint.config.js"), "utf8")
    .split("\n");
  for (const chunk of markdown.split(/^(?=- \[[ x]\] \*\*T\d+\b)/m)) {
    const task = chunk.match(/^- \[[ x]\] \*\*T(\d+)\b/)?.[1];
    if (!task || chunk.includes("eslint.config.js")) continue;
    for (const file of deletedPaths(chunk)) {
      const line = config.findIndex((l) => l.includes('"' + file + '"'));
      if (line >= 0)
        fail(
          `T${task}: deletes ${file}, which eslint.config.js:${line + 1} still names. Why: the config throws on a listed file that no longer exists, so lint stops. Fix: add eslint.config.js to the task's files and remove the line.`,
        );
    }
  }
}

const classes = [
  ...new Set([...classNames(code), ...inlineClassNames(markdown)]),
];
const found = { classes, imports: imports(code) };
console.log(
  `plan:check read ${found.classes.length} class names and ${found.imports.length} imports`,
);
checkClasses(found.classes)
  .then(() => checkImports(found.imports))
  .then(() => checkDeletedPaths())
  .then(() => {
    if (autopilot) checkAutopilot();
  })
  .then(() => {
    console.log(failed ? "plan:check found problems" : "plan:check ok");
    process.exit(failed ? 1 : 0);
  });
