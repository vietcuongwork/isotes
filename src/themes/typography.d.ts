import type { TextStyle } from "react-native";

type TextRole = {
  family: string;
  size: number;
  line?: number;
  tracking?: number;
  uppercase?: boolean;
  tabular?: boolean;
};

type FontName =
  | "fraunces"
  | "fraunces-regular"
  | "fraunces-medium"
  | "outfit-light"
  | "outfit-regular"
  | "outfit-medium"
  | "outfit-semibold"
  | "outfit-bold";

type RoleReadByKey = "heading" | "title";

export const fontFamily: Record<FontName, string>;
export const roles: Record<RoleReadByKey, TextRole & { line: number }>;
export const tabularNums: TextStyle;
export function textStyle(name: string): TextStyle;
export const textUtilities: Record<string, Record<string, string>>;
