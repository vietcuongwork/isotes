export const MAX_INTEGER_DIGITS = 15;

export function formatDisplayAmount(
  amount: number,
  symbol: string,
  decimalDigits: number,
): string {
  const grouped = amount.toLocaleString("en-US", {
    minimumFractionDigits: decimalDigits,
    maximumFractionDigits: decimalDigits,
  });
  return `${symbol}${grouped}`;
}

export function formatAmountInput(
  rawInput: string,
  decimalDigits: number,
): string {
  const cleaned = rawInput.replace(/,/g, "").replace(/[^\d.]/g, "");

  const dotIndex = cleaned.indexOf(".");
  const hasDecimal = decimalDigits > 0 && dotIndex > 0;

  const integerDigits = hasDecimal
    ? cleaned.slice(0, dotIndex).slice(0, MAX_INTEGER_DIGITS)
    : cleaned.replace(/\./g, "").slice(0, MAX_INTEGER_DIGITS);
  const typedDecimalDigits = hasDecimal
    ? cleaned
        .slice(dotIndex + 1)
        .replace(/\./g, "")
        .slice(0, decimalDigits)
    : "";

  const groupedInteger = integerDigits
    ? Number(integerDigits).toLocaleString("en-US")
    : "";

  return hasDecimal
    ? `${groupedInteger}.${typedDecimalDigits}`
    : groupedInteger;
}

export function parseAmountInput(displayValue: string): number {
  return Number(displayValue.replace(/,/g, "")) || 0;
}

export function roundToDecimals(amount: number, decimalDigits: number): number {
  const scale = 10 ** decimalDigits;
  return Math.round(amount * scale) / scale;
}

export function floorToDecimals(amount: number, decimalDigits: number): number {
  const scale = 10 ** decimalDigits;
  return Math.floor(amount * scale) / scale;
}
