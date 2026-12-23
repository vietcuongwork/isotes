type ShareResult = "shared" | "failed" | "cancelled";

export interface ShareSteps {
  render: () => Promise<Uint8Array>;
  write: (bytes: Uint8Array) => Promise<string>;
  share: (uri: string) => Promise<void>;
  isCancelled: () => boolean;
}

export async function shareImage(steps: ShareSteps): Promise<ShareResult> {
  try {
    const bytes = await steps.render();
    if (steps.isCancelled()) return "cancelled";
    const uri = await steps.write(bytes);
    if (steps.isCancelled()) return "cancelled";
    await steps.share(uri);
    return "shared";
  } catch (error) {
    if (__DEV__) console.error("[shareImage] failed", error);
    return "failed";
  }
}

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
