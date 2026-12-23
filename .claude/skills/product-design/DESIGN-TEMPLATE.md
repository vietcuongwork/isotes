---
name: <App name>
description: <one line: what the app is, and the look in a few words>
# Every value the code uses. The theme files mirror these, never the other way round.
colors:
  # <token>: "#RRGGBB"   one line per color; the usage goes in "Colors" below
typography:
  # <role>:
  #   fontFamily: <family>
  #   fontSize: <px>
  #   lineHeight: <px>
  #   fontWeight: <number>
rounded:
  # <token>: <px>
spacing:
  # <token>: <px>
motion:
  # <token>: <ms, or a spring as stiffness/damping/mass>
components:
  # <component>:
  #   <its own sizes, which are not global tokens>
---

# Design System: <App name>

The canvases, which source wins, picked designs waiting for code, and divergences between code and boards are in `CANVASES.md`.

## Overview

<!-- fill: the look in one short paragraph, the styles it mixes and each one's job, what it leaves out on purpose, and which theme ships first. -->

**Key characteristics:**
- <page and card surfaces>
- <text and the main button>
- <the grid>

## Colors

<!-- fill: one subsection per group (primary, neutral, status, any fixed set such as member colors). Each token gets one line: its name, value and where it's used. -->

### Named rules

<!-- fill: rules that keep a color's meaning, written as "**The <name> Rule.** <rule>". For example, which color only appears where money moves, or what else carries a meaning besides hue. -->

## Typography

<!-- fill: the families and why, then a Hierarchy table: role, size and line height, weight, use. -->

## Layout

<!-- fill: the grid, a table of spacing tokens with their use, and a "Sizing" paragraph that decides when a size is fixed and when it's fluid. -->

## Elevation and depth

<!-- fill: the shadow vocabulary, each shadow with where it's used. -->

## Shapes

<!-- fill: the radii and what gets each one. -->

## Components

<!-- fill: one subsection per shared component (buttons, chips, cards, inputs, navigation, dialog and so on): its anatomy, its states, and its sizes from components.<name>. Each component's own motion lives in "Motion and feedback". -->

## States

<!-- fill: the rules every screen follows. -->

- **Loading:** <when a screen shows placeholders, their shape, and the hand-over to content>
- **Empty:** <what a screen with no content shows>
- **Error:** <how a failed read or save looks>
- **Save feedback:** <what confirms a save>

## Motion and feedback

<!-- fill: one sentence on the press rule, then a table of every kind of motion: Kind, What moves, Haptic. Timings come from the motion tokens. A kind with a row here is reused as it is; variants are designed only for a kind with no row. -->

| Kind | What moves | Haptic |
|---|---|---|

## Do's and Don'ts

### Do:
<!-- fill -->

### Don't:
<!-- fill -->

## Token rules

Each group has a limit. A group at its limit takes a new token only by dropping one, or by raising the limit here with the reason.

| Group | Now | Limit |
|---|---|---|
| Colors | 0 | <n> |
| Spacing | 0 | <n> |
| Type roles | 0 | <n> |
| Radii | 0 | <n> |
| Shadows | 0 | <n> |
| Motion | 0 | <n> |

Reuse or add, checked in order:
1. A token with the same role exists: reuse it, even when its value is a few px off.
2. The value is off the grid: snap it to the nearest token. If snapping breaks the layout, fix the layout.
3. A new role used in 2+ places, or one that changes in dark mode: add a token.
4. One component's own size: add an entry under `components:`, not a global token.
5. A value derived from others: the arithmetic goes in a token or a named constant.

## Open

<!-- fill: design questions not yet decided, one per line. -->
