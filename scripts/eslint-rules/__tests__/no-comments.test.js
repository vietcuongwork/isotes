const { RuleTester } = require("eslint");

const noComments = require("../no-comments");

const ruleTester = new RuleTester({
  languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
});

const comment = [{ messageId: "comment" }];

ruleTester.run("no-comments", noComments, {
  valid: [
    "const a = 1;",
    "// eslint-disable-next-line no-console -- reason\nconsole.log(1);",
    "/* eslint-disable no-console */\nconsole.log(1);",
    "/* eslint no-console: 0 */\nconsole.log(1);",
    "/* global describe */\ndescribe();",
    "// @ts-expect-error reason\nconst a = 1;",
    "// @ts-ignore\nconst a = 1;",
    "// @ts-nocheck\nconst a = 1;",
    "// fallow-ignore-next-line unused-export\nconst a = 1;",
    "// fallow-ignore-file unused-export\nconst a = 1;",
    "// prettier-ignore\nconst a = 1;",
    "/** @jsxImportSource react */\nconst a = 1;",
    '/// <reference types="nativewind/types" />\nconst a = 1;',
  ],
  invalid: [
    {
      code: "const a = 1;\n// why\nconst b = 2;",
      output: "const a = 1;\nconst b = 2;",
      errors: comment,
    },
    {
      code: "const a = 1; // why\nconst b = 2;",
      output: "const a = 1;\nconst b = 2;",
      errors: comment,
    },
    {
      code: "function f() {\n  /* why */\n  return 1;\n}",
      output: "function f() {\n  return 1;\n}",
      errors: comment,
    },
    {
      code: "const a = (\n  <View>\n    {/* Name */}\n    <Text />\n  </View>\n);",
      output: "const a = (\n  <View>\n    <Text />\n  </View>\n);",
      errors: comment,
    },
    {
      code: "/**\n * What it does\n */\nfunction f() {}",
      output: "function f() {}",
      errors: comment,
    },
    {
      code: "const a = 1;/* why */const b = 2;",
      output: "const a = 1; const b = 2;",
      errors: comment,
    },
    {
      code: "f(/* why */ 1);",
      output: "f(1);",
      errors: comment,
    },
    {
      code: "// global store for the sheet\nconst a = 1;",
      output: "const a = 1;",
      errors: comment,
    },
    {
      code: "// eslint-style names\nconst a = 1;",
      output: "const a = 1;",
      errors: comment,
    },
    {
      code: "// @ts-ignored earlier\nconst a = 1;",
      output: "const a = 1;",
      errors: comment,
    },
    {
      code: "// fallow-ignored on purpose\nconst a = 1;",
      output: "const a = 1;",
      errors: comment,
    },
    {
      code: "const a = <View>{/* icon */}<Icon /></View>;",
      output: "const a = <View><Icon /></View>;",
      errors: comment,
    },
    {
      code: "const a = <Text>a {/* why */}b</Text>;",
      output: "const a = <Text>a b</Text>;",
      errors: comment,
    },
    {
      code: "const a = 1 /* why\n*/ const b = 2",
      output: "const a = 1\nconst b = 2",
      errors: comment,
    },
  ],
});
