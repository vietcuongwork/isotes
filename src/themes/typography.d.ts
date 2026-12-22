import type { TextStyle } from "react-native";

type TextRole = {
  family: string;
  size: number;
  line?: number;
  tracking?: number;
  uppercase?: boolean;
  tabular?: boolean;
};

export const fontFamily: Record<string, string>;
export const roles: Record<string, TextRole> &
  Record<"heading" | "title", TextRole & { line: number }>;
export const tabularNums: TextStyle;
export function textStyle(name: string): TextStyle;
export const textUtilities: Record<string, Record<string, string>>;
