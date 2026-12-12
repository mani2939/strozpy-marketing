import { config } from "../config";

/**
 * TikTok's PULL_FROM_URL only accepts URLs on a domain you verified in the
 * TikTok developer portal. Blob URLs live on vercel-storage.com, which you
 * can't verify, so we hand TikTok a URL on this app's own domain that streams
 * the blob (see app/media/route.ts).
 */
export const appMediaUrl = (blobUrl: string) =>
  `${config.publicBaseUrl}/media?u=${encodeURIComponent(blobUrl)}`;
