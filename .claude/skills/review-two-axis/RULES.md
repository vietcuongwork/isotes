# Rule enforcement

The index of every coding rule: where it is written and what enforces it. The review's Standards axis reads it and leaves out rules a tool enforces. `/correct`, and retro through it, adds a row when a mistake is fixed, and drops it once the mistake can't happen. Levels, highest first: architecture, type, lint or check, test, doc. A doc-level rule fails nothing when an agent skips it, so the review checks it by hand.

Checked against `eslint.config.js`, `.git/hooks/pre-commit`, `package.json` and `.claude/rules/` on 2026-12-20.

## Folders and imports

| Rule | Source | Enforced by | Level |
|---|---|---|---|
| `@/db/schema` imports only in `src/db/`, `src/types/` and `src/domain/transforms.ts` | `isotes-architecture.md` "Schema types stop at the transform boundary" | `no-restricted-imports` (`SCHEMA`) in `eslint.config.js` | lint |
| A schema type already in scope isn't passed past a transform function | same section | review | doc |
| Features never import each other, except `expenses` and `expenseDetail` opening the Add expense sheet | `isotes-architecture.md` "Placement rule", ADR 0018 | `import/no-restricted-paths` (`FEATURE_ZONES`), built from the folders in `src/features/`, so a new feature is covered | lint |
| `src/domain/`, `src/components/` and `src/stores/` never import a feature | same | `import/no-restricted-paths` (`SHARED_FOLDER_ZONES`) | lint |
| A file goes in the sub-feature that uses it; shared by features, up to `src/domain/` or `src/components/` | `isotes-architecture.md` "Placement rule" | review | doc |
| `@/` imports, never `../../` | `isotes-code-style.md` | `no-restricted-imports` (`ALIAS`) | lint |

## Data and state

| Rule | Source | Enforced by | Level |
|---|---|---|---|
| Live screens: one `useLiveQuery` per concern | `isotes-architecture.md` "Data fetching", ADR 0005, 0009 | review | doc |
| An enum column's TS type comes from `XRow["column"]`, never a redeclared union | `isotes-architecture.md` "Source of truth by concept type", ADR 0001 | review | doc |
| A draft store resets in the owning screen's unmount cleanup, not on sheet close | `isotes-architecture.md` "State", ADR 0004 | review | doc |
| Driver errors are translated inside `src/db`; an expected failure returns a result | `isotes-code-style.md` "Database errors" | review | doc |
| A schema change comes with a new migration in `drizzle/` | `isotes-core.md` | review; nothing fails when `drizzle-kit generate` is skipped | doc |

## Money

| Rule | Source | Enforced by | Level |
|---|---|---|---|
| Split rows sum exactly to the total; the payer absorbs the remainder | `isotes-core.md`, ADR 0006, 0007, 0011 | `resolveSplitAmounts.property.test.ts` (fast-check), run by `pnpm check` | test |
| Split-method branching stays plain `if`/`switch` until a fourth method exists | `isotes-core.md`, ADR 0008 | review | doc |

## Styling

| Rule | Source | Enforced by | Level |
|---|---|---|---|
| Spacing classes use `DESIGN.md` tokens, not Tailwind's numeric scale | `isotes-code-style.md` "Styling", `[[Debug_ink-shine-spacing-rem]]` | `no-restricted-syntax` (`NUMERIC_SPACING`); the 27 files in `LEGACY_SPACING_FILES` are exempt until restyled | lint |
| `src` holds no comment except a tool directive | `isotes-code-style.md` "No comments" | `isotes/no-comments` (`scripts/eslint-rules/no-comments.js`) | lint |
| No `font-*` class beside a text role | `[[Debug_font-class-loses-to-text-role]]` | `no-restricted-syntax` (`ROLE_AND_FONT`) | lint |
| A single-line `TextInput` uses no text role that sets a line height | `isotes-code-style.md` "Text inputs on iOS" | `no-restricted-syntax` (`TEXT_INPUT_LINE_HEIGHT`) | lint |
| A single-line `TextInput` truncates with `lineBreakModeIOS="tail"` | same | `BottomSheetTextInput` and `NumberPadInput` default it; review for a plain one | doc |
| No function `style` on `Pressable` | `isotes-code-style.md` | `no-restricted-syntax` (`PRESSABLE_FUNCTION_STYLE`); `NumberPadKeyboard.tsx` exempt, since it opts out of NativeWind's JSX runtime | lint |
| `DESIGN.md` tokens match `src/themes/` | `product-design` "New tokens" | `pnpm design:check` (`scripts/design-check/`); not in `pnpm check`, because `DESIGN.md` is gitignored | check |

## Sheets

| Rule | Source | Enforced by | Level |
|---|---|---|---|
| Sheet fields use `NumberPadInput` or `BottomSheetTextInput`: no plain `TextInput` and no `react-native-keyboard-controller` | the lint messages in `eslint.config.js` | `no-restricted-imports` (`PLAIN_TEXT_INPUT`, `KEYBOARD_CONTROLLER`) on the sheet file globs only | lint |
| Sheets nest declaratively; one `BottomSheetScrollView` per sheet | `isotes-core.md`, ADR 0014, 0015 | review | doc |

## Code shape

| Rule | Source | Enforced by | Level |
|---|---|---|---|
| File order: imports, types, module constants, helpers, sub-components, the export, `StyleSheet.create` | `isotes-code-style.md` "File order" | `isotes-order/file-order` (`scripts/eslint-rules/file-order.js`); the 24 files in `FILE_ORDER_EXEMPT` leave the list when next edited | lint |
| Component body order, function style, named JSX blocks | `isotes-code-style.md` | review | doc |
| No `any` without a one-line justification | `isotes-code-style.md` "TypeScript strict" | review; `strict` in `tsconfig.json` catches only an implicit `any` | doc |
| Branded types, object args and the other TypeScript practices, in code a task writes or changes | `isotes-typescript.md` | review | doc |
| Forms use react-hook-form with zod, except a sheet form of one or two fields | `isotes-code-style.md` "Forms" | review | doc |
| A changed signature or return shape: every caller updated | `playbooks/refactor.md` Step 4 | `tsc --noEmit` for typed call sites | type |

## Checks and commits

| Rule | Source | Enforced by | Level |
|---|---|---|---|
| 0 lint warnings | `package.json` | `--max-warnings 0` in `pnpm check` and the pre-commit hook | lint |
| No new unused file, export, type or dependency, no new function over the complexity limits, no new clone group | `.fallowrc.json`, `fallow-baselines/` | `fallow --fail-on-findings` in `pnpm check`; function length alone is not gated | check |
| A commit passes tsc, lint and Prettier | `.git/hooks/pre-commit` | `.git/hooks/pre-commit` (lint and Prettier on staged files); Jest stays in `pnpm check` | check |
| `eslint.config.js` lists only files that exist | `eslint.config.js` | the config throws at load, naming the file | check |
| No leftover `console.log` from an investigation | `isotes-typescript.md` "Structured telemetry" | review | doc |

## Writing in code and rules

| Rule | Source | Enforced by | Level |
|---|---|---|---|
| No concrete task IDs in code comments or docstrings | `isotes-writing.md` L1 | `TestNoTaskIds` in `~/.claude/scripts/tests/test_usage_report.py`, run by that suite, not `pnpm check`; covers `~/.claude/scripts` only | check |
| Describe past situations in words, not task IDs, in rule text and answers | `isotes-writing.md` L1 | the rule, always loaded | doc |
