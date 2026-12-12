import { config } from "../config";
import type { JobRef } from "../types";
import { fal } from "./fal";
import { runway } from "./runway";
import { higgsfield } from "./higgsfield";
import type { Provider, ImageRequest, VideoRequest } from "./types";

const all: Record<string, Provider> = { fal, runway, higgsfield };

export const getProvider = (name: string) => all[name];

export function availableProviders() {
  return config.providers.order.map((n) => all[n]).filter((p) => p?.configured());
}

/**
 * Submit to each configured provider in PROVIDER_ORDER until one accepts.
 * A provider that is out of credits, gated or erroring is skipped and logged.
 */
export async function submitWithFallback(
  kind: "image" | "video",
  req: ImageRequest | VideoRequest,
  log: string[],
  exclude: string[] = [],
): Promise<JobRef> {
  const providers = availableProviders().filter((p) => !exclude.includes(p.name));
  if (!providers.length) throw new Error("No generation provider configured (set FAL_KEY, RUNWAYML_API_SECRET or HF_API_KEY_ID/SECRET)");
  for (const p of providers) {
    try {
      const job =
        kind === "image" ? await p.submitImage(req as ImageRequest) : await p.submitVideo(req as VideoRequest);
      log.push(`${new Date().toISOString()} ${kind}: submitted to ${p.name} (${job.id})`);
      return job;
    } catch (e) {
      log.push(`${new Date().toISOString()} ${kind}: ${p.name} refused: ${(e as Error).message}`);
    }
  }
  throw new Error(`All providers failed for ${kind}`);
}
