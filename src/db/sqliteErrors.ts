import { DrizzleQueryError } from "drizzle-orm";

const UNIQUE_FAILED = "UNIQUE constraint failed: ";
const SOURCE_SUFFIX = " (at ";

function driverError(error: unknown): unknown {
  return error instanceof DrizzleQueryError ? error.cause : error;
}

function hasMessage(value: unknown): value is { message: string } {
  return (
    typeof value === "object" &&
    value !== null &&
    "message" in value &&
    typeof value.message === "string"
  );
}

export function uniqueViolationTarget(error: unknown): string | undefined {
  const inner = driverError(error);
  if (!hasMessage(inner)) return undefined;
  const at = inner.message.indexOf(UNIQUE_FAILED);
  if (at === -1) return undefined;
  const start = at + UNIQUE_FAILED.length;
  const end = inner.message.indexOf(SOURCE_SUFFIX, start);
  return inner.message.slice(start, end === -1 ? undefined : end).trim();
}
