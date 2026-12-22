import { z } from "zod";

const RATES_URL =
  process.env.EXPO_PUBLIC_RATES_URL ?? "https://api.frankfurter.dev/v2";
const TIMEOUT_MS = 5000;
const rateBody = z.object({ rate: z.number().positive() });

export type FetchRateResult = { kind: "ok"; rate: number } | { kind: "failed" };

export async function fetchRate(params: {
  paid: string;
  trip: string;
  date: string;
}): Promise<FetchRateResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(
      `${RATES_URL}/rate/${params.paid}/${params.trip}?date=${params.date}`,
      { signal: controller.signal },
    );
    if (response.status !== 200) return { kind: "failed" };
    const body = rateBody.safeParse(await response.json());
    return body.success
      ? { kind: "ok", rate: body.data.rate }
      : { kind: "failed" };
  } catch {
    return { kind: "failed" };
  } finally {
    clearTimeout(timer);
  }
}
