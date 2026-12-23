export type DigitKey =
  "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9";
export type NumberPadKey = DigitKey | "000" | "." | "backspace";

export interface Selection {
  start: number;
  end: number;
}

export interface EditState {
  text: string;
  selection: Selection;
}

export interface NumberPadOptions {
  maxDecimals?: number;
  maxLength?: number;
  maxIntegerDigits?: number;
  grouping?: boolean;
}

const NUMERIC = /^\d*(\.\d*)?$/;

function orderedSelection(text: string, { start, end }: Selection): Selection {
  const clamp = (n: number) =>
    Number.isFinite(n) ? Math.max(0, Math.min(text.length, n)) : text.length;
  const a = clamp(start);
  const b = clamp(end);
  return a <= b ? { start: a, end: b } : { start: b, end: a };
}

function canonicalize(
  text: string,
  caret: number,
): { text: string; caret: number } {
  let out = text;
  let pos = caret;
  if (out.startsWith(".")) {
    out = `0${out}`;
    pos += 1;
  }
  while (out.length > 1 && out[0] === "0" && out[1] !== ".") {
    out = out.slice(1);
    pos = Math.max(0, pos - 1);
  }
  return { text: out, caret: pos };
}

export function isAllowed(
  text: string,
  { maxDecimals, maxLength, maxIntegerDigits }: NumberPadOptions = {},
): boolean {
  if (!NUMERIC.test(text)) return false;
  if (maxLength !== undefined && text.length > maxLength) return false;
  const dot = text.indexOf(".");
  const integerDigits = dot === -1 ? text.length : dot;
  if (maxIntegerDigits !== undefined && integerDigits > maxIntegerDigits)
    return false;
  if (dot === -1) return true;
  if (maxDecimals === 0) return false;
  return maxDecimals === undefined || text.length - dot - 1 <= maxDecimals;
}

export function applyNumberPadKey(
  state: EditState,
  key: NumberPadKey,
  options: NumberPadOptions = {},
): EditState {
  if (options.grouping) return applyGroupedKey(state, key, options);
  const { text } = state;
  const { start, end } = orderedSelection(text, state.selection);
  const head = text.slice(0, start);
  const tail = text.slice(end);

  let raw: string;
  let caret: number;
  if (key === "backspace") {
    if (start === end && start === 0) return state;
    raw = start === end ? head.slice(0, -1) + tail : head + tail;
    caret = start === end ? start - 1 : start;
  } else {
    if (key === "." && (head + tail).includes(".")) return state;
    raw = head + key + tail;
    caret = start + key.length;
  }

  const next = canonicalize(raw, caret);
  if (!isAllowed(next.text, options)) return state;
  if (next.text === text && next.caret === start && start === end) return state;
  return { text: next.text, selection: { start: next.caret, end: next.caret } };
}

export function sanitizeNumericText(
  input: string,
  options: NumberPadOptions = {},
): string {
  if (options.grouping) {
    const raw = stripGrouping(input);
    return groupInteger(
      sanitizeNumericText(raw, { ...options, grouping: false }),
    );
  }
  const commaIsDecimal = input.includes(",") && !input.includes(".");
  let state: EditState = { text: "", selection: { start: 0, end: 0 } };
  for (const char of input) {
    let key: NumberPadKey | null = null;
    if (char >= "0" && char <= "9") key = char as DigitKey;
    else if (char === "." || (char === "," && commaIsDecimal)) key = ".";
    if (key) state = applyNumberPadKey(state, key, options);
  }
  return state.text;
}

const GROUP_SEPARATOR = ",";
const THOUSANDS = /\B(?=(\d{3})+(?!\d))/g;

export function groupInteger(raw: string): string {
  const dot = raw.indexOf(".");
  const integer = dot === -1 ? raw : raw.slice(0, dot);
  const rest = dot === -1 ? "" : raw.slice(dot);
  return integer.replace(THOUSANDS, GROUP_SEPARATOR) + rest;
}

export function stripGrouping(display: string): string {
  return display.split(GROUP_SEPARATOR).join("");
}

export function toRawCaret(display: string, caret: number): number {
  let raw = 0;
  for (let i = 0; i < Math.min(caret, display.length); i++) {
    if (display[i] !== GROUP_SEPARATOR) raw++;
  }
  return raw;
}

export function toDisplayCaret(raw: string, rawCaret: number): number {
  const display = groupInteger(raw);
  if (rawCaret <= 0) return 0;
  let seen = 0;
  for (let i = 0; i < display.length; i++) {
    if (display[i] !== GROUP_SEPARATOR) seen++;
    if (seen === rawCaret) return i + 1;
  }
  return display.length;
}

function applyGroupedKey(
  state: EditState,
  key: NumberPadKey,
  options: NumberPadOptions,
): EditState {
  const { text } = state;
  const { start, end } = orderedSelection(text, state.selection);
  const rawState: EditState = {
    text: stripGrouping(text),
    selection: { start: toRawCaret(text, start), end: toRawCaret(text, end) },
  };
  const next = applyNumberPadKey(rawState, key, {
    ...options,
    grouping: false,
  });
  if (next === rawState) return state;
  const display = groupInteger(next.text);
  const caret = toDisplayCaret(next.text, next.selection.start);
  if (display === text && caret === start && start === end) return state;
  return { text: display, selection: { start: caret, end: caret } };
}
