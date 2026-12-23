/* global describe, it, expect */ // a .js test: no @types/jest to declare them
const {
  codeBlocks,
  classNames,
  inlineClassNames,
  imports,
  packageName,
  deletedPaths,
} = require("../extract");

describe("codeBlocks", () => {
  it("reads fences indented under a task bullet", () => {
    const md =
      "- [ ] **T1 — x.**\n  ```tsx\n  <View />\n  ```\ntext\n```ts\nconst a = 1;\n```\n";
    expect(codeBlocks(md)).toEqual(["  <View />\n", "const a = 1;\n"]);
  });
});

describe("classNames", () => {
  it("collects classes from className strings and cn() literals", () => {
    const code = `<View className="px-16 rounded-pill" />
<Text className={cn("text-body", active && "bg-ink-50", \`h-[44px]\`)} />`;
    expect(classNames(code).sort()).toEqual([
      "bg-ink-50",
      "h-[44px]",
      "px-16",
      "rounded-pill",
      "text-body",
    ]);
  });

  it("skips interpolated classes", () => {
    expect(classNames('<View className={cn(`bg-${color}`, "p-4")} />')).toEqual(
      ["p-4"],
    );
  });
});

describe("inlineClassNames", () => {
  it("takes code spans made only of hyphenated classes, outside code blocks", () => {
    const md =
      "Use `rounded-pill bg-card p-[2px]` here, not `rounded-` or `T4` or `src/x.ts`.\n```tsx\n`h-10`\n```\n";
    expect(inlineClassNames(md)).toEqual([
      "rounded-pill",
      "bg-card",
      "p-[2px]",
    ]);
  });
});

describe("imports", () => {
  it("returns named and default imports with their source", () => {
    const code = `import React, { useState } from "react";
import type { TExpense } from "@/types/TExpense";
import { a as b, type C } from "@/domain/x";`;
    expect(imports(code)).toEqual([
      { from: "react", names: ["useState", "default"] },
      { from: "@/types/TExpense", names: ["TExpense"] },
      { from: "@/domain/x", names: ["a", "C"] },
    ]);
  });
});

describe("packageName", () => {
  it("keeps the scope and drops a subpath", () => {
    expect(packageName("@gorhom/bottom-sheet/lib/x")).toBe(
      "@gorhom/bottom-sheet",
    );
    expect(packageName("react-native-reanimated/mock")).toBe(
      "react-native-reanimated",
    );
  });
});

describe("deletedPaths", () => {
  it("reads a src path after Delete, git rm or git mv", () => {
    const text =
      "Delete `src/features/addExpense/components/StartOverDialog.tsx`; git mv src/a/b.ts src/c/b.ts";
    expect(deletedPaths(text)).toEqual([
      "src/features/addExpense/components/StartOverDialog.tsx",
      "src/a/b.ts",
    ]);
  });
});
