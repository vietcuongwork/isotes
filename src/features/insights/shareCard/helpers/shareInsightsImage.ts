export type ShareResult = "shared" | "failed" | "cancelled";

export interface ShareSteps {
  render: () => Promise<Uint8Array>;
  write: (bytes: Uint8Array) => Promise<string>; // returns a file uri
  share: (uri: string) => Promise<void>;
  isCancelled: () => boolean;
}

export async function shareInsightsImage(
  steps: ShareSteps,
): Promise<ShareResult> {
  try {
    const bytes = await steps.render();
    if (steps.isCancelled()) return "cancelled";
    const uri = await steps.write(bytes);
    if (steps.isCancelled()) return "cancelled";
    await steps.share(uri);
    return "shared";
  } catch (error) {
    if (__DEV__) console.error("[shareInsightsImage] failed", error);
    return "failed";
  }
}

// A call made while the last one is pending returns "busy" and runs nothing
export function guardInFlight<T>(
  run: () => Promise<T>,
): () => Promise<T | "busy"> {
  let pending = false;
  return async () => {
    if (pending) return "busy";
    pending = true;
    try {
      return await run();
    } finally {
      pending = false;
    }
  };
}
